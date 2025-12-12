import { describe, it, expect, vi, beforeEach } from 'vitest'
import { addTenantFilter } from './database-helpers'
import { validateResourceAccess } from './api-protection'
import { getTenantContext } from './tenant-isolation'

// Mock the auth function
vi.mock('@/auth', () => ({
  auth: vi.fn(),
}))

// Mock the database client
vi.mock('@/lib/db-client', () => ({
  requiresTenantFilter: vi.fn(),
  getDbClient: vi.fn(),
}))

// Mock the database isolation service
vi.mock('@/lib/services/database-isolation-service', () => ({
  DatabaseIsolationService: {
    getTenantDatabaseConnection: vi.fn(),
  },
}))

describe('Tenant Isolation Middleware', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('addTenantFilter', () => {
    it('should add tenantId to where clause for shared deployment', async () => {
      const { requiresTenantFilter } = await import('@/lib/db-client')
      vi.mocked(requiresTenantFilter).mockResolvedValue(true)

      const tenantId = 'tenant-123'
      const where = { status: 'active' }
      
      const result = await addTenantFilter(tenantId, where)
      
      expect(result).toEqual({
        status: 'active',
        tenantId: 'tenant-123',
      })
    })

    it('should still add tenantId for isolated deployment (security layer)', async () => {
      const { requiresTenantFilter } = await import('@/lib/db-client')
      vi.mocked(requiresTenantFilter).mockResolvedValue(false)

      const tenantId = 'tenant-123'
      const where = { status: 'active' }
      
      const result = await addTenantFilter(tenantId, where)
      
      expect(result).toEqual({
        status: 'active',
        tenantId: 'tenant-123',
      })
    })

    it('should handle empty where clause', async () => {
      const { requiresTenantFilter } = await import('@/lib/db-client')
      vi.mocked(requiresTenantFilter).mockResolvedValue(true)

      const tenantId = 'tenant-123'
      
      const result = await addTenantFilter(tenantId, {})
      
      expect(result).toEqual({
        tenantId: 'tenant-123',
      })
    })
  })

  describe('validateResourceAccess', () => {
    it('should return true when tenant IDs match', async () => {
      const tenantId = 'tenant-123'
      const resourceTenantId = 'tenant-123'
      
      const result = await validateResourceAccess(
        tenantId,
        resourceTenantId,
        'patient',
        'patient-456'
      )
      
      expect(result).toBe(true)
    })

    it('should return false when tenant IDs do not match', async () => {
      const tenantId = 'tenant-123'
      const resourceTenantId = 'tenant-456'
      
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      
      const result = await validateResourceAccess(
        tenantId,
        resourceTenantId,
        'patient',
        'patient-456'
      )
      
      expect(result).toBe(false)
      expect(consoleSpy).toHaveBeenCalledWith(
        'SECURITY VIOLATION: Cross-tenant resource access attempt',
        expect.objectContaining({
          authenticatedTenantId: tenantId,
          resourceTenantId,
          resourceType: 'patient',
          resourceId: 'patient-456',
        })
      )
      
      consoleSpy.mockRestore()
    })
  })

  describe('getTenantContext', () => {
    it('should return null when no session exists', async () => {
      const { auth } = await import('@/auth')
      vi.mocked(auth).mockResolvedValue(null)

      const result = await getTenantContext()
      
      expect(result).toBeNull()
    })

    it('should return null for super admin users', async () => {
      const { auth } = await import('@/auth')
      vi.mocked(auth).mockResolvedValue({
        user: {
          id: 'user-123',
          role: 'super_admin',
          tenantId: null,
        },
      } as any)

      const result = await getTenantContext()
      
      expect(result).toBeNull()
    })

    it('should return tenant context for valid tenant user', async () => {
      const { auth } = await import('@/auth')
      const { requiresTenantFilter } = await import('@/lib/db-client')
      const { DatabaseIsolationService } = await import('@/lib/services/database-isolation-service')

      vi.mocked(auth).mockResolvedValue({
        user: {
          id: 'user-123',
          role: 'doctor',
          tenantId: 'tenant-123',
          subdomain: 'hospital-a',
        },
      } as any)

      vi.mocked(requiresTenantFilter).mockResolvedValue(true)
      vi.mocked(DatabaseIsolationService.getTenantDatabaseConnection).mockResolvedValue({
        type: 'shared',
        connectionString: 'postgresql://...',
        tenantId: 'tenant-123',
        requiresTenantFilter: true,
      })

      const result = await getTenantContext()
      
      expect(result).toEqual({
        tenantId: 'tenant-123',
        userId: 'user-123',
        role: 'doctor',
        databaseStrategy: 'shared',
        requiresTenantFilter: true,
        subdomain: 'hospital-a',
      })
    })
  })
})