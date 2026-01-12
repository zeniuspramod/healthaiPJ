/**
 * In-Memory Rate Limiter
 * 
 * Provides rate limiting functionality to protect against brute force attacks.
 * For production with multiple instances, consider Redis-based rate limiting (Upstash).
 * 
 * @example
 * const limiter = new RateLimiter({ maxRequests: 5, windowMs: 60000 })
 * const result = limiter.check('192.168.1.1')
 * if (!result.allowed) {
 *   // Rate limit exceeded
 * }
 */

interface RateLimitEntry {
    count: number
    resetAt: number
}

const store = new Map<string, RateLimitEntry>()

export interface RateLimitConfig {
    /**
     * Maximum number of requests allowed in the time window
     */
    maxRequests: number

    /**
     * Time window in milliseconds
     */
    windowMs: number
}

export interface RateLimitResult {
    /**
     * Whether the request is allowed
     */
    allowed: boolean

    /**
     * Number of requests remaining in the current window
     */
    remaining: number

    /**
     * Timestamp when the rate limit will reset (Unix timestamp in ms)
     */
    resetAt: number
}

export class RateLimiter {
    private config: RateLimitConfig

    constructor(config: RateLimitConfig) {
        this.config = config
    }

    /**
     * Check if a request from the given identifier is allowed
     * 
     * @param identifier - Unique identifier (e.g., IP address, user ID)
     * @returns Rate limit result
     */
    check(identifier: string): RateLimitResult {
        const now = Date.now()
        const entry = store.get(identifier)

        // Clean up expired entry
        if (entry && entry.resetAt < now) {
            store.delete(identifier)
        }

        const current = store.get(identifier)

        if (!current) {
            // First request in window
            const resetAt = now + this.config.windowMs
            store.set(identifier, {
                count: 1,
                resetAt,
            })
            return {
                allowed: true,
                remaining: this.config.maxRequests - 1,
                resetAt,
            }
        }

        if (current.count >= this.config.maxRequests) {
            // Rate limit exceeded
            return {
                allowed: false,
                remaining: 0,
                resetAt: current.resetAt,
            }
        }

        // Increment count
        current.count++
        store.set(identifier, current)

        return {
            allowed: true,
            remaining: this.config.maxRequests - current.count,
            resetAt: current.resetAt,
        }
    }

    /**
     * Reset rate limit for a specific identifier
     * Useful for clearing rate limits after successful authentication
     * 
     * @param identifier - Unique identifier to reset
     */
    reset(identifier: string): void {
        store.delete(identifier)
    }

    /**
     * Get current rate limit status without incrementing
     * 
     * @param identifier - Unique identifier to check
     * @returns Current rate limit status
     */
    status(identifier: string): RateLimitResult {
        const now = Date.now()
        const entry = store.get(identifier)

        if (!entry || entry.resetAt < now) {
            return {
                allowed: true,
                remaining: this.config.maxRequests,
                resetAt: now + this.config.windowMs,
            }
        }

        return {
            allowed: entry.count < this.config.maxRequests,
            remaining: Math.max(0, this.config.maxRequests - entry.count),
            resetAt: entry.resetAt,
        }
    }
}

// Cleanup old entries every 5 minutes
setInterval(() => {
    const now = Date.now()
    // Use Array.from() to support downlevel iteration
    for (const [key, entry] of Array.from(store.entries())) {
        if (entry.resetAt < now) {
            store.delete(key)
        }
    }
}, 5 * 60 * 1000)
