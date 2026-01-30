import { describe, it, expect, beforeEach, afterEach, vi, Mock } from 'vitest'
import {
  LicenseValidationService,
  getSuperAdminApiClient,
  TenantConfigService,
  type LicenseType
} from '@healthai/services'

// Mock dependencies
vi.mock('@healthai/services', async (importOriginal) => {
  const actual = await importOriginal<any>()
  return {
    ...actual,
    getSuperAdminApiClient: vi.fn(),
    TenantConfigService: {
      ...actual.TenantConfigService,
      getConfig: vi.fn(),
      getCachedLicenses: vi.fn(),
      updateCachedLicenses: vi.fn(),
    },
    LicenseValidationService: {
      ...actual.LicenseValidationService,
      clearAllCache: vi.fn(),
    }
  }
})

const mockGetSuperAdminApiClient = getSuperAdminApiClient as Mock
const mockTenantConfigService = TenantConfigService as any

describe('LicenseValidationService', () => {
  const testTenantId = 'test-tenant-123'
  const mockLicenses: LicenseType[] = [
    {
      id: '1',
      key: 'inpatient',
      name: 'Inpatient Management',
      description: 'Full inpatient management features',
      category: 'module',
      hasQuantity: false,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      id: '2',
      key: 'pharmacy',
      name: 'Pharmacy Management',
      description: 'Pharmacy and medication management',
      category: 'module',
      hasQuantity: false,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      id: '3',
      key: 'telehealth',
      name: 'Telehealth',
      description: 'Video consultations',
      category: 'feature',
      hasQuantity: false,
      isActive: false, // Inactive license
      createdAt: new Date(),
      updatedAt: new Date()
    }
  ]

  const mockApiClient = {
    getLicenses: vi.fn()
  }

  beforeEach(() => {
    // Reset all mocks
    vi.clearAllMocks()

    // Clear cache
    LicenseValidationService.clearAllCache()

    // Setup default mocks
    mockGetSuperAdminApiClient.mockResolvedValue(mockApiClient)
    mockApiClient.getLicenses.mockResolvedValue(mockLicenses)

    mockTenantConfigService.getConfig = vi.fn()
    mockTenantConfigService.getCachedLicenses = vi.fn()
    mockTenantConfigService.updateCachedLicenses = vi.fn()
  })

  afterEach(() => {
    // Clean up
    LicenseValidationService.clearAllCache()
  })

  describe('hasFeature', () => {
    it('should return true for active licensed features', async () => {
      const result = await LicenseValidationService.hasFeature(testTenantId, 'inpatient')
      expect(result).toBe(true)
    })

    it('should return false for inactive licensed features', async () => {
      const result = await LicenseValidationService.hasFeature(testTenantId, 'telehealth')
      expect(result).toBe(false)
    })

    it('should return false for unlicensed features', async () => {
      const result = await LicenseValidationService.hasFeature(testTenantId, 'laboratory')
      expect(result).toBe(false)
    })

    it('should handle partial feature key matches', async () => {
      const result = await LicenseValidationService.hasFeature(testTenantId, 'inpatient-management')
      expect(result).toBe(true)
    })

    it('should gracefully degrade to cached data when API fails', async () => {
      // Mock API failure
      mockApiClient.getLicenses.mockRejectedValue(new Error('API unavailable'))

      // Mock cached data
      mockTenantConfigService.getCachedLicenses.mockResolvedValue(mockLicenses)

      const result = await LicenseValidationService.hasFeature(testTenantId, 'pharmacy')
      expect(result).toBe(true)
    })

    it('should return false when both API and cache fail', async () => {
      // Mock API failure
      mockApiClient.getLicenses.mockRejectedValue(new Error('API unavailable'))

      // Mock cache failure
      mockTenantConfigService.getCachedLicenses.mockResolvedValue(null)

      const result = await LicenseValidationService.hasFeature(testTenantId, 'pharmacy')
      expect(result).toBe(false)
    })
  })

  describe('getActiveLicenses', () => {
    it('should return only active licenses', async () => {
      const result = await LicenseValidationService.getActiveLicenses(testTenantId)

      expect(result).toHaveLength(2)
      expect(result.every(license => license.isActive)).toBe(true)
      expect(result.map(l => l.key)).toEqual(['inpatient', 'pharmacy'])
    })

    it('should use cached data when available and fresh', async () => {
      // First call to populate cache
      await LicenseValidationService.getActiveLicenses(testTenantId)

      // Second call should use cache
      const result = await LicenseValidationService.getActiveLicenses(testTenantId)

      expect(mockApiClient.getLicenses).toHaveBeenCalledTimes(1)
      expect(result).toHaveLength(2)
    })
  })

  describe('getActiveLicensesWithMetadata', () => {
    it('should return metadata about cache status', async () => {
      const result = await LicenseValidationService.getActiveLicensesWithMetadata(testTenantId)

      expect(result).toMatchObject({
        licenses: expect.any(Array),
        isStale: false,
        cacheAge: 0,
        lastSync: expect.any(Date)
      })
      expect(result.licenses).toHaveLength(2)
    })

    it('should indicate stale data when using old cache', async () => {
      // First call to populate cache
      await LicenseValidationService.getActiveLicenses(testTenantId)

      // Mock time passage (6 minutes)
      const originalNow = Date.now
      Date.now = vi.fn(() => originalNow() + 6 * 60 * 1000)

      try {
        const result = await LicenseValidationService.getActiveLicensesWithMetadata(testTenantId)
        expect(result.isStale).toBe(true)
        expect(result.cacheAge).toBeGreaterThan(5)
      } finally {
        Date.now = originalNow
      }
    })
  })

  describe('refreshLicenses', () => {
    it('should fetch fresh data from API', async () => {
      const result = await LicenseValidationService.refreshLicenses(testTenantId)

      expect(mockApiClient.getLicenses).toHaveBeenCalledWith(testTenantId)
      expect(result).toEqual(mockLicenses)
    })

    it('should prevent concurrent refresh requests', async () => {
      // Start multiple refresh requests simultaneously
      const promises = [
        LicenseValidationService.refreshLicenses(testTenantId),
        LicenseValidationService.refreshLicenses(testTenantId),
        LicenseValidationService.refreshLicenses(testTenantId)
      ]

      await Promise.all(promises)

      // Should only make one API call
      expect(mockApiClient.getLicenses).toHaveBeenCalledTimes(1)
    })
  })

  describe('cache management', () => {
    it('should cache licenses in memory', async () => {
      await LicenseValidationService.getActiveLicenses(testTenantId)

      const cached = LicenseValidationService.getCachedLicenses(testTenantId)
      expect(cached).toEqual(mockLicenses)
    })

    it('should detect stale cache', async () => {
      await LicenseValidationService.getActiveLicenses(testTenantId)

      // Initially not stale
      expect(LicenseValidationService.isCacheStale(testTenantId)).toBe(false)

      // Mock time passage (6 minutes)
      const originalNow = Date.now
      Date.now = vi.fn(() => originalNow() + 6 * 60 * 1000)

      try {
        expect(LicenseValidationService.isCacheStale(testTenantId)).toBe(true)
      } finally {
        Date.now = originalNow
      }
    })

    it('should clear cache for specific tenant', async () => {
      await LicenseValidationService.getActiveLicenses(testTenantId)

      expect(LicenseValidationService.getCachedLicenses(testTenantId)).toHaveLength(3)

      LicenseValidationService.clearCache(testTenantId)

      expect(LicenseValidationService.getCachedLicenses(testTenantId)).toHaveLength(0)
    })

    it('should provide cache statistics', async () => {
      await LicenseValidationService.getActiveLicenses(testTenantId)
      await LicenseValidationService.getActiveLicenses('another-tenant')

      const stats = LicenseValidationService.getCacheStats()

      expect(stats.size).toBe(2)
      expect(stats.tenants).toContain(testTenantId)
      expect(stats.tenants).toContain('another-tenant')
    })
  })

  describe('warning messages', () => {
    it('should return null for fresh cache', async () => {
      await LicenseValidationService.getActiveLicenses(testTenantId)

      const warning = LicenseValidationService.getStaleWarningMessage(testTenantId)
      expect(warning).toBeNull()
    })

    it('should return appropriate warning for stale cache', async () => {
      await LicenseValidationService.getActiveLicenses(testTenantId)

      // Mock time passage (10 minutes)
      const originalNow = Date.now
      Date.now = vi.fn(() => originalNow() + 10 * 60 * 1000)

      try {
        const warning = LicenseValidationService.getStaleWarningMessage(testTenantId)
        expect(warning).toContain('10 minutes old')
      } finally {
        Date.now = originalNow
      }
    })

    it('should return appropriate warning for very stale cache', async () => {
      await LicenseValidationService.getActiveLicenses(testTenantId)

      // Mock time passage (2 hours)
      const originalNow = Date.now
      Date.now = vi.fn(() => originalNow() + 2 * 60 * 60 * 1000)

      try {
        const warning = LicenseValidationService.getStaleWarningMessage(testTenantId)
        expect(warning).toContain('2 hours old')
      } finally {
        Date.now = originalNow
      }
    })
  })

  describe('convenience functions', () => {
    it('should export hasFeature convenience function', async () => {
      const result = await LicenseValidationService.hasFeature(testTenantId, 'inpatient')
      expect(result).toBe(true)
    })

    it('should export getActiveLicenses convenience function', async () => {
      const result = await LicenseValidationService.getActiveLicenses(testTenantId)
      expect(result).toHaveLength(2)
    })
  })

  describe('batch operations', () => {
    it('should batch refresh licenses for multiple tenants', async () => {
      const tenantIds = ['tenant1', 'tenant2', 'tenant3']

      const results = await LicenseValidationService.batchRefreshLicenses(tenantIds)

      expect(results.size).toBe(3)
      expect(mockApiClient.getLicenses).toHaveBeenCalledTimes(3)

      for (const tenantId of tenantIds) {
        expect(results.get(tenantId)).toEqual(mockLicenses)
      }
    })

    it('should handle failures in batch refresh gracefully', async () => {
      const tenantIds = ['tenant1', 'tenant2']

      // Mock failure for second tenant
      mockApiClient.getLicenses
        .mockResolvedValueOnce(mockLicenses)
        .mockRejectedValueOnce(new Error('API error'))

      const results = await LicenseValidationService.batchRefreshLicenses(tenantIds)

      expect(results.size).toBe(2)
      expect(results.get('tenant1')).toEqual(mockLicenses)
      expect(results.get('tenant2')).toEqual([])
    })
  })

  describe('force refresh', () => {
    it('should bypass cache and fetch fresh data', async () => {
      // Populate cache first
      await LicenseValidationService.getActiveLicenses(testTenantId)

      // Modify mock to return different data
      const newLicenses = [...mockLicenses, {
        id: '4',
        key: 'laboratory',
        name: 'Laboratory',
        description: 'Lab management',
        category: 'module' as const,
        hasQuantity: false,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      }]
      mockApiClient.getLicenses.mockResolvedValue(newLicenses)

      const result = await LicenseValidationService.forceRefreshLicenses(testTenantId)

      expect(result).toEqual(newLicenses)
      expect(mockApiClient.getLicenses).toHaveBeenCalledTimes(2) // Once for initial, once for force refresh
    })
  })

  describe('availability check', () => {
    it('should return true when license validation is available', async () => {
      const isAvailable = await LicenseValidationService.isLicenseValidationAvailable(testTenantId)
      expect(isAvailable).toBe(true)
    })

    it('should return false when license validation fails completely', async () => {
      // Mock complete failure
      mockApiClient.getLicenses.mockRejectedValue(new Error('API unavailable'))
      mockTenantConfigService.getCachedLicenses.mockRejectedValue(new Error('DB unavailable'))

      const isAvailable = await LicenseValidationService.isLicenseValidationAvailable(testTenantId)
      expect(isAvailable).toBe(false)
    })
  })
})
