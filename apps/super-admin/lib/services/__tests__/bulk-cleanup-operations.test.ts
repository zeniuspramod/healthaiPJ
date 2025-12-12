/**
 * Test suite for bulk cleanup operations with safety controls
 * Requirements: 5.2, 5.3, 5.4, 5.5
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { CleanupOrchestrationService, type BulkCleanupRequest, type CleanupOperation } from '../cleanup-orchestration-service'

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

vi.mock('child_process', () => ({
  spawn: vi.fn().mockReturnValue({
    stdout: { on: vi.fn() },
    stderr: { on: vi.fn() },
    on: vi.fn((event, callback) => {
      if (event === 'close') {
        setTimeout(() => callback(0), 10)
      }
    })
  })
}))

describe('Bulk Cleanup Operations', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('Sequential Processing with Progress Reporting', () => {
    it('should process tenants sequentially and report detailed progress', async () => {
      // Requirement 5.2: Sequential execution with detailed progress reporting
      const mockTenants = [
        { id: 'tenant-1', name: 'Test Tenant 1', status: 'inactive' },
        { id: 'tenant-2', name: 'Test Tenant 2', status: 'inactive' },
        { id: 'tenant-3', name: 'Test Tenant 3', status: 'inactive' }
      ]

      const { prisma } = await import('@/lib/db')
      vi.mocked(prisma.tenant.findMany).mockResolvedValue(mockTenants)
      vi.mocked(prisma.tenant.findUnique).mockImplementation(({ where }) => {
        return Promise.resolve(mockTenants.find(t => t.id === where.id) || null)
      })

      const progressUpdates: Array<{
        current: number
        total: number
        currentTenant: string
        status: string
      }> = []

      const request: BulkCleanupRequest = {
        tenantIds: ['tenant-1', 'tenant-2', 'tenant-3'],
        operation: {
          type: 'diagnose',
          tenantId: '',
          requiresConfirmation: false
        },
        requireIndividualConfirmation: false
      }

      const result = await CleanupOrchestrationService.executeBulkCleanup(
        request,
        'test-user',
        (progress) => {
          progressUpdates.push({
            current: progress.current,
            total: progress.total,
            currentTenant: progress.currentTenant,
            status: progress.status
          })
        }
      )

      // Verify sequential processing
      expect(progressUpdates).toHaveLength(3)
      expect(progressUpdates[0]).toMatchObject({
        current: 1,
        total: 3,
        currentTenant: 'tenant-1',
        status: 'processing'
      })
      expect(progressUpdates[2]).toMatchObject({
        current: 3,
        total: 3,
        currentTenant: 'tenant-3'
      })

      // Verify detailed result structure
      expect(result).toMatchObject({
        totalRequested: 3,
        summary: {
          operationType: 'diagnose',
          successRate: expect.any(Number),
          totalDuration: expect.any(Number),
          averageDuration: expect.any(Number),
          errorsByType: expect.any(Object),
          completedAt: expect.any(Date)
        }
      })

      expect(result.results).toHaveLength(3)
      result.results.forEach(r => {
        expect(r).toMatchObject({
          tenantId: expect.any(String),
          tenantName: expect.any(String),
          processedAt: expect.any(Date),
          duration: expect.any(Number)
        })
      })
    })
  })

  describe('Error Handling and Continuation', () => {
    it('should continue with remaining tenants when individual operations fail', async () => {
      // Requirement 5.3: Continue with remaining tenants on individual failures
      const mockTenants = [
        { id: 'tenant-1', name: 'Test Tenant 1', status: 'inactive' },
        { id: 'tenant-2', name: 'Test Tenant 2', status: 'inactive' },
        { id: 'tenant-3', name: 'Test Tenant 3', status: 'inactive' }
      ]

      const { prisma } = await import('@/lib/db')
      vi.mocked(prisma.tenant.findMany).mockResolvedValue(mockTenants)
      vi.mocked(prisma.tenant.findUnique).mockImplementation(({ where }) => {
        if (where.id === 'tenant-2') {
          throw new Error('Database connection failed')
        }
        return Promise.resolve(mockTenants.find(t => t.id === where.id) || null)
      })

      const request: BulkCleanupRequest = {
        tenantIds: ['tenant-1', 'tenant-2', 'tenant-3'],
        operation: {
          type: 'diagnose',
          tenantId: '',
          requiresConfirmation: false
        },
        requireIndividualConfirmation: false
      }

      const result = await CleanupOrchestrationService.executeBulkCleanup(request, 'test-user')

      // Should process all tenants despite failure in the middle
      expect(result.totalRequested).toBe(3)
      expect(result.failed).toBe(1)
      expect(result.results).toHaveLength(3)

      // Verify the failed tenant has error information
      const failedResult = result.results.find(r => r.tenantId === 'tenant-2')
      expect(failedResult).toMatchObject({
        success: false,
        error: {
          code: expect.any(String),
          message: expect.stringContaining('Database connection failed'),
          recoverable: expect.any(Boolean)
        }
      })

      // Verify error categorization in summary
      expect(result.summary.errorsByType).toHaveProperty('DATABASE_CONNECTION_ERROR', 1)
    })
  })

  describe('Individual Confirmation for Force Delete', () => {
    it('should require individual confirmation for force delete operations', async () => {
      // Requirement 5.4: Individual confirmation for force delete operations
      const mockTenants = [
        { id: 'tenant-1', name: 'Test Tenant 1', status: 'active' }, // Active tenant should be skipped
        { id: 'tenant-2', name: 'Test Tenant 2', status: 'inactive' }
      ]

      const { prisma } = await import('@/lib/db')
      vi.mocked(prisma.tenant.findMany).mockResolvedValue(mockTenants)
      vi.mocked(prisma.tenant.findUnique).mockImplementation(({ where }) => {
        return Promise.resolve(mockTenants.find(t => t.id === where.id) || null)
      })

      const request: BulkCleanupRequest = {
        tenantIds: ['tenant-1', 'tenant-2'],
        operation: {
          type: 'force_delete',
          tenantId: '',
          requiresConfirmation: true
        },
        requireIndividualConfirmation: true
      }

      const result = await CleanupOrchestrationService.executeBulkCleanup(request, 'test-user')

      // Active tenant should be skipped due to safety check
      expect(result.skipped).toBe(1)
      const skippedResult = result.results.find(r => r.tenantId === 'tenant-1')
      expect(skippedResult).toMatchObject({
        skipped: true,
        skipReason: 'Active tenant requires manual confirmation for force delete'
      })
    })
  })

  describe('Bulk Operation Summaries', () => {
    it('should provide comprehensive summaries with success rates and error logs', async () => {
      // Requirement 5.5: Bulk operation summaries with success rates and detailed error logs
      const mockTenants = [
        { id: 'tenant-1', name: 'Test Tenant 1', status: 'inactive' },
        { id: 'tenant-2', name: 'Test Tenant 2', status: 'inactive' },
        { id: 'tenant-3', name: 'Test Tenant 3', status: 'inactive' },
        { id: 'tenant-4', name: 'Test Tenant 4', status: 'inactive' }
      ]

      const { prisma } = await import('@/lib/db')
      vi.mocked(prisma.tenant.findMany).mockResolvedValue(mockTenants)
      vi.mocked(prisma.tenant.findUnique).mockImplementation(({ where }) => {
        // Simulate different failure types
        if (where.id === 'tenant-2') {
          throw new Error('Permission denied')
        }
        if (where.id === 'tenant-3') {
          throw new Error('Connection timeout')
        }
        return Promise.resolve(mockTenants.find(t => t.id === where.id) || null)
      })

      const request: BulkCleanupRequest = {
        tenantIds: ['tenant-1', 'tenant-2', 'tenant-3', 'tenant-4'],
        operation: {
          type: 'cleanup_postgresql',
          tenantId: '',
          requiresConfirmation: false
        },
        requireIndividualConfirmation: false
      }

      const result = await CleanupOrchestrationService.executeBulkCleanup(request, 'test-user')

      // Verify comprehensive summary
      expect(result.summary).toMatchObject({
        operationType: 'cleanup_postgresql',
        successRate: 50, // 2 successful out of 4
        totalDuration: expect.any(Number),
        averageDuration: expect.any(Number),
        completedAt: expect.any(Date),
        errorsByType: {
          PERMISSION_ERROR: 1,
          TIMEOUT_ERROR: 1
        }
      })

      // Verify success rate calculation
      expect(result.successful).toBe(2)
      expect(result.failed).toBe(2)
      expect(result.summary.successRate).toBe(50)

      // Verify error categorization
      expect(result.summary.errorsByType).toHaveProperty('PERMISSION_ERROR', 1)
      expect(result.summary.errorsByType).toHaveProperty('TIMEOUT_ERROR', 1)
    })
  })

  describe('Safety Controls', () => {
    it('should validate tenant existence before processing', async () => {
      const { prisma } = await import('@/lib/db')
      vi.mocked(prisma.tenant.findMany).mockResolvedValue([])
      vi.mocked(prisma.tenant.findUnique).mockResolvedValue(null) // Tenant not found

      const request: BulkCleanupRequest = {
        tenantIds: ['non-existent-tenant'],
        operation: {
          type: 'force_delete',
          tenantId: '',
          requiresConfirmation: true
        },
        requireIndividualConfirmation: true
      }

      const result = await CleanupOrchestrationService.executeBulkCleanup(request, 'test-user')

      expect(result.skipped).toBe(1)
      expect(result.results[0]).toMatchObject({
        skipped: true,
        skipReason: 'Tenant not found'
      })
    })

    it('should categorize and track different error types', async () => {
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
  })
})