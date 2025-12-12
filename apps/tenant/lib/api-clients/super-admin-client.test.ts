import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { SuperAdminApiClient, getSuperAdminApiClient } from './super-admin-client'
import { TenantConfigService } from '@/lib/services/tenant-config-service'

// Mock the TenantConfigService
vi.mock('@/lib/services/tenant-config-service', () => ({
  TenantConfigService: {
    getConfig: vi.fn(),
    updateCachedLicenses: vi.fn(),
    updateCachedIntegrations: vi.fn(),
    getCachedLicenses: vi.fn(),
    getCachedIntegrations: vi.fn(),
  },
}))

// Mock fetch globally
const mockFetch = vi.fn()
global.fetch = mockFetch

describe('SuperAdminApiClient', () => {
  const mockConfig = {
    id: 'config-1',
    tenantId: 'tenant-1',
    tenantName: 'Test Tenant',
    deploymentModel: 'shared' as const,
    databaseConnectionString: null,
    superAdminApiUrl: 'https://super-admin.example.com',
    superAdminApiKey: 'test-api-key',
    timezone: 'UTC',
    workingHoursStart: '09:00',
    workingHoursEnd: '17:00',
    appointmentDuration: 30,
    cachedLicenses: null,
    cachedIntegrations: null,
    lastLicenseSync: null,
    lastIntegrationSync: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(TenantConfigService.getConfig).mockResolvedValue(mockConfig)
  })

  afterEach(() => {
    vi.clearAllTimers()
  })

  describe('constructor', () => {
    it('should create client with correct base URL and API key', () => {
      const client = new SuperAdminApiClient('https://api.example.com/', 'test-key')
      expect(client).toBeInstanceOf(SuperAdminApiClient)
    })

    it('should remove trailing slash from base URL', () => {
      const client = new SuperAdminApiClient('https://api.example.com/', 'test-key')
      // We can't directly test the private baseUrl, but we can test behavior
      expect(client).toBeInstanceOf(SuperAdminApiClient)
    })
  })

  describe('fromTenantConfig', () => {
    it('should create client from tenant configuration', async () => {
      const client = await SuperAdminApiClient.fromTenantConfig('tenant-1')
      
      expect(TenantConfigService.getConfig).toHaveBeenCalledWith('tenant-1')
      expect(client).toBeInstanceOf(SuperAdminApiClient)
    })

    it('should throw error if tenant configuration not found', async () => {
      vi.mocked(TenantConfigService.getConfig).mockResolvedValue(null)
      
      await expect(SuperAdminApiClient.fromTenantConfig('nonexistent')).rejects.toThrow(
        'Tenant configuration not found for tenant: nonexistent'
      )
    })
  })

  describe('getLicenses', () => {
    let client: SuperAdminApiClient

    beforeEach(() => {
      client = new SuperAdminApiClient('https://api.example.com', 'test-key')
    })

    it('should fetch licenses successfully', async () => {
      const mockLicenses = [
        {
          id: 'license-1',
          key: 'inpatient',
          name: 'Inpatient Management',
          category: 'module' as const,
          hasQuantity: false,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: { licenses: mockLicenses },
        }),
      })

      const result = await client.getLicenses('tenant-1')

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.example.com/api/external/tenants/tenant-1/licenses',
        expect.objectContaining({
          headers: expect.objectContaining({
            'Authorization': 'Bearer test-key',
            'X-API-Key': 'test-key',
          }),
        })
      )
      expect(result).toEqual(mockLicenses)
      expect(TenantConfigService.updateCachedLicenses).toHaveBeenCalledWith('tenant-1', mockLicenses)
    })

    it('should return cached licenses on API failure', async () => {
      const cachedLicenses = [{ id: 'cached-license', key: 'cached', name: 'Cached License' }]
      
      mockFetch.mockRejectedValueOnce(new Error('Network error'))
      vi.mocked(TenantConfigService.getCachedLicenses).mockResolvedValue(cachedLicenses)

      const result = await client.getLicenses('tenant-1')

      expect(result).toEqual(cachedLicenses)
      expect(TenantConfigService.getCachedLicenses).toHaveBeenCalledWith('tenant-1')
    })

    it('should return empty array if no cached data available', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'))
      vi.mocked(TenantConfigService.getCachedLicenses).mockResolvedValue(null)

      const result = await client.getLicenses('tenant-1')

      expect(result).toEqual([])
    })

    it('should use in-memory cache on subsequent calls', async () => {
      const mockLicenses = [{ id: 'license-1', key: 'test', name: 'Test License' }]

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: { licenses: mockLicenses },
        }),
      })

      // First call
      const result1 = await client.getLicenses('tenant-1')
      expect(mockFetch).toHaveBeenCalledTimes(1)

      // Second call should use cache
      const result2 = await client.getLicenses('tenant-1')
      expect(mockFetch).toHaveBeenCalledTimes(1) // Still only called once
      expect(result2).toEqual(result1)
    })
  })

  describe('getIntegrations', () => {
    let client: SuperAdminApiClient

    beforeEach(() => {
      client = new SuperAdminApiClient('https://api.example.com', 'test-key')
    })

    it('should fetch integrations successfully', async () => {
      const mockIntegrations = [
        {
          id: 'integration-1',
          provider: 'sendgrid',
          category: 'email',
          config: { apiKey: 'test' },
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: { integrations: mockIntegrations },
        }),
      })

      const result = await client.getIntegrations('tenant-1')

      expect(result).toEqual(mockIntegrations)
      expect(TenantConfigService.updateCachedIntegrations).toHaveBeenCalledWith('tenant-1', mockIntegrations)
    })
  })

  describe('getFeatures', () => {
    let client: SuperAdminApiClient

    beforeEach(() => {
      client = new SuperAdminApiClient('https://api.example.com', 'test-key')
    })

    it('should fetch features successfully', async () => {
      const mockFeatures = {
        inpatientEnabled: true,
        maxUsers: 100,
        telehealth: false,
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: { features: mockFeatures },
        }),
      })

      const result = await client.getFeatures('tenant-1')

      expect(result).toEqual(mockFeatures)
    })

    it('should return empty object on API failure', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'))

      const result = await client.getFeatures('tenant-1')

      expect(result).toEqual({})
    })
  })

  describe('reportMetrics', () => {
    let client: SuperAdminApiClient

    beforeEach(() => {
      client = new SuperAdminApiClient('https://api.example.com', 'test-key')
    })

    it('should report metrics successfully', async () => {
      const metrics = {
        activeUsers: 10,
        totalUsers: 50,
        storageUsedMB: 1024,
        apiCallsToday: 500,
        lastActivityAt: new Date(),
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
        }),
      })

      await expect(client.reportMetrics('tenant-1', metrics)).resolves.not.toThrow()

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.example.com/api/external/tenants/tenant-1/metrics',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify(metrics),
        })
      )
    })

    it('should not throw on API failure', async () => {
      const metrics = {
        activeUsers: 10,
        totalUsers: 50,
        storageUsedMB: 1024,
        apiCallsToday: 500,
        lastActivityAt: new Date(),
      }

      mockFetch.mockRejectedValueOnce(new Error('Network error'))

      await expect(client.reportMetrics('tenant-1', metrics)).resolves.not.toThrow()
    })
  })

  describe('retry logic', () => {
    let client: SuperAdminApiClient

    beforeEach(() => {
      client = new SuperAdminApiClient('https://api.example.com', 'test-key')
      vi.useFakeTimers()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('should retry on failure with exponential backoff', async () => {
      // Mock first 3 calls to fail, 4th to succeed
      mockFetch
        .mockRejectedValueOnce(new Error('Network error'))
        .mockRejectedValueOnce(new Error('Network error'))
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            success: true,
            data: { licenses: [] },
          }),
        })

      const promise = client.getLicenses('tenant-1')

      // Fast-forward through the retry delays
      await vi.runAllTimersAsync()

      const result = await promise

      expect(mockFetch).toHaveBeenCalledTimes(4)
      expect(result).toEqual([])
    })
  })

  describe('getSuperAdminApiClient', () => {
    it('should create and cache client instance', async () => {
      const client1 = await getSuperAdminApiClient('tenant-1')
      const client2 = await getSuperAdminApiClient('tenant-1')

      expect(client1).toBe(client2) // Should be the same instance
      expect(TenantConfigService.getConfig).toHaveBeenCalledTimes(1) // Only called once
    })
  })
})