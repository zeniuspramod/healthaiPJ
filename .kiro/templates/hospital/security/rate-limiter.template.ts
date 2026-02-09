/**
 * Hospital Portal - Rate Limiter Template
 *
 * PURPOSE: Protect APIs from abuse and brute force attacks
 * Implements sliding window rate limiting with Redis
 *
 * PRINCIPLES:
 * - Per-User Limits: Track by user ID or IP
 * - Per-Endpoint Limits: Different limits for different endpoints
 * - Graceful Degradation: Return proper 429 responses
 * - Audit: Log rate limit violations
 *
 * FILE NAMING: rate-limiter.ts
 * LOCATION: packages/services/src/hospital/infrastructure/rate-limiter.ts
 */

import { AuditLogger } from './audit-logger.template'

// ============================================================================
// SECTION 1: RATE LIMIT CONFIGURATION
// ============================================================================

/**
 * Rate limit tiers for different endpoint types
 */
export enum RateLimitTier {
  // Authentication endpoints (strict)
  AUTH = 'auth',

  // Read operations (relaxed)
  READ = 'read',

  // Write operations (moderate)
  WRITE = 'write',

  // Search/autocomplete (moderate)
  SEARCH = 'search',

  // Export/download (strict)
  EXPORT = 'export',

  // Sensitive operations (very strict)
  SENSITIVE = 'sensitive',
}

/**
 * Rate limit configuration per tier
 */
interface RateLimitConfig {
  windowMs: number      // Time window in milliseconds
  maxRequests: number   // Max requests per window
  blockDurationMs: number // Block duration after limit exceeded
}

const RATE_LIMIT_CONFIGS: Record<RateLimitTier, RateLimitConfig> = {
  [RateLimitTier.AUTH]: {
    windowMs: 15 * 60 * 1000,    // 15 minutes
    maxRequests: 5,              // 5 attempts
    blockDurationMs: 30 * 60 * 1000, // 30 minute block
  },
  [RateLimitTier.READ]: {
    windowMs: 60 * 1000,         // 1 minute
    maxRequests: 100,            // 100 requests
    blockDurationMs: 60 * 1000,  // 1 minute block
  },
  [RateLimitTier.WRITE]: {
    windowMs: 60 * 1000,         // 1 minute
    maxRequests: 30,             // 30 requests
    blockDurationMs: 60 * 1000,  // 1 minute block
  },
  [RateLimitTier.SEARCH]: {
    windowMs: 60 * 1000,         // 1 minute
    maxRequests: 60,             // 60 requests
    blockDurationMs: 30 * 1000,  // 30 second block
  },
  [RateLimitTier.EXPORT]: {
    windowMs: 60 * 60 * 1000,    // 1 hour
    maxRequests: 10,             // 10 exports
    blockDurationMs: 60 * 60 * 1000, // 1 hour block
  },
  [RateLimitTier.SENSITIVE]: {
    windowMs: 60 * 60 * 1000,    // 1 hour
    maxRequests: 3,              // 3 attempts
    blockDurationMs: 24 * 60 * 60 * 1000, // 24 hour block
  },
}

// ============================================================================
// SECTION 2: RATE LIMITER INTERFACE
// ============================================================================

/**
 * Rate limit check result
 */
export interface RateLimitResult {
  allowed: boolean
  remaining: number
  resetAt: Date
  retryAfter?: number // seconds until retry allowed
}

/**
 * Rate limiter storage interface
 * Implement with Redis for production
 */
interface RateLimitStore {
  increment(key: string, windowMs: number): Promise<number>
  get(key: string): Promise<number>
  setBlock(key: string, durationMs: number): Promise<void>
  isBlocked(key: string): Promise<boolean>
  reset(key: string): Promise<void>
}

// ============================================================================
// SECTION 3: IN-MEMORY STORE (Development Only)
// ============================================================================

/**
 * In-memory rate limit store
 * DO NOT USE IN PRODUCTION - Use Redis instead
 */
class InMemoryRateLimitStore implements RateLimitStore {
  private counts: Map<string, { count: number; resetAt: number }> = new Map()
  private blocks: Map<string, number> = new Map()

  async increment(key: string, windowMs: number): Promise<number> {
    const now = Date.now()
    const existing = this.counts.get(key)

    if (!existing || existing.resetAt < now) {
      this.counts.set(key, { count: 1, resetAt: now + windowMs })
      return 1
    }

    existing.count++
    return existing.count
  }

  async get(key: string): Promise<number> {
    const existing = this.counts.get(key)
    if (!existing || existing.resetAt < Date.now()) {
      return 0
    }
    return existing.count
  }

  async setBlock(key: string, durationMs: number): Promise<void> {
    this.blocks.set(key, Date.now() + durationMs)
  }

  async isBlocked(key: string): Promise<boolean> {
    const blockUntil = this.blocks.get(key)
    if (!blockUntil) return false
    if (blockUntil < Date.now()) {
      this.blocks.delete(key)
      return false
    }
    return true
  }

  async reset(key: string): Promise<void> {
    this.counts.delete(key)
    this.blocks.delete(key)
  }
}

// ============================================================================
// SECTION 4: REDIS STORE (Production)
// ============================================================================

/**
 * Redis-based rate limit store
 * Use this in production
 */
// class RedisRateLimitStore implements RateLimitStore {
//   private redis: Redis
//
//   constructor(redis: Redis) {
//     this.redis = redis
//   }
//
//   async increment(key: string, windowMs: number): Promise<number> {
//     const multi = this.redis.multi()
//     multi.incr(key)
//     multi.pexpire(key, windowMs)
//     const results = await multi.exec()
//     return results?.[0]?.[1] as number || 0
//   }
//
//   async get(key: string): Promise<number> {
//     const count = await this.redis.get(key)
//     return count ? parseInt(count, 10) : 0
//   }
//
//   async setBlock(key: string, durationMs: number): Promise<void> {
//     await this.redis.set(`block:${key}`, '1', 'PX', durationMs)
//   }
//
//   async isBlocked(key: string): Promise<boolean> {
//     const blocked = await this.redis.get(`block:${key}`)
//     return blocked === '1'
//   }
//
//   async reset(key: string): Promise<void> {
//     await this.redis.del(key, `block:${key}`)
//   }
// }

// Use appropriate store based on environment
const store: RateLimitStore = new InMemoryRateLimitStore()

// ============================================================================
// SECTION 5: RATE LIMITER SERVICE
// ============================================================================

/**
 * Rate Limiter Service
 */
export class RateLimiter {
  /**
   * Check rate limit for a request
   *
   * @param identifier - User ID, IP, or combined key
   * @param tier - Rate limit tier
   * @param endpoint - Endpoint path for granular limits
   * @returns Rate limit result
   */
  static async check(
    identifier: string,
    tier: RateLimitTier,
    endpoint?: string
  ): Promise<RateLimitResult> {
    const config = RATE_LIMIT_CONFIGS[tier]
    const key = this.buildKey(identifier, tier, endpoint)

    // Check if blocked
    if (await store.isBlocked(key)) {
      return {
        allowed: false,
        remaining: 0,
        resetAt: new Date(Date.now() + config.blockDurationMs),
        retryAfter: Math.ceil(config.blockDurationMs / 1000),
      }
    }

    // Increment counter
    const count = await store.increment(key, config.windowMs)
    const remaining = Math.max(0, config.maxRequests - count)
    const resetAt = new Date(Date.now() + config.windowMs)

    // Check if limit exceeded
    if (count > config.maxRequests) {
      // Block the identifier
      await store.setBlock(key, config.blockDurationMs)

      return {
        allowed: false,
        remaining: 0,
        resetAt: new Date(Date.now() + config.blockDurationMs),
        retryAfter: Math.ceil(config.blockDurationMs / 1000),
      }
    }

    return {
      allowed: true,
      remaining,
      resetAt,
    }
  }

  /**
   * Check and log rate limit violation
   */
  static async checkWithAudit(
    identifier: string,
    tier: RateLimitTier,
    tenantId: string,
    endpoint?: string,
    ip?: string
  ): Promise<RateLimitResult> {
    const result = await this.check(identifier, tier, endpoint)

    if (!result.allowed) {
      // Log security alert for rate limit violation
      await AuditLogger.logSecurityAlert({
        tenantId,
        actorId: identifier,
        alertType: 'RATE_LIMIT_EXCEEDED',
        description: `Rate limit exceeded for tier ${tier} on ${endpoint || 'unknown'}`,
        ip,
        metadata: {
          tier,
          endpoint,
          retryAfter: result.retryAfter,
        },
      })
    }

    return result
  }

  /**
   * Reset rate limit for an identifier
   * Use after successful authentication to reset failed attempts
   */
  static async reset(
    identifier: string,
    tier: RateLimitTier,
    endpoint?: string
  ): Promise<void> {
    const key = this.buildKey(identifier, tier, endpoint)
    await store.reset(key)
  }

  /**
   * Build rate limit key
   */
  private static buildKey(
    identifier: string,
    tier: RateLimitTier,
    endpoint?: string
  ): string {
    const parts = ['ratelimit', tier, identifier]
    if (endpoint) {
      parts.push(endpoint.replace(/\//g, ':'))
    }
    return parts.join(':')
  }
}

// ============================================================================
// SECTION 6: RATE LIMIT MIDDLEWARE
// ============================================================================

/**
 * Create rate limit middleware for API routes
 */
export function withRateLimit(tier: RateLimitTier) {
  return async function rateLimitMiddleware(
    req: Request,
    session?: { userId: string; tenantId: string }
  ): Promise<{
    allowed: boolean
    headers: Record<string, string>
    response?: Response
  }> {
    // Use user ID if authenticated, otherwise IP
    const identifier = session?.userId || getClientIp(req) || 'anonymous'
    const tenantId = session?.tenantId || 'unknown'
    const endpoint = new URL(req.url).pathname

    const result = await RateLimiter.checkWithAudit(
      identifier,
      tier,
      tenantId,
      endpoint,
      getClientIp(req)
    )

    // Build rate limit headers
    const headers: Record<string, string> = {
      'X-RateLimit-Limit': String(RATE_LIMIT_CONFIGS[tier].maxRequests),
      'X-RateLimit-Remaining': String(result.remaining),
      'X-RateLimit-Reset': result.resetAt.toISOString(),
    }

    if (!result.allowed) {
      headers['Retry-After'] = String(result.retryAfter)

      return {
        allowed: false,
        headers,
        response: new Response(
          JSON.stringify({
            success: false,
            error: {
              code: 'RATE_LIMIT_EXCEEDED',
              message: 'Too many requests. Please try again later.',
              retryAfter: result.retryAfter,
            },
          }),
          {
            status: 429,
            headers: {
              'Content-Type': 'application/json',
              ...headers,
            },
          }
        ),
      }
    }

    return { allowed: true, headers }
  }
}

/**
 * Get client IP from request
 */
function getClientIp(req: Request): string | undefined {
  // Check common headers for proxied requests
  const forwarded = req.headers.get('x-forwarded-for')
  if (forwarded) {
    return forwarded.split(',')[0].trim()
  }

  const realIp = req.headers.get('x-real-ip')
  if (realIp) {
    return realIp
  }

  return undefined
}

// ============================================================================
// SECTION 7: ENDPOINT-SPECIFIC RATE LIMITS
// ============================================================================

/**
 * Pre-configured rate limiters for common endpoints
 */
export const RateLimiters = {
  /** Login endpoint - strict limits */
  login: withRateLimit(RateLimitTier.AUTH),

  /** Password reset - strict limits */
  passwordReset: withRateLimit(RateLimitTier.AUTH),

  /** OTP verification - strict limits */
  otpVerify: withRateLimit(RateLimitTier.AUTH),

  /** List/read endpoints */
  read: withRateLimit(RateLimitTier.READ),

  /** Create/update endpoints */
  write: withRateLimit(RateLimitTier.WRITE),

  /** Search/autocomplete */
  search: withRateLimit(RateLimitTier.SEARCH),

  /** Export/download */
  export: withRateLimit(RateLimitTier.EXPORT),

  /** Sensitive operations (Aadhaar verification, etc.) */
  sensitive: withRateLimit(RateLimitTier.SENSITIVE),
}

// ============================================================================
// TEMPLATE USAGE CHECKLIST
// ============================================================================
/*
[ ] Replace InMemoryRateLimitStore with RedisRateLimitStore in production
[ ] Configure Redis connection
[ ] Apply rate limiters to all API routes
[ ] Use appropriate tier for each endpoint type
[ ] Monitor rate limit violations in logs
[ ] Adjust limits based on traffic patterns
[ ] Implement IP-based limits for unauthenticated endpoints
[ ] Add rate limit headers to all responses
*/
