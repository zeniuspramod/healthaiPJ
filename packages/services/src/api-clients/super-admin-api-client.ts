// Migrated from apps/tenant/lib/api-clients/super-admin-client.ts
import { TenantConfigService } from '../platform/tenant-config-service'

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface LicenseType {
    id: string
    key: string
    name: string
    description?: string
    category: 'module' | 'feature' | 'capacity'
    hasQuantity: boolean
    quantity?: number
    isActive: boolean
    createdAt: Date
    updatedAt: Date
}


export interface TenantIntegration {
    id: string
    provider: string
    category: string
    config: Record<string, any>
    isActive: boolean
    createdAt: Date
    updatedAt: Date
}

export interface FeatureFlags {
    [key: string]: boolean | number | string
}

export interface UsageMetrics {
    activeUsers: number
    totalUsers: number
    storageUsedMB: number
    apiCallsToday: number
    lastActivityAt: Date
}

export interface ApiResponse<T> {
    success: boolean
    data?: T
    error?: {
        message: string
        code?: string
        details?: any
    }
}

export interface CacheEntry<T> {
    data: T
    timestamp: number
    expiresAt: number
}

// ============================================
// SUPER ADMIN API CLIENT
// ============================================

export class SuperAdminApiClient {
    private baseUrl: string
    private apiKey: string
    private timeout: number = 5000 // 5 seconds
    private cache: Map<string, CacheEntry<any>> = new Map()
    private readonly CACHE_TTL = 5 * 60 * 1000 // 5 minutes
    private readonly MAX_CACHE_AGE = 24 * 60 * 60 * 1000 // 24 hours

    constructor(baseUrl: string, apiKey: string) {
        this.baseUrl = baseUrl.replace(/\/$/, '') // Remove trailing slash
        this.apiKey = apiKey
    }

    /**
     * Create SuperAdminApiClient from tenant configuration
     * Returns null if tenant configuration is not found
     */
    static async fromTenantConfig(tenantId: string): Promise<SuperAdminApiClient | null> {
        const config = await TenantConfigService.getConfig(tenantId)

        if (!config) {
            console.warn(`[SuperAdminApiClient] Tenant configuration not found for tenant: ${tenantId}`)
            return null
        }

        return new SuperAdminApiClient(config.superAdminApiUrl, config.superAdminApiKey)
    }

    /**
     * Get licenses for a tenant
     */
    async getLicenses(tenantId: string): Promise<LicenseType[]> {
        const cacheKey = `licenses:${tenantId}`

        // Check cache first
        const cached = this.getFromCache<LicenseType[]>(cacheKey)
        if (cached) {
            return cached
        }

        try {
            const response = await this.makeRequest<{ licenses: LicenseType[] }>(
                `/api/external/tenants/${tenantId}/licenses`
            )

            const licenses = response.licenses || []

            // Cache the result
            this.setCache(cacheKey, licenses)

            // Update tenant config cache
            await TenantConfigService.updateCachedLicenses(tenantId, licenses)

            return licenses
        } catch (error) {
            // Graceful degradation: try to get cached data from database
            console.warn(`Failed to fetch licenses from Super Admin API for tenant ${tenantId}:`, error)

            const cachedLicenses = await TenantConfigService.getCachedLicenses(tenantId)
            if (cachedLicenses) {
                console.info(`Using cached licenses for tenant ${tenantId}`)
                return cachedLicenses
            }

            // If no cached data available, return empty array and log error
            console.error(`No cached licenses available for tenant ${tenantId}`)
            return []
        }
    }

    /**
     * Get integrations for a tenant
     * @deprecated This method is deprecated. Integration assignments are now fetched directly from the database.
     * Use IntegrationConfigurationService.getAvailableIntegrations() instead.
     * This method is kept for backward compatibility but will be removed in a future version.
     */
    async getIntegrations(tenantId: string): Promise<TenantIntegration[]> {
        console.warn('[DEPRECATED] SuperAdminApiClient.getIntegrations() is deprecated. Use IntegrationConfigurationService.getAvailableIntegrations() instead.')
        const cacheKey = `integrations:${tenantId}`

        // Check cache first
        const cached = this.getFromCache<TenantIntegration[]>(cacheKey)
        if (cached) {
            return cached
        }

        try {
            const response = await this.makeRequest<{ integrations: TenantIntegration[] }>(
                `/api/external/tenants/${tenantId}/integrations`
            )

            const integrations = response.integrations || []

            // Cache the result
            this.setCache(cacheKey, integrations)

            // Update tenant config cache
            await TenantConfigService.updateCachedIntegrations(tenantId, integrations)

            return integrations
        } catch (error) {
            // Graceful degradation: try to get cached data from database
            console.warn(`Failed to fetch integrations from Super Admin API for tenant ${tenantId}:`, error)

            const cachedIntegrations = await TenantConfigService.getCachedIntegrations(tenantId)
            if (cachedIntegrations) {
                console.info(`Using cached integrations for tenant ${tenantId}`)
                return cachedIntegrations
            }

            // If no cached data available, return empty array and log error
            console.error(`No cached integrations available for tenant ${tenantId}`)
            return []
        }
    }

    /**
     * Get feature flags for a tenant
     */
    async getFeatures(tenantId: string): Promise<FeatureFlags> {
        const cacheKey = `features:${tenantId}`

        // Check cache first
        const cached = this.getFromCache<FeatureFlags>(cacheKey)
        if (cached) {
            return cached
        }

        try {
            const response = await this.makeRequest<{ features: FeatureFlags }>(
                `/api/external/tenants/${tenantId}/features`
            )

            const features = response.features || {}

            // Cache the result
            this.setCache(cacheKey, features)

            return features
        } catch (error) {
            // Graceful degradation: return empty features object
            console.warn(`Failed to fetch features from Super Admin API for tenant ${tenantId}:`, error)
            return {}
        }
    }

    /**
     * Report usage metrics to Super Admin Portal
     */
    async reportMetrics(tenantId: string, metrics: UsageMetrics): Promise<void> {
        try {
            await this.makeRequest(
                `/api/external/tenants/${tenantId}/metrics`,
                {
                    method: 'POST',
                    body: JSON.stringify(metrics),
                }
            )
        } catch (error) {
            // Log error but don't throw - metrics reporting should not break the application
            console.error(`Failed to report metrics to Super Admin API for tenant ${tenantId}:`, error)
        }
    }

    // ============================================
    // PRIVATE HELPER METHODS
    // ============================================

    /**
     * Make HTTP request with retry logic and timeout
     */
    private async makeRequest<T>(
        endpoint: string,
        options: RequestInit = {}
    ): Promise<T> {
        const url = `${this.baseUrl}${endpoint}`

        const requestOptions: RequestInit = {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.apiKey}`,
                'X-API-Key': this.apiKey,
                ...options.headers,
            },
            signal: AbortSignal.timeout(this.timeout),
        }

        // Retry logic with exponential backoff: 1s, 2s, 4s, 8s, 16s
        const maxRetries = 5
        const baseDelay = 1000 // 1 second

        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                const response = await fetch(url, requestOptions)

                if (!response.ok) {
                    const errorText = await response.text()
                    let errorMessage = `HTTP ${response.status}: ${response.statusText}`

                    try {
                        const errorJson = JSON.parse(errorText)
                        errorMessage = errorJson.error?.message || errorMessage
                    } catch {
                        // If not JSON, use the text as is
                        if (errorText) {
                            errorMessage = errorText
                        }
                    }

                    throw new Error(errorMessage)
                }

                const data: ApiResponse<T> = await response.json()

                if (!data.success) {
                    throw new Error(data.error?.message || 'API request failed')
                }

                return data.data as T
            } catch (error) {
                const isLastAttempt = attempt === maxRetries

                if (isLastAttempt) {
                    throw error
                }

                // Calculate delay with exponential backoff
                const delay = baseDelay * Math.pow(2, attempt)

                console.warn(
                    `API request failed (attempt ${attempt + 1}/${maxRetries + 1}), retrying in ${delay}ms:`,
                    error
                )

                // Wait before retrying
                await new Promise(resolve => setTimeout(resolve, delay))
            }
        }

        // This should never be reached, but TypeScript requires it
        throw new Error('Maximum retry attempts exceeded')
    }

    /**
     * Get data from in-memory cache
     */
    private getFromCache<T>(key: string): T | null {
        const entry = this.cache.get(key)

        if (!entry) {
            return null
        }

        const now = Date.now()

        // Check if cache entry is expired
        if (now > entry.expiresAt) {
            this.cache.delete(key)
            return null
        }

        // Check if cache entry is stale (older than 5 minutes but less than 24 hours)
        const age = now - entry.timestamp
        if (age > this.CACHE_TTL && age <= this.MAX_CACHE_AGE) {
            console.warn(`Using stale cached data for key: ${key} (age: ${Math.floor(age / 1000 / 60)} minutes)`)
        }

        return entry.data
    }

    /**
     * Set data in in-memory cache
     */
    private setCache<T>(key: string, data: T): void {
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
    private cleanupCache(): void {
        const now = Date.now()

        for (const [key, entry] of Array.from(this.cache.entries())) {
            if (now > entry.expiresAt) {
                this.cache.delete(key)
            }
        }
    }

    /**
     * Clear all cached data
     */
    public clearCache(): void {
        this.cache.clear()
    }

    /**
     * Get cache statistics
     */
    public getCacheStats(): { size: number; keys: string[] } {
        return {
            size: this.cache.size,
            keys: Array.from(this.cache.keys()),
        }
    }

    /**
     * Check if cached data is stale
     */
    public isCacheStale(key: string): boolean {
        const entry = this.cache.get(key)

        if (!entry) {
            return true
        }

        const age = Date.now() - entry.timestamp
        return age > this.CACHE_TTL
    }
}

// ============================================
// SINGLETON INSTANCE FACTORY
// ============================================

/**
 * Create or get cached SuperAdminApiClient instance for a tenant
 */
const clientCache = new Map<string, SuperAdminApiClient>()

export async function getSuperAdminApiClient(tenantId: string): Promise<SuperAdminApiClient> {
    // Check if we already have a client for this tenant
    if (clientCache.has(tenantId)) {
        return clientCache.get(tenantId)!
    }

    // Create new client and cache it
    const client = await SuperAdminApiClient.fromTenantConfig(tenantId)

    if (!client) {
        throw new Error(`Cannot create SuperAdminApiClient: Tenant configuration not found for tenant ${tenantId}`)
    }

    clientCache.set(tenantId, client)

    return client
}

/**
 * Clear cached client for a tenant (useful when config changes)
 */
export function clearSuperAdminApiClient(tenantId: string): void {
    const client = clientCache.get(tenantId)
    if (client) {
        client.clearCache()
        clientCache.delete(tenantId)
    }
}

/**
 * Clear all cached clients
 */
export function clearAllSuperAdminApiClients(): void {
    for (const client of Array.from(clientCache.values())) {
        client.clearCache()
    }
    clientCache.clear()
}
