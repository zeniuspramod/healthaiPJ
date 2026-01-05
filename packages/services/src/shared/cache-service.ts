/**
 * Simple in-memory cache service for analytics data
 * Reduces database load by caching expensive queries
 */
export class CacheService {
    private cache: Map<string, { data: any; expiresAt: number }> = new Map()

    /**
     * Get value from cache or execute fetcher function
     */
    async getOrSet<T>(
        key: string,
        fetcher: () => Promise<T>,
        ttlSeconds: number = 300 // 5 minutes default
    ): Promise<T> {
        const cached = this.cache.get(key)

        if (cached && cached.expiresAt > Date.now()) {
            return cached.data as T
        }

        const data = await fetcher()
        this.set(key, data, ttlSeconds)
        return data
    }

    /**
     * Set value in cache
     */
    set(key: string, data: any, ttlSeconds: number = 300): void {
        this.cache.set(key, {
            data,
            expiresAt: Date.now() + ttlSeconds * 1000,
        })
    }

    /**
     * Get value from cache
     */
    get<T>(key: string): T | null {
        const cached = this.cache.get(key)

        if (cached && cached.expiresAt > Date.now()) {
            return cached.data as T
        }

        return null
    }

    /**
     * Invalidate cache entry
     */
    invalidate(key: string): void {
        this.cache.delete(key)
    }

    /**
     * Invalidate all cache entries matching pattern
     */
    invalidatePattern(pattern: string): void {
        const regex = new RegExp(pattern)
        for (const key of Array.from(this.cache.keys())) {
            if (regex.test(key)) {
                this.cache.delete(key)
            }
        }
    }

    /**
     * Clear all cache
     */
    clear(): void {
        this.cache.clear()
    }

    /**
     * Get cache statistics
     */
    getStats(): { size: number; keys: string[] } {
        return {
            size: this.cache.size,
            keys: Array.from(this.cache.keys()),
        }
    }
}

// Singleton instance
export const cacheService = new CacheService()
