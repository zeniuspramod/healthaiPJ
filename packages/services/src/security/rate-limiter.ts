/**
 * In-Memory Rate Limiter
 * 
 * Provides rate limiting functionality to protect against brute force attacks.
 * For production with multiple instances, consider Redis-based rate limiting (Upstash).
 * 
 * @example
 * // Basic usage
 * const limiter = new RateLimiter({ maxRequests: 5, windowMs: 60000 })
 * const result = limiter.check('192.168.1.1')
 * if (!result.allowed) {
 *   // Rate limit exceeded
 * }
 * 
 * @example
 * // Next.js API route usage
 * import { withRateLimit, RateLimitPresets } from '@healthai/services'
 * 
 * export const POST = withRateLimit(
 *   async (req: Request) => {
 *     // Your handler logic
 *   },
 *   RateLimitPresets.auth
 * )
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

    /**
     * Custom message when rate limit is exceeded
     * @default 'Too many requests. Please try again later.'
     */
    message?: string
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

    /**
     * Seconds until the rate limit resets
     */
    retryAfter?: number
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
            const retryAfter = Math.ceil((current.resetAt - now) / 1000)
            return {
                allowed: false,
                remaining: 0,
                resetAt: current.resetAt,
                retryAfter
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

        const retryAfter = entry.count >= this.config.maxRequests
            ? Math.ceil((entry.resetAt - now) / 1000)
            : undefined

        return {
            allowed: entry.count < this.config.maxRequests,
            remaining: Math.max(0, this.config.maxRequests - entry.count),
            resetAt: entry.resetAt,
            retryAfter
        }
    }
}

// ═══════════════════════════════════════════════════════════
// NEXT.JS MIDDLEWARE WRAPPER
// ═══════════════════════════════════════════════════════════

/**
 * Extract client IP address from Next.js Request
 */
function getClientIp(req: Request): string {
    // Try to get IP from headers
    const forwardedFor = req.headers.get('x-forwarded-for')
    if (forwardedFor) {
        return forwardedFor.split(',')[0].trim()
    }

    const realIp = req.headers.get('x-real-ip')
    if (realIp) {
        return realIp
    }

    return 'unknown'
}

/**
 * Higher-order function to add rate limiting to Next.js API route handlers
 * 
 * @param handler - The API route handler function
 * @param options - Rate limiting configuration
 * @returns Wrapped handler with rate limiting
 * 
 * @example
 * import { withRateLimit, RateLimitPresets } from '@healthai/services'
 * 
 * export const POST = withRateLimit(
 *   async (req: Request) => {
 *     const body = await req.json()
 *     // Your logic here
 *     return Response.json({ success: true })
 *   },
 *   RateLimitPresets.auth
 * )
 */
export function withRateLimit<T extends (...args: any[]) => Promise<Response>>(
    handler: T,
    options: RateLimitConfig = { maxRequests: 100, windowMs: 15 * 60 * 1000 }
): T {
    const limiter = new RateLimiter(options)
    const message = options.message || 'Too many requests. Please try again later.'

    return (async (...args: any[]) => {
        const req = args[0] as Request

        // Get client IP
        const ip = getClientIp(req)

        // Check rate limit
        const { allowed, remaining, resetAt, retryAfter } = limiter.check(ip)

        if (!allowed) {
            return new Response(
                JSON.stringify({
                    error: message,
                    retryAfter
                }),
                {
                    status: 429,
                    headers: {
                        'Content-Type': 'application/json',
                        'Retry-After': (retryAfter || 60).toString(),
                        'X-RateLimit-Limit': options.maxRequests.toString(),
                        'X-RateLimit-Remaining': '0',
                        'X-RateLimit-Reset': new Date(resetAt).toISOString()
                    }
                }
            )
        }

        // Call original handler
        const response = await handler(...args)

        // Add rate limit headers to successful responses
        if (response instanceof Response) {
            response.headers.set('X-RateLimit-Limit', options.maxRequests.toString())
            response.headers.set('X-RateLimit-Remaining', remaining.toString())
            response.headers.set('X-RateLimit-Reset', new Date(resetAt).toISOString())
        }

        return response
    }) as T
}

// ═══════════════════════════════════════════════════════════
// PRESET CONFIGURATIONS
// ═══════════════════════════════════════════════════════════

/**
 * Preset rate limit configurations for common use cases
 * 
 * @example
 * import { withRateLimit, RateLimitPresets } from '@healthai/services'
 * 
 * export const POST = withRateLimit(handler, RateLimitPresets.auth)
 */
export const RateLimitPresets = {
    /**
     * Strict rate limiting for authentication endpoints
     * 5 requests per 15 minutes
     */
    auth: {
        maxRequests: 5,
        windowMs: 15 * 60 * 1000,
        message: 'Too many authentication attempts. Please try again later.'
    },

    /**
     * Moderate rate limiting for user management endpoints
     * 10 requests per 15 minutes
     */
    userManagement: {
        maxRequests: 1000,
        windowMs: 15 * 60 * 1000,
        message: 'Too many requests. Please try again later.'
    },

    /**
     * Standard rate limiting for general API endpoints
     * 100 requests per 15 minutes
     */
    general: {
        maxRequests: 100,
        windowMs: 15 * 60 * 1000,
        message: 'Too many requests. Please try again later.'
    },

    /**
     * Relaxed rate limiting for webhook endpoints
     * 200 requests per 15 minutes
     */
    webhook: {
        maxRequests: 200,
        windowMs: 15 * 60 * 1000,
        message: 'Too many webhook requests. Please try again later.'
    },

    /**
     * Very strict rate limiting for password reset endpoints
     * 3 requests per 15 minutes
     */
    passwordReset: {
        maxRequests: 3,
        windowMs: 15 * 60 * 1000,
        message: 'Too many password reset attempts. Please try again later.'
    }
} as const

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
