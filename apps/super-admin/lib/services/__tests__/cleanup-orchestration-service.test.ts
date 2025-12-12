import { describe, it, expect, beforeEach, vi } from 'vitest'
import { CleanupOrchestrationService, CleanupOperation } from '../cleanup-orchestration-service'
import { AuditService } from '../audit-service'
import { prisma } from '@/lib/db'

// Mock dependencies
vi.mock('@/lib/db', () => ({
  prisma: {
    tenant: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      delete: vi.fn(),
    },
    auditLog: {
      findFirst: vi.fn(),
    },
  },
}))

vi.mock('../audit-service', () => ({
  AuditService: {
    createLog: vi.fn(),
  },
}))

// Mock child_process spawn
vi.mock('child_process', () => {
  return {
    spawn: vi.fn(),
  }
})

describe('CleanupOrchestrationService', () => {
  const mockTenantId = 'test-tenant-id'
  const mockUserId = 'test-user-id'

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('detectCleanupCandidates', () => {
    it('should detect tenants with partial provisioning', async () => {
      // Mock tenants with partial configuration
      vi.mocked(prisma.tenant.findMany).mockResolvedValueOnce([
        {
          id: 'tenant-1',
          name: 'Test Tenant 1',
          databaseHost: 'localhost',
          databasePort: 5432,
          databaseName: 'tenant_1',
          databaseUsername: 'user_1',
          databasePassword: 'encrypted_password',
          dedicatedDatabaseUrl: null, // Missing - indicates partial provisioning
          updatedAt: new Date(),
          databaseInstance: [],
        },
      ])

      // Mock diagnostic script output
      const mockChild = {
        stdout: { on: vi.fn() },
        stderr: { on: vi.fn() },
        on: vi.fn(),
      }

      mockSpawn.mockReturnValueOnce(mockChild)

      // Simulate script completion with partial provisioning detected
      mockChild.on.mockImplementation((event, callback) => {
        if (event === 'close') {
          callback(0) // Success exit code
        }
      })

      mockChild.stdout.on.mockImplementation((event, callback) => {
        if (event === 'data') {
          callback(Buffer.from(`
            📋 Tenant Information:
               Name: Test Tenant 1
               Deployment Model: isolated
            🔍 Analysis:
               ⚠️ Partial configuration detected - likely failed provisioning
          `))
        }
      })

      const candidates = await CleanupOrchestrationService.detectCleanupCandidates()

      expect(candidates).toHaveLength(1)
      expect(candidates[0].tenantId).toBe('tenant-1')
      expect(candidates[0].state).toBe('partial')
      expect(candidates[0].issues).toHaveLength(1)
      expect(candidates[0].issues[0].type).toBe('failed_provisioning')
    })

    it('should return empty array when no problematic tenants found', async () => {
      vi.mocked(prisma.tenant.findMany).mockResolvedValueOnce([])

      const candidates = await CleanupOrchestrationService.detectCleanupCandidates()

      expect(candidates).toHaveLength(0)
    })
  })

  describe('executeCleanupOperation', () => {
    it('should execute diagnose operation successfully', async () => {
      const operation: CleanupOperation = {
        type: 'diagnose',
        tenantId: mockTenantId,
        requiresConfirmation: false,
      }

      vi.mocked(AuditService.createLog).mockResolvedValue({} as any)

      // Mock successful diagnostic
      const mockChild = {
        stdout: { on: vi.fn() },
        stderr: { on: vi.fn() },
        on: vi.fn(),
      }

      mockSpawn.mockReturnValueOnce(mockChild)

      mockChild.on.mockImplementation((event, callback) => {
        if (event === 'close') {
          callback(0)
        }
      })

      mockChild.stdout.on.mockImplementation((event, callback) => {
        if (event === 'data') {
          callback(Buffer.from('✅ Clean state - ready for database provisioning'))
        }
      })

      const result = await CleanupOrchestrationService.executeCleanupOperation(
        mockTenantId,
        operation,
        mockUserId
      )

      expect(result.success).toBe(true)
      expect(result.message).toContain('Diagnostic completed')
      expect(AuditService.createLog).toHaveBeenCalledTimes(2) // Start and completion logs
    })
  })

  describe('schedulePeriodicScan', () => {
    it('should handle scan failures gracefully', async () => {
      vi.mocked(prisma.tenant.findMany).mockRejectedValueOnce(new Error('Database error'))
      vi.mocked(AuditService.createLog).mockResolvedValue({} as any)

      await CleanupOrchestrationService.schedulePeriodicScan()

      expect(AuditService.createLog).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'periodic_cleanup_scan_failed',
          severity: 'critical',
        })
      )
    })
  })
})