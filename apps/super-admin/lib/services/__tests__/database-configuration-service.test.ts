import { describe, it, expect, beforeEach, afterEach, vi, beforeAll } from 'vitest'
import { DatabaseConfigurationService } from '../database-configuration-service'
import { DatabaseEncryptionService, DatabaseConfig } from '../database-encryption-service'
import { prisma } from '@/lib/db'

// Set up encryption key before tests
beforeAll(() => {
  // Generate a test encryption key
  const testKey = DatabaseEncryptionService.generateEncryptionKey()
  process.env.DATABASE_ENCRYPTION_KEY = testKey
})

// Mock the prisma client
vi.mock('@/lib/db', () => ({
  prisma: {
    tenant: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    databaseConfigHistory: {
      create: vi.fn(),
    },
  },
}))

// Mock pg Client
const mockConnect = vi.fn().mockResolvedValue(undefined)
const mockQuery = vi.fn().mockResolvedValue({ rows: [{ version: 'PostgreSQL 15.3' }] })
const mockEnd = vi.fn().mockResolvedValue(undefined)

vi.mock('pg', () => ({
  Client: class MockClient {
    connect = mockConnect
    query = mockQuery
    end = mockEnd
  },
}))

describe('DatabaseConfigurationService', () => {
  const mockConfig: DatabaseConfig = {
    host: 'localhost',
    port: 5432,
    database: 'test_db',
    username: 'test_user',
    password: 'test_password',
    ssl: true,
  }

  const mockTenantId = 'test-tenant-id'
  const mockUserId = 'test-user-id'

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('encryptConnectionString', () => {
    it('should encrypt database configuration', async () => {
      const result = await DatabaseConfigurationService.encryptConnectionString(mockConfig)

      expect(result).toHaveProperty('encrypted')
      expect(result).toHaveProperty('iv')
      expect(result).toHaveProperty('authTag')
      expect(result.encrypted).toBeTruthy()
      expect(result.iv).toBeTruthy()
      expect(result.authTag).toBeTruthy()
    })

    it('should produce different encrypted values for same input', async () => {
      const result1 = await DatabaseConfigurationService.encryptConnectionString(mockConfig)
      const result2 = await DatabaseConfigurationService.encryptConnectionString(mockConfig)

      // IVs should be different (unique per encryption)
      expect(result1.iv).not.toBe(result2.iv)
      expect(result1.encrypted).not.toBe(result2.encrypted)
    })
  })

  describe('decryptConnectionString', () => {
    it('should decrypt encrypted configuration', async () => {
      const encrypted = await DatabaseConfigurationService.encryptConnectionString(mockConfig)
      const decrypted = await DatabaseConfigurationService.decryptConnectionString(encrypted)

      expect(decrypted.host).toBe(mockConfig.host)
      expect(decrypted.port).toBe(mockConfig.port)
      expect(decrypted.database).toBe(mockConfig.database)
      expect(decrypted.username).toBe(mockConfig.username)
      expect(decrypted.password).toBe(mockConfig.password)
      expect(decrypted.ssl).toBe(mockConfig.ssl)
    })

    it('should throw error for invalid encrypted data', async () => {
      const invalidData = {
        encrypted: 'invalid',
        iv: 'invalid',
        authTag: 'invalid',
      }

      await expect(
        DatabaseConfigurationService.decryptConnectionString(invalidData)
      ).rejects.toThrow()
    })
  })

  describe('testConnection', () => {
    it('should return success for valid connection', async () => {
      mockConnect.mockResolvedValueOnce(undefined)
      mockQuery.mockResolvedValueOnce({ rows: [{ version: 'PostgreSQL 15.3' }] })
      mockEnd.mockResolvedValueOnce(undefined)

      const result = await DatabaseConfigurationService.testConnection(mockConfig)

      expect(result.success).toBe(true)
      expect(result.message).toBe('Connection successful')
      expect(result.databaseVersion).toBeTruthy()
      expect(result.latency).toBeGreaterThanOrEqual(0)
    })

    it('should handle connection timeout', async () => {
      mockConnect.mockRejectedValueOnce(new Error('Connection timeout'))

      const result = await DatabaseConfigurationService.testConnection(mockConfig)

      expect(result.success).toBe(false)
      expect(result.message).toContain('timeout')
    })
  })

  describe('validateSchemaVersion', () => {
    it('should validate compatible schema version', async () => {
      mockConnect.mockResolvedValueOnce(undefined)
      mockQuery.mockResolvedValueOnce({
        rows: [{ version: '1.0.0' }],
      } as any)
      mockEnd.mockResolvedValueOnce(undefined)

      const result = await DatabaseConfigurationService.validateSchemaVersion(mockConfig)

      expect(result.compatible).toBe(true)
      expect(result.currentVersion).toBe('1.0.0')
      expect(result.expectedVersion).toBe('1.0.0')
      expect(result.migrationRequired).toBe(false)
    })

    it('should detect outdated schema version', async () => {
      mockConnect.mockResolvedValueOnce(undefined)
      mockQuery.mockResolvedValueOnce({
        rows: [{ version: '0.9.0' }],
      } as any)
      mockEnd.mockResolvedValueOnce(undefined)

      const result = await DatabaseConfigurationService.validateSchemaVersion(mockConfig)

      expect(result.compatible).toBe(false)
      expect(result.migrationRequired).toBe(true)
      expect(result.message).toContain('outdated')
    })
  })

  describe('getHealthMetrics', () => {
    it('should return health metrics for healthy database', async () => {
      mockConnect.mockResolvedValueOnce(undefined)
      mockQuery
        .mockResolvedValueOnce({ rows: [{ size: '1048576' }] } as any) // 1MB
        .mockResolvedValueOnce({ rows: [{ active_connections: '10', max_connections: '100' }] } as any)
        .mockResolvedValueOnce({ rows: [{ avg_time: '50', slow_queries: '5' }] } as any)
      mockEnd.mockResolvedValueOnce(undefined)

      const result = await DatabaseConfigurationService.getHealthMetrics(mockConfig)

      expect(result.status).toBe('healthy')
      expect(result.connectionStatus).toBe(true)
      expect(result.databaseSizeMB).toBeGreaterThan(0)
      expect(result.activeConnections).toBe(10)
      expect(result.maxConnections).toBe(100)
    })

    it('should detect degraded status with high connection usage', async () => {
      mockConnect.mockResolvedValueOnce(undefined)
      mockQuery
        .mockResolvedValueOnce({ rows: [{ size: '1048576' }] } as any)
        .mockResolvedValueOnce({ rows: [{ active_connections: '80', max_connections: '100' }] } as any)
        .mockResolvedValueOnce({ rows: [{ avg_time: '50', slow_queries: '5' }] } as any)
      mockEnd.mockResolvedValueOnce(undefined)

      const result = await DatabaseConfigurationService.getHealthMetrics(mockConfig)

      expect(result.status).toBe('degraded')
      expect(result.warnings.length).toBeGreaterThan(0)
    })
  })

  describe('saveConfiguration', () => {
    it('should save encrypted configuration to database', async () => {
      vi.mocked(prisma.tenant.update).mockResolvedValueOnce({} as any)
      vi.mocked(prisma.databaseConfigHistory.create).mockResolvedValueOnce({} as any)

      await DatabaseConfigurationService.saveConfiguration(
        mockTenantId,
        mockConfig,
        mockUserId
      )

      expect(prisma.tenant.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: mockTenantId },
          data: expect.objectContaining({
            databaseHost: mockConfig.host,
            databasePort: mockConfig.port,
            databaseName: mockConfig.database,
            databaseUsername: mockConfig.username,
          }),
        })
      )

      expect(prisma.databaseConfigHistory.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            tenantId: mockTenantId,
            changedBy: mockUserId,
            action: 'updated',
          }),
        })
      )
    })
  })

  describe('getConfiguration', () => {
    it('should retrieve and decrypt configuration', async () => {
      const encrypted = await DatabaseConfigurationService.encryptConnectionString(mockConfig)
      const serialized = DatabaseEncryptionService.serialize(encrypted)

      vi.mocked(prisma.tenant.findUnique).mockResolvedValueOnce({
        databaseHost: mockConfig.host,
        databasePort: mockConfig.port,
        databaseName: mockConfig.database,
        databaseUsername: mockConfig.username,
        databasePassword: serialized,
        databaseSSL: mockConfig.ssl,
        dedicatedDatabaseUrl: serialized,
      } as any)

      const result = await DatabaseConfigurationService.getConfiguration(mockTenantId)

      expect(result).toBeTruthy()
      expect(result?.host).toBe(mockConfig.host)
      expect(result?.port).toBe(mockConfig.port)
      expect(result?.database).toBe(mockConfig.database)
      expect(result?.username).toBe(mockConfig.username)
    })

    it('should return null for tenant without configuration', async () => {
      vi.mocked(prisma.tenant.findUnique).mockResolvedValueOnce({
        databaseHost: null,
        databasePort: null,
        databaseName: null,
        databaseUsername: null,
        databasePassword: null,
        databaseSSL: null,
        dedicatedDatabaseUrl: null,
      } as any)

      const result = await DatabaseConfigurationService.getConfiguration(mockTenantId)

      expect(result).toBeNull()
    })
  })

  describe('exportConfiguration', () => {
    it('should export encrypted configuration', async () => {
      const encrypted = await DatabaseConfigurationService.encryptConnectionString(mockConfig)
      const serialized = DatabaseEncryptionService.serialize(encrypted)

      vi.mocked(prisma.tenant.findUnique).mockResolvedValueOnce({
        name: 'Test Tenant',
        dedicatedDatabaseUrl: serialized,
      } as any)

      vi.mocked(prisma.databaseConfigHistory.create).mockResolvedValueOnce({} as any)

      const result = await DatabaseConfigurationService.exportConfiguration(
        mockTenantId,
        mockUserId
      )

      expect(result).toHaveProperty('tenantId', mockTenantId)
      expect(result).toHaveProperty('tenantName', 'Test Tenant')
      expect(result).toHaveProperty('exportTimestamp')
      expect(result).toHaveProperty('encryptedConfig')
      expect(result.metadata).toHaveProperty('version')
    })
  })

  describe('importConfiguration', () => {
    it('should import and validate configuration', async () => {
      const encrypted = await DatabaseConfigurationService.encryptConnectionString(mockConfig)
      
      const exportData = {
        tenantId: 'source-tenant-id',
        tenantName: 'Source Tenant',
        exportTimestamp: new Date(),
        encryptedConfig: encrypted,
        metadata: {
          version: '1.0.0',
        },
      }

      vi.mocked(prisma.tenant.update).mockResolvedValueOnce({} as any)
      vi.mocked(prisma.databaseConfigHistory.create).mockResolvedValueOnce({} as any)

      await DatabaseConfigurationService.importConfiguration(
        mockTenantId,
        exportData,
        mockUserId
      )

      expect(prisma.tenant.update).toHaveBeenCalled()
      expect(prisma.databaseConfigHistory.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            action: 'imported',
          }),
        })
      )
    })

    it('should reject invalid export data', async () => {
      const invalidExportData = {
        tenantId: '',
        tenantName: '',
        exportTimestamp: new Date(),
        encryptedConfig: {} as any,
        metadata: { version: '1.0.0' },
      }

      await expect(
        DatabaseConfigurationService.importConfiguration(
          mockTenantId,
          invalidExportData,
          mockUserId
        )
      ).rejects.toThrow()
    })
  })
})
