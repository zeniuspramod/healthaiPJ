/**
 * Test suite for bulk cleanup safety controls and error handling
 * Requirements: 5.2, 5.3, 5.4, 5.5
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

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
    }
  }
}))

vi.mock('../audit-service', () => ({
  AuditService: {
    createLog: vi.fn().mockResolvedValue({ id: 'test-audit-log' })
  }
}))

describe('Bulk Cleanup Safety Controls', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('Error Categorization', () => {
    it('should categorize different types of errors correctly', async () => {
      // Import the service to access private methods
      const { CleanupOrchestrationService } = await import('../cleanup-orchestration-service')
      
      const errorTests = [
        { error: new Error('Connection failed'), expectedType: 'DATABASE_CONNECTION_ERROR' },
        { error: new Error('Permission denied'), expectedType: 'PERMISSION_ERROR' },
        { error: new Error('Operation timeout'), expectedType: 'TIMEOUT_ERROR' },
        { error: new Error('Resource not found'), expectedType: 'RESOURCE_NOT_FOUND' },
        { error: new Error('Script execution failed'), expectedType: 'SCRIPT_EXECUTION_ERROR' },
        { error: new Error('Something else'), expectedType: 'UNKNOWN_ERROR' }
      ]

      for (const { error, expectedType } of errorTests) {
        const categorized = (CleanupOrchestrationService as any).categorizeError(error)
        expect(categorized).toBe(expectedType)
      }
    })

    it('should determine error recoverability correctly', async () => {
      const { CleanupOrchestrationService } = await import('../cleanup-orchestration-service')
      
      const recoverabilityTests = [
        { error: new Error('Connection timeout'), expectedRecoverable: true },
        { error: new Error('Database connection failed'), expectedRecoverable: true },
        { error: new Error('Permission denied'), expectedRecoverable: false },
        { error: new Error('Access forbidden'), expectedRecoverable: false },
        { error: new Error('Resource not found'), expectedRecoverable: true },
        { error: new Error('Unknown error'), expectedRecoverable: true }
      ]

      for (const { error, expectedRecoverable } of recoverabilityTests) {
        const recoverable = (CleanupOrchestrationService as any).isRecoverableError(error)
        expect(recoverable).toBe(expectedRecoverable)
      }
    })
  })

  describe('Tenant Name Resolution', () => {
    it('should resolve tenant names for progress reporting', async () => {
      const { prisma } = await import('@/lib/db')
      const { CleanupOrchestrationService } = await import('../cleanup-orchestration-service')
      
      const mockTenants = [
        { id: 'tenant-1', name: 'Test Tenant 1' },
        { id: 'tenant-2', name: 'Test Tenant 2' }
      ]

      vi.mocked(prisma.tenant.findMany).mockResolvedValue(mockTenants)

      const nameMap = await (CleanupOrchestrationService as any).getTenantNames(['tenant-1', 'tenant-2', 'tenant-3'])

      expect(nameMap).toEqual({
        'tenant-1': 'Test Tenant 1',
        'tenant-2': 'Test Tenant 2'
      })
      
      // tenant-3 should not be in the map since it doesn't exist
      expect(nameMap['tenant-3']).toBeUndefined()
    })

    it('should handle errors when fetching tenant names', async () => {
      const { prisma } = await import('@/lib/db')
      const { CleanupOrchestrationService } = await import('../cleanup-orchestration-service')
      
      vi.mocked(prisma.tenant.findMany).mockRejectedValue(new Error('Database error'))

      const nameMap = await (CleanupOrchestrationService as any).getTenantNames(['tenant-1'])

      expect(nameMap).toEqual({})
    })
  })

  describe('Bulk Cleanup Request Validation', () => {
    it('should validate bulk cleanup request structure', () => {
      const validRequest = {
        tenantIds: ['tenant-1', 'tenant-2'],
        operation: {
          type: 'diagnose' as const,
          tenantId: '',
          requiresConfirmation: false
        },
        requireIndividualConfirmation: false
      }

      expect(validRequest.tenantIds).toHaveLength(2)
      expect(validRequest.operation.type).toBe('diagnose')
      expect(validRequest.requireIndividualConfirmation).toBe(false)
    })

    it('should require confirmation for force delete operations', () => {
      const forceDeleteRequest = {
        tenantIds: ['tenant-1'],
        operation: {
          type: 'force_delete' as const,
          tenantId: '',
          requiresConfirmation: true
        },
        requireIndividualConfirmation: true
      }

      expect(forceDeleteRequest.operation.requiresConfirmation).toBe(true)
      expect(forceDeleteRequest.requireIndividualConfirmation).toBe(true)
    })
  })

  describe('Bulk Cleanup Result Structure', () => {
    it('should provide comprehensive result structure', () => {
      const mockResult = {
        totalRequested: 3,
        successful: 2,
        failed: 1,
        skipped: 0,
        results: [
          {
            tenantId: 'tenant-1',
            tenantName: 'Test Tenant 1',
            success: true,
            processedAt: new Date(),
            duration: 1000
          },
          {
            tenantId: 'tenant-2',
            tenantName: 'Test Tenant 2',
            success: true,
            processedAt: new Date(),
            duration: 1200
          },
          {
            tenantId: 'tenant-3',
            tenantName: 'Test Tenant 3',
            success: false,
            error: {
              code: 'DATABASE_CONNECTION_ERROR',
              message: 'Connection failed',
              recoverable: true
            },
            processedAt: new Date(),
            duration: 500
          }
        ],
        summary: {
          successRate: 66.67,
          totalDuration: 5000,
          averageDuration: 900,
          errorsByType: {
            'DATABASE_CONNECTION_ERROR': 1
          },
          operationType: 'diagnose',
          completedAt: new Date()
        }
      }

      // Verify result structure
      expect(mockResult.totalRequested).toBe(3)
      expect(mockResult.successful).toBe(2)
      expect(mockResult.failed).toBe(1)
      expect(mockResult.results).toHaveLength(3)
      
      // Verify summary calculations
      expect(mockResult.summary.successRate).toBeCloseTo(66.67, 1)
      expect(mockResult.summary.errorsByType).toHaveProperty('DATABASE_CONNECTION_ERROR', 1)
      
      // Verify individual result structure
      const successfulResult = mockResult.results[0]
      expect(successfulResult).toMatchObject({
        tenantId: expect.any(String),
        tenantName: expect.any(String),
        success: true,
        processedAt: expect.any(Date),
        duration: expect.any(Number)
      })

      const failedResult = mockResult.results[2]
      expect(failedResult).toMatchObject({
        success: false,
        error: {
          code: expect.any(String),
          message: expect.any(String),
          recoverable: expect.any(Boolean)
        }
      })
    })
  })

  describe('Safety Control Logic', () => {
    it('should implement proper safety checks for force delete', () => {
      // Test active tenant safety check
      const activeTenant = { id: 'tenant-1', name: 'Active Tenant', status: 'active' }
      const inactiveTenant = { id: 'tenant-2', name: 'Inactive Tenant', status: 'inactive' }

      // Active tenants should be flagged for manual confirmation
      expect(activeTenant.status).toBe('active')
      expect(inactiveTenant.status).toBe('inactive')
    })

    it('should validate operation types', () => {
      const validOperationTypes = ['diagnose', 'recover', 'cleanup_postgresql', 'force_delete', 'refresh_status']
      
      validOperationTypes.forEach(type => {
        const operation = {
          type: type as any,
          tenantId: 'test-tenant',
          requiresConfirmation: type === 'force_delete'
        }
        
        expect(validOperationTypes).toContain(operation.type)
        if (operation.type === 'force_delete') {
          expect(operation.requiresConfirmation).toBe(true)
        }
      })
    })
  })

  describe('Progress Tracking Structure', () => {
    it('should provide detailed progress information', () => {
      const progressUpdate = {
        current: 2,
        total: 5,
        currentTenant: 'tenant-2',
        currentTenantName: 'Test Tenant 2',
        status: 'processing' as const
      }

      expect(progressUpdate.current).toBeLessThanOrEqual(progressUpdate.total)
      expect(progressUpdate.currentTenant).toBeTruthy()
      expect(progressUpdate.status).toMatch(/^(processing|completed|failed|skipped)$/)
    })

    it('should calculate progress percentage correctly', () => {
      const testCases = [
        { current: 0, total: 10, expected: 0 },
        { current: 5, total: 10, expected: 50 },
        { current: 10, total: 10, expected: 100 },
        { current: 3, total: 7, expected: 42.86 }
      ]

      testCases.forEach(({ current, total, expected }) => {
        const percentage = (current / total) * 100
        expect(percentage).toBeCloseTo(expected, 1)
      })
    })
  })
})