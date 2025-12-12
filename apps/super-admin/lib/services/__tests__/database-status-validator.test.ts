import { describe, it, expect, beforeEach, vi } from 'vitest'
import { DatabaseStatusValidator, DatabaseConfig } from '../database-status-validator'
import { prisma } from '@/lib/db'

// Mock dependencies
vi.mock('@/lib/db', () => ({
  prisma: {
    tenant: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
    },
    databaseInstance: {
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    databaseConfigHistory: {
      create: vi.fn(),
    },
  },
}))

// Mock DatabaseConfigurationService
vi.mock('../database-configuration-service', () => ({
  DatabaseConfigurationService: {
    getConfiguration: vi.fn(),
    testConnection: vi.fn(),
  },
}))

// Mock pg Client
const mockConnect = vi.fn()
const mockQuery = vi.fn()
const mockEnd = vi.fn()

vi.mock('pg', () => ({
  Client: class MockClient {
    connect = mockConnect
    query = mockQuery
    end = mockEnd
  },
}))

describe('DatabaseStatusValidator', () => {
  const mockTenantId = 'test-tenant-id'
  const mockConfig: DatabaseConfig = {
    host: 'localhost',
    port: 5432,
    database: 'test_db',
    username: 'test_user',
    password: 'test_password',
    ssl: false,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('validateConnection', () => {
    it('should return connected status for valid configuration with live validation', async () => {
      const { DatabaseConfigurationService } = await import('../database-configuration-service')
      
      vi.mocked(DatabaseConfigurationService.getConfiguration).mockResolvedValueOnce(mockConfig)
      vi.mocked(DatabaseConfigurationService.testConnection).mockResolvedValueOnce({
        success: true,
        message: 'Connection successful',
        databaseVersion: '14.0',
        latency: 50
      })

      const result = await DatabaseStatusValidator.validateConnection(mockTenantId)

      expect(result.connected).toBe(true)
      expect(result.validationMethod).toBe('live')
      expect(result.details).toEqual({
        host: mockConfig.host,
        port: mockConfig.port,
        database: mockConfig.database,
        username: mockConfig.username,
        ssl: mockConfig.ssl,
      })
      expect(result.diagnostics?.suggestedActions).toContain('Connection is healthy')
      expect(result.lastChecked).toBeInstanceOf(Date)
    })

    it('should return disconnected status with diagnostics for connection failure', async () => {
      const { DatabaseConfigurationService } = await import('../database-configuration-service')
      
      vi.mocked(DatabaseConfigurationService.getConfiguration).mockResolvedValueOnce(mockConfig)
      vi.mocked(DatabaseConfigurationService.testConnection).mockResolvedValueOnce({
        success: false,
        message: 'Connection refused',
        error: 'ECONNREFUSED'
      })

      const result = await DatabaseStatusValidator.validateConnection(mockTenantId)

      expect(result.connected).toBe(false)
      expect(result.validationMethod).toBe('live')
      expect(result.error).toContain('ECONNREFUSED')
      expect(result.diagnostics?.canRestore).toBe(true)
      expect(result.diagnostics?.suggestedActions).toContain('Check if PostgreSQL server is running')
    })

    it('should return error for no database configuration', async () => {
      const { DatabaseConfigurationService } = await import('../database-configuration-service')
      
      vi.mocked(DatabaseConfigurationService.getConfiguration).mockResolvedValueOnce(null)

      const result = await DatabaseStatusValidator.validateConnection(mockTenantId)

      expect(result.connected).toBe(false)
      expect(result.error).toBe('No database configuration found')
      expect(result.diagnostics?.suggestedActions).toContain('Configure database connection')
    })

    it('should provide appropriate diagnostics for authentication failures', async () => {
      const { DatabaseConfigurationService } = await import('../database-configuration-service')
      
      vi.mocked(DatabaseConfigurationService.getConfiguration).mockResolvedValueOnce(mockConfig)
      vi.mocked(DatabaseConfigurationService.testConnection).mockResolvedValueOnce({
        success: false,
        message: 'Authentication failed',
        error: 'password authentication failed'
      })

      const result = await DatabaseStatusValidator.validateConnection(mockTenantId)

      expect(result.connected).toBe(false)
      expect(result.diagnostics?.canRestore).toBe(true)
      expect(result.diagnostics?.suggestedActions).toContain('Verify username and password')
    })
  })

  describe('refreshStatus', () => {
    it('should update database instance status after live validation', async () => {
      const { DatabaseConfigurationService } = await import('../database-configuration-service')
      
      vi.mocked(DatabaseConfigurationService.getConfiguration).mockResolvedValueOnce(mockConfig)
      vi.mocked(DatabaseConfigurationService.testConnection).mockResolvedValueOnce({
        success: true,
        message: 'Connection successful'
      })

      vi.mocked(prisma.databaseInstance.findFirst).mockResolvedValueOnce({
        id: 'instance-id',
        tenantId: mockTenantId,
        status: 'active',
        host: mockConfig.host,
        port: mockConfig.port,
        database: mockConfig.database,
        lastHealthCheck: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      })

      vi.mocked(prisma.databaseInstance.update).mockResolvedValueOnce({} as any)
      vi.mocked(prisma.databaseConfigHistory.create).mockResolvedValueOnce({} as any)

      await DatabaseStatusValidator.refreshStatus(mockTenantId)

      expect(prisma.databaseInstance.update).toHaveBeenCalledWith({
        where: { id: 'instance-id' },
        data: {
          status: 'active',
          updatedAt: expect.any(Date),
        },
      })

      expect(prisma.databaseConfigHistory.create).toHaveBeenCalledWith({
        data: {
          tenantId: mockTenantId,
          action: 'status_refresh',
          changes: expect.objectContaining({
            connected: true,
            validationMethod: 'live',
          }),
          timestamp: expect.any(Date),
          changedBy: 'system',
        },
      })
    })

    it('should log errors when refresh fails', async () => {
      const { DatabaseConfigurationService } = await import('../database-configuration-service')
      
      // Mock the validateConnection method to throw an error
      const originalValidateConnection = DatabaseStatusValidator.validateConnection
      vi.spyOn(DatabaseStatusValidator, 'validateConnection').mockRejectedValueOnce(new Error('Config error'))
      
      vi.mocked(prisma.databaseConfigHistory.create).mockResolvedValueOnce({} as any)

      await expect(DatabaseStatusValidator.refreshStatus(mockTenantId)).rejects.toThrow('Config error')

      expect(prisma.databaseConfigHistory.create).toHaveBeenCalledWith({
        data: {
          tenantId: mockTenantId,
          action: 'status_refresh_failed',
          changes: expect.objectContaining({
            error: 'Config error',
          }),
          timestamp: expect.any(Date),
          changedBy: 'system',
        },
      })

      // Restore the original method
      vi.mocked(DatabaseStatusValidator.validateConnection).mockRestore()
    })
  })

  describe('detectOrphanedResources', () => {
    it('should identify orphaned databases and users with enhanced pattern matching', async () => {
      mockConnect.mockResolvedValueOnce(undefined)
      mockQuery
        .mockResolvedValueOnce({
          rows: [
            { 
              datname: 'tenant_orphaned_123', 
              owner: 'postgres', 
              size: '10 MB' 
            },
            { 
              datname: 'tenant_known_456', 
              owner: 'postgres', 
              size: '5 MB' 
            },
          ],
        })
        .mockResolvedValueOnce({
          rows: [
            { 
              rolname: 'user_orphaned', 
              rolcanlogin: true, 
              member_of: null 
            },
            { 
              rolname: 'user_known', 
              rolcanlogin: true, 
              member_of: ['role1'] 
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [{ connection_count: '0' }] }) // canSafelyCleanupDatabase
        .mockResolvedValueOnce({ rows: [{ owned_databases: '0' }] }) // canSafelyCleanupUser
        .mockResolvedValueOnce({ rows: [{ active_sessions: '0' }] }) // canSafelyCleanupUser
      mockEnd.mockResolvedValueOnce(undefined)

      vi.mocked(prisma.tenant.findMany).mockResolvedValueOnce([
        {
          id: 'known-tenant',
          name: 'Known Tenant',
          databaseName: 'tenant_known_456',
          databaseUsername: 'user_known',
          databaseHost: 'localhost',
          databasePort: 5432,
        },
      ])

      const result = await DatabaseStatusValidator.detectOrphanedResources(mockConfig)

      expect(result).toHaveLength(2)
      
      const orphanedDb = result.find(r => r.type === 'database')
      expect(orphanedDb?.name).toBe('tenant_orphaned_123')
      expect(orphanedDb?.matchesPattern).toBe(true)
      expect(orphanedDb?.crossReferenceResult).toBe('orphaned')
      expect(orphanedDb?.canCleanup).toBe(true)
      
      const orphanedUser = result.find(r => r.type === 'user')
      expect(orphanedUser?.name).toBe('user_orphaned')
      expect(orphanedUser?.matchesPattern).toBe(true)
      expect(orphanedUser?.crossReferenceResult).toBe('orphaned')
      expect(orphanedUser?.canCleanup).toBe(true)
    })

    it('should handle UUID pattern databases', async () => {
      mockConnect.mockResolvedValueOnce(undefined)
      mockQuery
        .mockResolvedValueOnce({
          rows: [
            { 
              datname: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', 
              owner: 'postgres', 
              size: '1 MB' 
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ connection_count: '0' }] })
      mockEnd.mockResolvedValueOnce(undefined)

      vi.mocked(prisma.tenant.findMany).mockResolvedValueOnce([])

      const result = await DatabaseStatusValidator.detectOrphanedResources(mockConfig)

      expect(result).toHaveLength(1)
      expect(result[0].matchesPattern).toBe(true)
      expect(result[0].tenantId).toBe('a1b2c3d4-e5f6-7890-abcd-ef1234567890')
    })

    it('should handle connection errors gracefully', async () => {
      mockConnect.mockRejectedValueOnce(new Error('Connection failed'))

      await expect(
        DatabaseStatusValidator.detectOrphanedResources(mockConfig)
      ).rejects.toThrow('Connection failed')
    })
  })

  describe('syncConfigurationState', () => {
    it('should detect mismatch between instance and configuration with options', async () => {
      vi.mocked(prisma.tenant.findUnique).mockResolvedValueOnce({
        id: mockTenantId,
        name: 'Test Tenant',
        databaseHost: null, // No config
        databasePort: null,
        databaseName: null,
        databaseUsername: null,
        databasePassword: null,
        databaseSSL: false,
        dedicatedDatabaseUrl: null,
        databaseInstance: {
          id: 'instance-id',
          status: 'active',
          host: 'localhost',
          port: 5432,
          database: 'tenant_db',
        }, // But instance exists
      })

      vi.mocked(prisma.databaseConfigHistory.create).mockResolvedValueOnce({} as any)

      const result = await DatabaseStatusValidator.syncConfigurationState(mockTenantId)

      expect(result.success).toBe(true)
      expect(result.changes).toHaveLength(1)
      expect(result.changes[0].type).toBe('mismatch_detected')
      expect(result.changes[0].description).toContain('Database instance exists but tenant configuration is missing')
      expect(result.options?.canRestore).toBe(true)
      expect(result.options?.canCleanup).toBe(true)
      expect(result.options?.diagnosticTools).toContain('Sync configuration from instance record')
    })

    it('should provide restore and cleanup options when connection fails', async () => {
      const { DatabaseConfigurationService } = await import('../database-configuration-service')
      
      vi.mocked(prisma.tenant.findUnique).mockResolvedValueOnce({
        id: mockTenantId,
        name: 'Test Tenant',
        databaseHost: mockConfig.host,
        databasePort: mockConfig.port,
        databaseName: mockConfig.database,
        databaseUsername: mockConfig.username,
        databasePassword: mockConfig.password,
        databaseSSL: mockConfig.ssl,
        dedicatedDatabaseUrl: 'encrypted_url',
        databaseInstance: null,
      })

      vi.mocked(DatabaseConfigurationService.getConfiguration).mockResolvedValueOnce(mockConfig)
      vi.mocked(DatabaseConfigurationService.testConnection).mockResolvedValueOnce({
        success: false,
        message: 'Database does not exist',
        error: 'database "test_db" does not exist'
      })

      vi.mocked(prisma.databaseConfigHistory.create).mockResolvedValueOnce({} as any)

      const result = await DatabaseStatusValidator.syncConfigurationState(mockTenantId)

      expect(result.success).toBe(true)
      expect(result.changes.some(c => c.type === 'mismatch_detected')).toBe(true)
      expect(result.changes.some(c => c.type === 'restore_option')).toBe(true)
      expect(result.changes.some(c => c.type === 'cleanup_option')).toBe(true)
      expect(result.options?.canRestore).toBe(true)
      expect(result.options?.canCleanup).toBe(true)
      expect(result.options?.diagnosticTools).toContain('Test connection manually')
    })

    it('should validate connection when configuration exists and is healthy', async () => {
      const { DatabaseConfigurationService } = await import('../database-configuration-service')
      
      vi.mocked(prisma.tenant.findUnique).mockResolvedValueOnce({
        id: mockTenantId,
        name: 'Test Tenant',
        databaseHost: mockConfig.host,
        databasePort: mockConfig.port,
        databaseName: mockConfig.database,
        databaseUsername: mockConfig.username,
        databasePassword: mockConfig.password,
        databaseSSL: mockConfig.ssl,
        dedicatedDatabaseUrl: 'encrypted_url',
        databaseInstance: null,
      })

      vi.mocked(DatabaseConfigurationService.getConfiguration).mockResolvedValueOnce(mockConfig)
      vi.mocked(DatabaseConfigurationService.testConnection).mockResolvedValueOnce({
        success: true,
        message: 'Connection successful'
      })

      vi.mocked(prisma.databaseConfigHistory.create).mockResolvedValueOnce({} as any)

      const result = await DatabaseStatusValidator.syncConfigurationState(mockTenantId)

      expect(result.success).toBe(true)
      expect(result.changes.some(c => c.type === 'status_synced')).toBe(true)
    })
  })

  describe('verifyNoActiveConnections', () => {
    it('should return safe when no active connections', async () => {
      mockConnect.mockResolvedValueOnce(undefined)
      mockQuery.mockResolvedValueOnce({ rows: [] })
      mockEnd.mockResolvedValueOnce(undefined)

      const result = await DatabaseStatusValidator.verifyNoActiveConnections(
        mockConfig,
        'target_database'
      )

      expect(result.safe).toBe(true)
      expect(result.activeConnections).toBe(0)
    })

    it('should return unsafe when active connections exist', async () => {
      mockConnect.mockResolvedValueOnce(undefined)
      mockQuery.mockResolvedValueOnce({
        rows: [
          {
            pid: 12345,
            usename: 'test_user',
            application_name: 'psql',
            client_addr: '127.0.0.1',
            state: 'active',
          },
        ],
      })
      mockEnd.mockResolvedValueOnce(undefined)

      const result = await DatabaseStatusValidator.verifyNoActiveConnections(
        mockConfig,
        'target_database'
      )

      expect(result.safe).toBe(false)
      expect(result.activeConnections).toBe(1)
      expect(result.details).toHaveLength(1)
    })
  })

  describe('getResourceInventory', () => {
    it('should return comprehensive resource inventory with cleanup recommendations', async () => {
      mockConnect.mockResolvedValueOnce(undefined)
      mockQuery
        .mockResolvedValueOnce({
          rows: [
            { 
              name: 'tenant_db1', 
              owner: 'postgres', 
              size: '10 MB', 
              size_bytes: '10485760',
              active_connections: '0'
            },
            { 
              name: 'tenant_db2', 
              owner: 'postgres', 
              size: '5 MB', 
              size_bytes: '5242880',
              active_connections: '1'
            },
          ],
        })
        .mockResolvedValueOnce({
          rows: [
            { 
              name: 'user_1', 
              can_login: true, 
              member_of: ['role1'],
              owned_databases: '0',
              active_sessions: '0'
            },
            { 
              name: 'user_2', 
              can_login: false, 
              member_of: null,
              owned_databases: '1',
              active_sessions: '0'
            },
          ],
        })
      mockEnd.mockResolvedValueOnce(undefined)

      vi.mocked(prisma.tenant.findMany).mockResolvedValueOnce([
        {
          id: 'known-tenant',
          name: 'Known Tenant',
          databaseName: 'tenant_db2', // This one is known
          databaseUsername: 'user_2', // This one is known
          databaseHost: 'localhost',
          databasePort: 5432,
        },
      ])

      const result = await DatabaseStatusValidator.getResourceInventory(mockConfig)

      expect(result.databases).toHaveLength(2)
      expect(result.databases[0].name).toBe('tenant_db1')
      expect(result.databases[0].size).toBe('10 MB')
      expect(result.databases[0].matchesPattern).toBe(true)
      expect(result.databases[0].cleanupRecommendation).toBe('safe') // Unknown, no connections, small size
      
      expect(result.databases[1].name).toBe('tenant_db2')
      expect(result.databases[1].cleanupRecommendation).toBe('unsafe') // Known tenant database

      expect(result.users).toHaveLength(2)
      expect(result.users[0].name).toBe('user_1')
      expect(result.users[0].canLogin).toBe(true)
      expect(result.users[0].cleanupRecommendation).toBe('safe') // Unknown, no sessions, no owned DBs
      expect(result.users[1].memberOf).toEqual([])
      expect(result.users[1].cleanupRecommendation).toBe('unsafe') // Known tenant user
    })

    it('should recommend caution for large databases', async () => {
      mockConnect.mockResolvedValueOnce(undefined)
      mockQuery
        .mockResolvedValueOnce({
          rows: [
            { 
              name: 'large_db', 
              owner: 'postgres', 
              size: '200 MB', 
              size_bytes: '209715200', // > 100MB
              active_connections: '0'
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [] })
      mockEnd.mockResolvedValueOnce(undefined)

      vi.mocked(prisma.tenant.findMany).mockResolvedValueOnce([])

      const result = await DatabaseStatusValidator.getResourceInventory(mockConfig)

      expect(result.databases[0].cleanupRecommendation).toBe('caution') // Large database
    })
  })
})