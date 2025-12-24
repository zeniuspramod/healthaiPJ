import { describe, it, expect, beforeEach, vi } from 'vitest'
import { IntegrationConfigurationService } from './integration-configuration-service'
import prisma from '@/lib/db'

// Mock the database
vi.mock('@/lib/db', () => ({
  default: {
    integration: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    integrationLog: {
      create: vi.fn(),
    },
  },
}))

// Mock the audit service
vi.mock('@healthai/services', () => ({
  AuditService: {
    logAction: vi.fn(),
  },
}))

describe('IntegrationConfigurationService - testIntegration', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should test integration successfully and log to audit', async () => {
    const mockIntegration = {
      id: 'int-123',
      tenantId: 'tenant-123',
      provider: 'openai',
      category: 'llm',
      config: { apiKey: 'sk_test_123' },
      tenant: {
        id: 'tenant-123',
        name: 'Test Hospital',
      },
    }

    vi.mocked(prisma.integration.findUnique).mockResolvedValue(mockIntegration as any)
    vi.mocked(prisma.integration.update).mockResolvedValue(mockIntegration as any)
    vi.mocked(prisma.integrationLog.create).mockResolvedValue({} as any)

    const result = await IntegrationConfigurationService.testIntegration(
      'int-123',
      'admin-123',
      'super_admin'
    )

    expect(result.success).toBe(true)
    expect(result.latency).toBeGreaterThanOrEqual(0)
    expect(result.details?.provider).toBe('openai')
    expect(result.details?.category).toBe('llm')
    expect(result.details?.tenantName).toBe('Test Hospital')

    // Verify integration status was updated
    expect(prisma.integration.update).toHaveBeenCalledWith({
      where: { id: 'int-123' },
      data: expect.objectContaining({
        status: 'active',
        healthStatus: 'healthy',
      }),
    })

    // Verify integration log was created
    expect(prisma.integrationLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        tenantId: 'tenant-123',
        integrationId: 'int-123',
        action: 'test_connection',
        status: 'success',
      }),
    })
  })

  it('should sanitize error messages containing API keys', async () => {
    const mockIntegration = {
      id: 'int-123',
      tenantId: 'tenant-123',
      provider: 'openai',
      category: 'llm',
      tenant: {
        id: 'tenant-123',
        name: 'Test Hospital',
      },
    }

    vi.mocked(prisma.integration.findUnique).mockResolvedValue(mockIntegration as any)
    vi.mocked(prisma.integrationLog.create).mockResolvedValue({} as any)

    // Mock an error with sensitive data during the update (simulating test failure)
    const errorWithKey = new Error('API request failed with key sk_test_1234567890abcdef')
    vi.mocked(prisma.integration.update).mockRejectedValueOnce(errorWithKey)

    const result = await IntegrationConfigurationService.testIntegration(
      'int-123',
      'admin-123',
      'super_admin'
    )

    expect(result.success).toBe(false)
    expect(result.error).not.toContain('sk_test_1234567890abcdef')
    expect(result.error).toContain('****')
  })

  it('should sanitize Bearer tokens in error messages', async () => {
    const mockIntegration = {
      id: 'int-123',
      tenantId: 'tenant-123',
      provider: 'stripe',
      category: 'payment',
      tenant: {
        id: 'tenant-123',
        name: 'Test Clinic',
      },
    }

    vi.mocked(prisma.integration.findUnique).mockResolvedValue(mockIntegration as any)

    const errorWithToken = new Error('Unauthorized: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9')
    vi.mocked(prisma.integration.update).mockRejectedValueOnce(errorWithToken)

    const result = await IntegrationConfigurationService.testIntegration(
      'int-123',
      'admin-123',
      'super_admin'
    )

    expect(result.success).toBe(false)
    expect(result.error).not.toContain('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9')
    expect(result.error).toContain('****')
  })

  it('should sanitize password in URL format', async () => {
    const mockIntegration = {
      id: 'int-123',
      tenantId: 'tenant-123',
      provider: 'database',
      category: 'storage',
      tenant: {
        id: 'tenant-123',
        name: 'Test Practice',
      },
    }

    vi.mocked(prisma.integration.findUnique).mockResolvedValue(mockIntegration as any)

    const errorWithPassword = new Error('Connection failed: postgresql://user:secretpass123@localhost:5432/db')
    vi.mocked(prisma.integration.update).mockRejectedValueOnce(errorWithPassword)

    const result = await IntegrationConfigurationService.testIntegration(
      'int-123',
      'admin-123',
      'super_admin'
    )

    expect(result.success).toBe(false)
    expect(result.error).not.toContain('secretpass123')
    expect(result.error).toContain('****')
  })

  it('should work without admin ID for tenant admin use', async () => {
    const mockIntegration = {
      id: 'int-123',
      tenantId: 'tenant-123',
      provider: 'twilio',
      category: 'sms',
      tenant: {
        id: 'tenant-123',
        name: 'Test Hospital',
      },
    }

    vi.mocked(prisma.integration.findUnique).mockResolvedValue(mockIntegration as any)
    vi.mocked(prisma.integration.update).mockResolvedValue(mockIntegration as any)
    vi.mocked(prisma.integrationLog.create).mockResolvedValue({} as any)

    const result = await IntegrationConfigurationService.testIntegration('int-123')

    expect(result.success).toBe(true)
    // Audit log should not be called when no admin ID provided
    const { AuditService } = await import('@healthai/services')
    expect(AuditService.logAction).not.toHaveBeenCalled()
  })

  it('should throw error if integration not found', async () => {
    vi.mocked(prisma.integration.findUnique).mockResolvedValue(null)

    await expect(
      IntegrationConfigurationService.testIntegration('nonexistent-id')
    ).rejects.toThrow('Integration not found')
  })
})
