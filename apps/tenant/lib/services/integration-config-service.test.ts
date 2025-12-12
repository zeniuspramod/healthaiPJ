import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { IntegrationConfigService } from './integration-config-service'
import { getSuperAdminApiClient } from '@/lib/api-clients/super-admin-client'
import { TenantConfigService } from './tenant-config-service'

// Mock dependencies
vi.mock('@/lib/api-clients/super-admin-client')
vi.mock('./tenant-config-service')

const mockGetSuperAdminApiClient = vi.mocked(getSuperAdminApiClient)
const mockTenantConfigService = vi.mocked(TenantConfigService)

describe('IntegrationConfigService', () => {
  const mockTenantId = 'test-tenant-123'
  const mockIntegrations = [
    {
      id: '1',
      provider: 'sendgrid',
      category: 'email',
      config: { apiKey: 'test-key' },
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: '2',
      provider: 'twilio',
      category: 'sms',
      config: { accountSid: 'test-sid' },
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: '3',
      provider: 'stripe',
      category: 'payment',
      config: { secretKey: 'test-secret' },
      isActive: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ]

  const mockApiClient = {
    getIntegrations: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
    IntegrationConfigService.clearCache()
    
    mockGetSuperAdminApiClient.mockResolvedValue(mockApiClient as any)
    mockApiClient.getIntegrations.mockResolvedValue(mockIntegrations)
    
    mockTenantConfigService.updateCachedIntegrations.mockResolvedValue()
    mockTenantConfigService.getCachedIntegrations.mockResolvedValue(null)
    mockTenantConfigService.getConfig.mockResolvedValue({
      lastIntegrationSync: new Date(),
    } as any)
  })

  afterEach(() => {
    IntegrationConfigService.clearCache()
  })

  describe('getIntegrations', () => {
    it('should fetch integrations from Super Admin API', async () => {
      const result = await IntegrationConfigService.getIntegrations(mockTenantId)

      expect(mockGetSuperAdminApiClient).toHaveBeenCalledWith(mockTenantId)
      expect(mockApiClient.getIntegrations).toHaveBeenCalledWith(mockTenantId)
      expect(mockTenantConfigService.updateCachedIntegrations).toHaveBeenCalledWith(
        mockTenantId,
        mockIntegrations
      )
      expect(result).toEqual(mockIntegrations)
    })

    it('should return cached integrations on subsequent calls', async () => {
      // First call
      await IntegrationConfigService.getIntegrations(mockTenantId)
      
      // Second call should use cache
      const result = await IntegrationConfigService.getIntegrations(mockTenantId)

      expect(mockApiClient.getIntegrations).toHaveBeenCalledTimes(1)
      expect(result).toEqual(mockIntegrations)
    })

    it('should fallback to database cache when API fails', async () => {
      const cachedIntegrations = [mockIntegrations[0]]
      
      mockApiClient.getIntegrations.mockRejectedValue(new Error('API Error'))
      mockTenantConfigService.getCachedIntegrations.mockResolvedValue(cachedIntegrations)

      const result = await IntegrationConfigService.getIntegrations(mockTenantId)

      expect(mockTenantConfigService.getCachedIntegrations).toHaveBeenCalledWith(mockTenantId)
      expect(result).toEqual(cachedIntegrations)
    })

    it('should return empty array when both API and cache fail', async () => {
      mockApiClient.getIntegrations.mockRejectedValue(new Error('API Error'))
      mockTenantConfigService.getCachedIntegrations.mockResolvedValue(null)

      const result = await IntegrationConfigService.getIntegrations(mockTenantId)

      expect(result).toEqual([])
    })
  })

  describe('getIntegration', () => {
    it('should return specific integration by provider', async () => {
      const result = await IntegrationConfigService.getIntegration(mockTenantId, 'sendgrid')

      expect(result).toEqual(mockIntegrations[0])
    })

    it('should return null for non-existent provider', async () => {
      const result = await IntegrationConfigService.getIntegration(mockTenantId, 'nonexistent')

      expect(result).toBeNull()
    })

    it('should return null for inactive integration', async () => {
      const result = await IntegrationConfigService.getIntegration(mockTenantId, 'stripe')

      expect(result).toBeNull()
    })

    it('should fallback to database cache when API fails', async () => {
      const cachedIntegrations = [mockIntegrations[0]]
      
      mockApiClient.getIntegrations.mockRejectedValue(new Error('API Error'))
      mockTenantConfigService.getCachedIntegrations.mockResolvedValue(cachedIntegrations)

      const result = await IntegrationConfigService.getIntegration(mockTenantId, 'sendgrid')

      expect(result).toEqual(mockIntegrations[0])
    })
  })

  describe('refreshIntegrations', () => {
    it('should clear cache and fetch fresh data', async () => {
      // First, populate cache
      await IntegrationConfigService.getIntegrations(mockTenantId)
      
      // Clear mock call count
      mockApiClient.getIntegrations.mockClear()
      
      // Refresh
      await IntegrationConfigService.refreshIntegrations(mockTenantId)

      expect(mockApiClient.getIntegrations).toHaveBeenCalledWith(mockTenantId)
      expect(mockTenantConfigService.updateCachedIntegrations).toHaveBeenCalledWith(
        mockTenantId,
        mockIntegrations
      )
    })

    it('should throw error when refresh fails', async () => {
      mockApiClient.getIntegrations.mockRejectedValue(new Error('API Error'))

      await expect(
        IntegrationConfigService.refreshIntegrations(mockTenantId)
      ).rejects.toThrow('API Error')
    })
  })

  describe('hasIntegration', () => {
    it('should return true for existing active integration', async () => {
      const result = await IntegrationConfigService.hasIntegration(mockTenantId, 'sendgrid')

      expect(result).toBe(true)
    })

    it('should return false for non-existent integration', async () => {
      const result = await IntegrationConfigService.hasIntegration(mockTenantId, 'nonexistent')

      expect(result).toBe(false)
    })

    it('should return false for inactive integration', async () => {
      const result = await IntegrationConfigService.hasIntegration(mockTenantId, 'stripe')

      expect(result).toBe(false)
    })

    it('should return false when API fails', async () => {
      mockApiClient.getIntegrations.mockRejectedValue(new Error('API Error'))
      mockTenantConfigService.getCachedIntegrations.mockResolvedValue(null)

      const result = await IntegrationConfigService.hasIntegration(mockTenantId, 'sendgrid')

      expect(result).toBe(false)
    })
  })

  describe('getIntegrationsByCategory', () => {
    it('should return integrations filtered by category', async () => {
      const result = await IntegrationConfigService.getIntegrationsByCategory(mockTenantId, 'email')

      expect(result).toEqual([mockIntegrations[0]])
    })

    it('should return empty array for non-existent category', async () => {
      const result = await IntegrationConfigService.getIntegrationsByCategory(mockTenantId, 'nonexistent')

      expect(result).toEqual([])
    })

    it('should exclude inactive integrations', async () => {
      const result = await IntegrationConfigService.getIntegrationsByCategory(mockTenantId, 'payment')

      expect(result).toEqual([])
    })
  })

  describe('getActiveIntegrations', () => {
    it('should return only active integrations', async () => {
      const result = await IntegrationConfigService.getActiveIntegrations(mockTenantId)

      expect(result).toEqual([mockIntegrations[0], mockIntegrations[1]])
    })

    it('should return empty array when no active integrations', async () => {
      const inactiveIntegrations = mockIntegrations.map(integration => ({
        ...integration,
        isActive: false,
      }))
      
      mockApiClient.getIntegrations.mockResolvedValue(inactiveIntegrations)

      const result = await IntegrationConfigService.getActiveIntegrations(mockTenantId)

      expect(result).toEqual([])
    })
  })

  describe('cache management', () => {
    it('should provide cache statistics', async () => {
      await IntegrationConfigService.getIntegrations(mockTenantId)

      const stats = IntegrationConfigService.getCacheStats()

      expect(stats.size).toBe(1)
      expect(stats.keys).toContain(`integrations:${mockTenantId}`)
    })

    it('should detect stale cache', async () => {
      await IntegrationConfigService.getIntegrations(mockTenantId)

      // Mock time passage to make cache stale
      const originalNow = Date.now
      Date.now = vi.fn(() => originalNow() + 6 * 60 * 1000) // 6 minutes later

      const isStale = IntegrationConfigService.isCacheStale(mockTenantId)

      expect(isStale).toBe(true)

      // Restore Date.now
      Date.now = originalNow
    })

    it('should clear cache for specific tenant', async () => {
      await IntegrationConfigService.getIntegrations(mockTenantId)
      await IntegrationConfigService.getIntegrations('other-tenant')

      IntegrationConfigService.clearCache(mockTenantId)

      const stats = IntegrationConfigService.getCacheStats()
      expect(stats.keys).not.toContain(`integrations:${mockTenantId}`)
      expect(stats.keys).toContain('integrations:other-tenant')
    })

    it('should clear all cache', async () => {
      await IntegrationConfigService.getIntegrations(mockTenantId)
      await IntegrationConfigService.getIntegrations('other-tenant')

      IntegrationConfigService.clearCache()

      const stats = IntegrationConfigService.getCacheStats()
      expect(stats.size).toBe(0)
    })
  })

  describe('ensureFreshCache', () => {
    it('should refresh cache if stale', async () => {
      // First, populate cache
      await IntegrationConfigService.getIntegrations(mockTenantId)
      
      // Mock time passage to make cache stale
      const originalNow = Date.now
      Date.now = vi.fn(() => originalNow() + 6 * 60 * 1000) // 6 minutes later

      // Clear mock call count
      mockApiClient.getIntegrations.mockClear()

      const result = await IntegrationConfigService.ensureFreshCache(mockTenantId)

      expect(mockApiClient.getIntegrations).toHaveBeenCalledWith(mockTenantId)
      expect(result).toEqual(mockIntegrations)

      // Restore Date.now
      Date.now = originalNow
    })

    it('should not refresh cache if fresh', async () => {
      await IntegrationConfigService.getIntegrations(mockTenantId)
      
      // Clear mock call count
      mockApiClient.getIntegrations.mockClear()

      const result = await IntegrationConfigService.ensureFreshCache(mockTenantId)

      expect(mockApiClient.getIntegrations).not.toHaveBeenCalled()
      expect(result).toEqual(mockIntegrations)
    })
  })
})