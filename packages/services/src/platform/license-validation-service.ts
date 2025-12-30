// Migrated from apps/tenant/lib/services/license-validation-service.ts
import { getSuperAdminApiClient, LicenseType } from '../api-clients/super-admin-api-client'
import { TenantConfigService } from './tenant-config-service'

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface LicenseValidationResult {
    hasFeature: boolean
    licenses: LicenseType[]
    isStale: boolean
    cacheAge?: number // in minutes
    lastSync?: Date
}

export interface CacheEntry {
    licenses: LicenseType[]
    timestamp: number
    lastSync: Date
}

// ============================================
// LICENSE VALIDATION SERVICE
// ============================================

export class LicenseValidationService {
    private static cache: Map<string, CacheEntry> = new Map()
    private static readonly CACHE_TTL = 5 * 60 * 1000 // 5 minutes
    private static readonly MAX_CACHE_AGE = 24 * 60 * 60 * 1000 // 24 hours
    private static refreshPromises: Map<string, Promise<LicenseType[]>> = new Map()

    /**
     * Check if a tenant has access to a specific feature
     */
    static async hasFeature(tenantId: string, featureKey: string): Promise<boolean> {
        try {
            const result = await this.getActiveLicensesWithMetadata(tenantId)

            // Check if any active license includes this feature
            return result.licenses.some(license =>
                license.isActive && (
                    license.key === featureKey ||
                    license.key.includes(featureKey) ||
                    featureKey.startsWith(license.key)
                )
            )
        } catch (error) {
            console.error(`Failed to check feature ${featureKey} for tenant ${tenantId}:`, error)

            // Graceful degradation: try cached data
            const cachedLicenses = this.getCachedLicenses(tenantId)
            if (cachedLicenses.length > 0) {
                console.warn(`Using cached licenses for feature check: ${featureKey}`)
                return cachedLicenses.some(license =>
                    license.isActive && (
                        license.key === featureKey ||
                        license.key.includes(featureKey) ||
                        featureKey.startsWith(license.key)
                    )
                )
            }

            // If no cached data, default to false for security
            return false
        }
    }

    /**
     * Check if usage is within limits for a capacity-based feature
     */
    static async checkLimit(tenantId: string, featureKey: string, currentUsage: number): Promise<boolean> {
        try {
            const result = await this.getActiveLicensesWithMetadata(tenantId)

            // Find the license for this feature
            const license = result.licenses.find(l =>
                l.isActive && (l.key === featureKey || l.key.startsWith(featureKey))
            );

            if (!license) {
                // Feature not licensed at all
                return false;
            }

            // If unlimited (no quantity specified or hasQuantity is false)
            if (!license.hasQuantity || license.quantity === undefined || license.quantity === null) {
                return true;
            }

            // Check usage against limit
            return currentUsage < license.quantity;
        } catch (error) {
            console.error(`Failed to check limit for ${featureKey} for tenant ${tenantId}:`, error);
            // Default to false (deny) on error for safety
            return false;
        }
    }

    /**
     * Get active licenses for a tenant
     */
    static async getActiveLicenses(tenantId: string): Promise<LicenseType[]> {
        const result = await this.getActiveLicensesWithMetadata(tenantId)
        return result.licenses
    }

    /**
     * Get active licenses with cache metadata
     */
    static async getActiveLicensesWithMetadata(tenantId: string): Promise<LicenseValidationResult> {
        // Check in-memory cache first
        const cached = this.getFromMemoryCache(tenantId)
        if (cached && !this.isCacheExpired(cached)) {
            const cacheAge = Math.floor((Date.now() - cached.timestamp) / 1000 / 60)
            const isStale = cacheAge > (this.CACHE_TTL / 1000 / 60)

            return {
                hasFeature: false, // This will be determined by the caller
                licenses: cached.licenses.filter(license => license.isActive),
                isStale,
                cacheAge,
                lastSync: cached.lastSync
            }
        }

        // Try to refresh licenses from API
        try {
            const licenses = await this.refreshLicenses(tenantId)
            return {
                hasFeature: false, // This will be determined by the caller
                licenses: licenses.filter(license => license.isActive),
                isStale: false,
                cacheAge: 0,
                lastSync: new Date()
            }
        } catch (error) {
            console.error(`Failed to refresh licenses for tenant ${tenantId}:`, error)

            // Graceful degradation: try database cache
            const dbCachedLicenses = await this.getCachedLicensesFromDatabase(tenantId)
            if (dbCachedLicenses.length > 0) {
                const config = await TenantConfigService.getConfig(tenantId)
                const lastSync = config?.lastLicenseSync || new Date(0)
                const cacheAge = Math.floor((Date.now() - lastSync.getTime()) / 1000 / 60)

                console.warn(`Using database cached licenses for tenant ${tenantId} (${cacheAge} minutes old)`)

                return {
                    hasFeature: false, // This will be determined by the caller
                    licenses: dbCachedLicenses.filter(license => license.isActive),
                    isStale: cacheAge > (this.CACHE_TTL / 1000 / 60),
                    cacheAge,
                    lastSync
                }
            }

            // No cached data available
            throw new Error(`No license data available for tenant ${tenantId}`)
        }
    }

    /**
     * Refresh licenses from Super Admin API
     */
    static async refreshLicenses(tenantId: string): Promise<LicenseType[]> {
        // Prevent multiple concurrent refresh requests for the same tenant
        if (this.refreshPromises.has(tenantId)) {
            return this.refreshPromises.get(tenantId)!
        }

        const refreshPromise = this.doRefreshLicenses(tenantId)
        this.refreshPromises.set(tenantId, refreshPromise)

        try {
            const licenses = await refreshPromise
            return licenses
        } finally {
            this.refreshPromises.delete(tenantId)
        }
    }

    /**
     * Internal method to refresh licenses
     */
    private static async doRefreshLicenses(tenantId: string): Promise<LicenseType[]> {
        try {
            const client = await getSuperAdminApiClient(tenantId)
            const licenses = await client.getLicenses(tenantId)

            // Update in-memory cache
            this.setMemoryCache(tenantId, licenses)

            // The SuperAdminApiClient already updates the database cache
            // via TenantConfigService.updateCachedLicenses()

            return licenses
        } catch (error) {
            console.error(`Failed to refresh licenses from API for tenant ${tenantId}:`, error)

            // Fallback: Get licenses directly from management DB
            try {
                const { managementDb } = await import('@healthai/database')

                const subscriptions = await managementDb.subscription.findMany({
                    where: {
                        tenantId,
                        status: 'active',
                        endDate: { gte: new Date() }
                    },
                    include: {
                        licenses: {
                            where: { isActive: true },
                            include: { licenseType: true }
                        }
                    }
                })

                const licenses: LicenseType[] = []
                for (const sub of subscriptions) {
                    for (const license of sub.licenses) {
                        licenses.push({
                            id: license.licenseType.id,
                            key: license.licenseType.key,
                            name: license.licenseType.name,
                            description: license.licenseType.description || '',
                            category: license.licenseType.category as 'module' | 'feature' | 'capacity',
                            isActive: license.isActive,
                            quantity: license.quantity || undefined,
                            hasQuantity: license.licenseType.hasQuantity,
                            createdAt: license.licenseType.createdAt,
                            updatedAt: license.licenseType.updatedAt,
                        })
                    }
                }

                if (licenses.length > 0) {
                    console.log(`[LICENSE VALIDATION] Using fallback: found ${licenses.length} licenses from management DB`)
                    // Cache the fallback data
                    this.setMemoryCache(tenantId, licenses)
                    await TenantConfigService.updateCachedLicenses(tenantId, licenses)
                    return licenses
                }
            } catch (fallbackError) {
                console.error(`Fallback license retrieval also failed for tenant ${tenantId}:`, fallbackError)
            }

            // Re-throw original error if no fallback data available
            throw error
        }
    }

    /**
     * Get cached licenses (in-memory first, then database)
     */
    static getCachedLicenses(tenantId: string): LicenseType[] {
        // Try in-memory cache first
        const cached = this.getFromMemoryCache(tenantId)
        if (cached) {
            return cached.licenses
        }

        // Note: Database cache is async, so we can't return it here
        // This method is for synchronous access to cached data
        return []
    }

    /**
     * Get cached licenses from database
     */
    static async getCachedLicensesFromDatabase(tenantId: string): Promise<LicenseType[]> {
        try {
            const cachedLicenses = await TenantConfigService.getCachedLicenses(tenantId)
            return cachedLicenses || []
        } catch (error) {
            console.error(`Failed to get cached licenses from database for tenant ${tenantId}:`, error)
            return []
        }
    }

    /**
     * Check if cached data is stale (older than 5 minutes)
     */
    static isCacheStale(tenantId: string): boolean {
        const cached = this.getFromMemoryCache(tenantId)
        if (!cached) {
            return true
        }

        const age = Date.now() - cached.timestamp
        return age > this.CACHE_TTL
    }

    /**
     * Check if cached data is expired (older than 24 hours)
     */
    static isCacheExpired(cached: CacheEntry): boolean {
        const age = Date.now() - cached.timestamp
        return age > this.MAX_CACHE_AGE
    }

    /**
     * Get cache age in minutes
     */
    static getCacheAge(tenantId: string): number | null {
        const cached = this.getFromMemoryCache(tenantId)
        if (!cached) {
            return null
        }

        return Math.floor((Date.now() - cached.timestamp) / 1000 / 60)
    }

    /**
     * Get last sync time
     */
    static async getLastSyncTime(tenantId: string): Promise<Date | null> {
        // Check in-memory cache first
        const cached = this.getFromMemoryCache(tenantId)
        if (cached) {
            return cached.lastSync
        }

        // Check database cache
        try {
            const config = await TenantConfigService.getConfig(tenantId)
            return config?.lastLicenseSync || null
        } catch (error) {
            console.error(`Failed to get last sync time for tenant ${tenantId}:`, error)
            return null
        }
    }

    /**
     * Clear cache for a tenant
     */
    static clearCache(tenantId: string): void {
        this.cache.delete(tenantId)
    }

    /**
     * Clear all cached data
     */
    static clearAllCache(): void {
        this.cache.clear()
    }

    /**
     * Get cache statistics
     */
    static getCacheStats(): {
        size: number
        tenants: string[]
        staleTenants: string[]
        expiredTenants: string[]
    } {
        const tenants = Array.from(this.cache.keys())
        const staleTenants = tenants.filter(tenantId => this.isCacheStale(tenantId))
        const expiredTenants = tenants.filter(tenantId => {
            const cached = this.cache.get(tenantId)
            return cached ? this.isCacheExpired(cached) : false
        })

        return {
            size: this.cache.size,
            tenants,
            staleTenants,
            expiredTenants
        }
    }

    // ============================================
    // PRIVATE HELPER METHODS
    // ============================================

    /**
     * Get data from in-memory cache
     */
    private static getFromMemoryCache(tenantId: string): CacheEntry | null {
        const cached = this.cache.get(tenantId)

        if (!cached) {
            return null
        }

        // Check if cache entry is expired
        if (this.isCacheExpired(cached)) {
            this.cache.delete(tenantId)
            return null
        }

        return cached
    }

    /**
     * Set data in in-memory cache
     */
    private static setMemoryCache(tenantId: string, licenses: LicenseType[]): void {
        const now = Date.now()

        this.cache.set(tenantId, {
            licenses,
            timestamp: now,
            lastSync: new Date(now)
        })

        // Clean up expired entries periodically
        this.cleanupExpiredCache()
    }

    /**
     * Clean up expired cache entries
     */
    private static cleanupExpiredCache(): void {
        for (const [tenantId, cached] of Array.from(this.cache.entries())) {
            if (this.isCacheExpired(cached)) {
                this.cache.delete(tenantId)
            }
        }
    }

    /**
     * Force refresh licenses for a tenant (bypasses cache)
     */
    static async forceRefreshLicenses(tenantId: string): Promise<LicenseType[]> {
        // Clear existing cache
        this.clearCache(tenantId)

        // Refresh from API
        return this.refreshLicenses(tenantId)
    }

    /**
     * Batch refresh licenses for multiple tenants
     */
    static async batchRefreshLicenses(tenantIds: string[]): Promise<Map<string, LicenseType[]>> {
        const results = new Map<string, LicenseType[]>()

        // Process in parallel with concurrency limit
        const concurrency = 5
        const chunks = []

        for (let i = 0; i < tenantIds.length; i += concurrency) {
            chunks.push(tenantIds.slice(i, i + concurrency))
        }

        for (const chunk of chunks) {
            const promises = chunk.map(async (tenantId) => {
                try {
                    const licenses = await this.refreshLicenses(tenantId)
                    results.set(tenantId, licenses)
                } catch (error) {
                    console.error(`Failed to refresh licenses for tenant ${tenantId}:`, error)
                    results.set(tenantId, [])
                }
            })

            await Promise.all(promises)
        }

        return results
    }

    /**
     * Get warning message for stale cache
     */
    static getStaleWarningMessage(tenantId: string): string | null {
        const cacheAge = this.getCacheAge(tenantId)

        if (!cacheAge || cacheAge <= (this.CACHE_TTL / 1000 / 60)) {
            return null
        }

        if (cacheAge < 60) {
            return `License data is ${cacheAge} minutes old. Some features may not reflect recent changes.`
        } else if (cacheAge < 24 * 60) {
            const hours = Math.floor(cacheAge / 60)
            return `License data is ${hours} hour${hours > 1 ? 's' : ''} old. Some features may not reflect recent changes.`
        } else {
            const days = Math.floor(cacheAge / (24 * 60))
            return `License data is ${days} day${days > 1 ? 's' : ''} old. Please check your connection to update license information.`
        }
    }

    /**
     * Check if license validation is available
     */
    static async isLicenseValidationAvailable(tenantId: string): Promise<boolean> {
        try {
            // Try to get licenses (will use cache if API is unavailable)
            await this.getActiveLicenses(tenantId)
            return true
        } catch (error) {
            console.error(`License validation unavailable for tenant ${tenantId}:`, error)
            return false
        }
    }
}

// ============================================
// CONVENIENCE FUNCTIONS
// ============================================

/**
 * Check if a feature is available for the current tenant
 * This is a convenience function that can be used in components
 */
export async function hasFeature(tenantId: string, featureKey: string): Promise<boolean> {
    return LicenseValidationService.hasFeature(tenantId, featureKey)
}

/**
 * Get active licenses for the current tenant
 * This is a convenience function that can be used in components
 */
export async function getActiveLicenses(tenantId: string): Promise<LicenseType[]> {
    return LicenseValidationService.getActiveLicenses(tenantId)
}

/**
 * Get license validation result with metadata
 * This is useful for showing cache status in UI
 */
export async function getLicenseValidationResult(tenantId: string): Promise<LicenseValidationResult> {
    return LicenseValidationService.getActiveLicensesWithMetadata(tenantId)
}

/**
 * Get stale warning message for UI display
 */
export function getStaleWarningMessage(tenantId: string): string | null {
    return LicenseValidationService.getStaleWarningMessage(tenantId)
}

/**
 * Refresh licenses and return updated data
 */
export async function refreshLicenses(tenantId: string): Promise<LicenseType[]> {
    return LicenseValidationService.refreshLicenses(tenantId)
}

/**
 * Check if usage is within limits for the current tenant
 */
export async function checkLimit(tenantId: string, featureKey: string, currentUsage: number): Promise<boolean> {
    return LicenseValidationService.checkLimit(tenantId, featureKey, currentUsage)
}
