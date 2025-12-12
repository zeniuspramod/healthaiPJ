import { getSuperAdminApiClient } from '@/lib/api-clients/super-admin-client'
import { TenantConfigService } from '@/lib/services/tenant-config-service'

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface IntegrationConfig {
  id: string
  provider: string
  category: string
  config: Record<string, any>
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface CacheEntry<T> {
  data: T
  timestamp: number
  expiresAt: number
}

export interface CacheStats {
  size: number
  keys: string[]
  staleCacheWarning?: boolean
}

// ============================================
// INTEGRATION CONFIGURATION SERVICE
// ============================================

export class IntegrationConfigService {
  private static cache: Map<string, CacheEntry<IntegrationConfig[]>> = new Map()
  private static readonly CACHE_TTL = 5 * 60 * 1000 // 5 minutes
  private static readonly MAX_CACHE_AGE = 24 * 60 * 60 * 1000 // 24 hours
  private static staleCacheWarningShown = false

  /**
   * Get integration configuration for a specific provider
   */
  static async getIntegration(
    tenantId: string,
    provider: string
  ): Promise<IntegrationConfig | null> {
    try {
      const integrations = await this.getIntegrations(tenantId)
      
      const integration = integrations.find(
        (integration) => integration.provider === provider && integration.isActive
      )

      return integration || null
    } catch (error) {
      console.error(`Failed to get integration for provider ${provider}:`, error)
      
      // Try to get from cached integrations in database as fallback
      const cachedIntegrations = await TenantConfigService.getCachedIntegrations(tenantId)
      if (cachedIntegrations && Array.isArray(cachedIntegrations)) {
        const integration = cachedIntegrations.find(
          (integration: IntegrationConfig) => 
            integration.provider === provider && integration.isActive
        )
        
        if (integration) {
          console.info(`Using cached integration for provider ${provider} from database`)
          return integration
        }
      }

      return null
    }
  }

  /**
   * Get all integrations for a tenant
   */
  static async getIntegrations(tenantId: string): Promise<IntegrationConfig[]> {
    const cacheKey = `integrations:${tenantId}`
    
    // Check in-memory cache first
    const cached = this.getFromCache(cacheKey)
    if (cached) {
      return cached
    }

    try {
      // Get fresh data from Super Admin API
      const client = await getSuperAdminApiClient(tenantId)
      const integrations = await client.getIntegrations(tenantId)
      
      // Cache the result in memory
      this.setCache(cacheKey, integrations)
      
      // Update database cache
      await TenantConfigService.updateCachedIntegrations(tenantId, integrations)
      
      return integrations
    } catch (error) {
      console.warn(`Failed to fetch integrations from Super Admin API for tenant ${tenantId}:`, error)
      
      // Graceful degradation: try to get cached data from database
      const cachedIntegrations = await TenantConfigService.getCachedIntegrations(tenantId)
      if (cachedIntegrations && Array.isArray(cachedIntegrations)) {
        console.info(`Using cached integrations for tenant ${tenantId} from database`)
        
        // Check if cache is stale and show warning
        const config = await TenantConfigService.getConfig(tenantId)
        if (config?.lastIntegrationSync) {
          const cacheAge = Date.now() - config.lastIntegrationSync.getTime()
          if (cacheAge > this.CACHE_TTL && !this.staleCacheWarningShown) {
            console.warn(
              `⚠️  Using stale integration cache for tenant ${tenantId} (${Math.floor(cacheAge / 1000 / 60)} minutes old). ` +
              `Super Admin API may be unavailable. Some integration features may not reflect recent changes.`
            )
            this.staleCacheWarningShown = true
            
            // Reset warning flag after 1 hour to allow periodic warnings
            setTimeout(() => {
              this.staleCacheWarningShown = false
            }, 60 * 60 * 1000)
          }
        }
        
        return cachedIntegrations as IntegrationConfig[]
      }

      // If no cached data available, return empty array and log error
      console.error(`No cached integrations available for tenant ${tenantId}`)
      return []
    }
  }

  /**
   * Refresh integrations from Super Admin API
   */
  static async refreshIntegrations(tenantId: string): Promise<void> {
    const cacheKey = `integrations:${tenantId}`
    
    try {
      // Clear in-memory cache first
      this.cache.delete(cacheKey)
      
      // Fetch fresh data from Super Admin API
      const client = await getSuperAdminApiClient(tenantId)
      const integrations = await client.getIntegrations(tenantId)
      
      // Cache the result in memory
      this.setCache(cacheKey, integrations)
      
      // Update database cache
      await TenantConfigService.updateCachedIntegrations(tenantId, integrations)
      
      console.info(`Successfully refreshed integrations for tenant ${tenantId}`)
    } catch (error) {
      console.error(`Failed to refresh integrations for tenant ${tenantId}:`, error)
      throw error
    }
  }

  /**
   * Get cached integrations (from in-memory cache only)
   */
  static getCachedIntegrations(tenantId: string): IntegrationConfig[] {
    const cacheKey = `integrations:${tenantId}`
    const cached = this.getFromCache(cacheKey)
    return cached || []
  }

  /**
   * Check if integration is available for a tenant
   */
  static async hasIntegration(
    tenantId: string,
    provider: string
  ): Promise<boolean> {
    try {
      const integration = await this.getIntegration(tenantId, provider)
      return integration !== null
    } catch (error) {
      console.error(`Failed to check integration availability for provider ${provider}:`, error)
      return false
    }
  }

  /**
   * Get integration configuration by category
   */
  static async getIntegrationsByCategory(
    tenantId: string,
    category: string
  ): Promise<IntegrationConfig[]> {
    try {
      const integrations = await this.getIntegrations(tenantId)
      return integrations.filter(
        (integration) => integration.category === category && integration.isActive
      )
    } catch (error) {
      console.error(`Failed to get integrations for category ${category}:`, error)
      return []
    }
  }

  /**
   * Get all active integrations
   */
  static async getActiveIntegrations(tenantId: string): Promise<IntegrationConfig[]> {
    try {
      const integrations = await this.getIntegrations(tenantId)
      return integrations.filter((integration) => integration.isActive)
    } catch (error) {
      console.error(`Failed to get active integrations:`, error)
      return []
    }
  }

  // ============================================
  // CACHE MANAGEMENT METHODS
  // ============================================

  /**
   * Get data from in-memory cache
   */
  private static getFromCache(key: string): IntegrationConfig[] | null {
    const entry = this.cache.get(key)
    
    if (!entry) {
      return null
    }

    const now = Date.now()
    
    // Check if cache entry is expired (older than 24 hours)
    if (now > entry.expiresAt) {
      this.cache.delete(key)
      return null
    }

    // Check if cache entry is stale (older than 5 minutes but less than 24 hours)
    const age = now - entry.timestamp
    if (age > this.CACHE_TTL && age <= this.MAX_CACHE_AGE) {
      if (!this.staleCacheWarningShown) {
        console.warn(
          `⚠️  Using stale integration cache (age: ${Math.floor(age / 1000 / 60)} minutes). ` +
          `Consider refreshing integrations if recent changes are expected.`
        )
        this.staleCacheWarningShown = true
        
        // Reset warning flag after 1 hour
        setTimeout(() => {
          this.staleCacheWarningShown = false
        }, 60 * 60 * 1000)
      }
    }

    return entry.data
  }

  /**
   * Set data in in-memory cache
   */
  private static setCache(key: string, data: IntegrationConfig[]): void {
    const now = Date.now()
    
    this.cache.set(key, {
      data,
      timestamp: now,
      expiresAt: now + this.MAX_CACHE_AGE,
    })

    // Clean up expired entries periodically
    this.cleanupCache()
  }

  /**
   * Clean up expired cache entries
   */
  private static cleanupCache(): void {
    const now = Date.now()
    
    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiresAt) {
        this.cache.delete(key)
      }
    }
  }

  /**
   * Clear all cached data
   */
  static clearCache(tenantId?: string): void {
    if (tenantId) {
      const cacheKey = `integrations:${tenantId}`
      this.cache.delete(cacheKey)
    } else {
      this.cache.clear()
    }
    
    // Reset stale cache warning flag
    this.staleCacheWarningShown = false
  }

  /**
   * Get cache statistics
   */
  static getCacheStats(): CacheStats {
    const stats: CacheStats = {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
    }

    // Check if any cache entries are stale
    const now = Date.now()
    for (const [key, entry] of this.cache.entries()) {
      const age = now - entry.timestamp
      if (age > this.CACHE_TTL && age <= this.MAX_CACHE_AGE) {
        stats.staleCacheWarning = true
        break
      }
    }

    return stats
  }

  /**
   * Check if cached data is stale for a tenant
   */
  static isCacheStale(tenantId: string): boolean {
    const cacheKey = `integrations:${tenantId}`
    const entry = this.cache.get(cacheKey)
    
    if (!entry) {
      return true
    }

    const age = Date.now() - entry.timestamp
    return age > this.CACHE_TTL
  }

  /**
   * Get cache age for a tenant (in milliseconds)
   */
  static getCacheAge(tenantId: string): number | null {
    const cacheKey = `integrations:${tenantId}`
    const entry = this.cache.get(cacheKey)
    
    if (!entry) {
      return null
    }

    return Date.now() - entry.timestamp
  }

  /**
   * Force refresh if cache is stale
   */
  static async ensureFreshCache(tenantId: string): Promise<IntegrationConfig[]> {
    if (this.isCacheStale(tenantId)) {
      await this.refreshIntegrations(tenantId)
    }
    
    return this.getCachedIntegrations(tenantId)
  }
}

// ============================================
// CONVENIENCE FUNCTIONS
// ============================================

/**
 * Get integration configuration for a specific provider (convenience function)
 */
export async function getIntegration(
  tenantId: string,
  provider: string
): Promise<IntegrationConfig | null> {
  return IntegrationConfigService.getIntegration(tenantId, provider)
}

/**
 * Get all integrations for a tenant (convenience function)
 */
export async function getIntegrations(tenantId: string): Promise<IntegrationConfig[]> {
  return IntegrationConfigService.getIntegrations(tenantId)
}

/**
 * Refresh integrations from Super Admin API (convenience function)
 */
export async function refreshIntegrations(tenantId: string): Promise<void> {
  return IntegrationConfigService.refreshIntegrations(tenantId)
}

/**
 * Check if integration is available (convenience function)
 */
export async function hasIntegration(
  tenantId: string,
  provider: string
): Promise<boolean> {
  return IntegrationConfigService.hasIntegration(tenantId, provider)
}

/**
 * Get integrations by category (convenience function)
 */
export async function getIntegrationsByCategory(
  tenantId: string,
  category: string
): Promise<IntegrationConfig[]> {
  return IntegrationConfigService.getIntegrationsByCategory(tenantId, category)
}

/**
 * Get all active integrations (convenience function)
 */
export async function getActiveIntegrations(tenantId: string): Promise<IntegrationConfig[]> {
  return IntegrationConfigService.getActiveIntegrations(tenantId)
}