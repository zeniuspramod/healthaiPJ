/**
 * Redis-Based Rate Limiter with Fail-Open Fallback
 *
 * Provides rate limiting functionality to protect against brute force attacks.
 * Uses Redis for distributed rate limiting across multiple instances.
 * Falls back to in-memory when Redis is unavailable (fail-open for availability).
 *
 * @example
 * // Basic usage with Redis
 * const limiter = new RateLimiter({ maxRequests: 5, windowMs: 60000 })
 * const result = await limiter.check('192.168.1.1')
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

import { getRedisClient } from "../infrastructure/redis-client";

// ============================================================================
// TYPES AND INTERFACES
// ============================================================================

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

export interface RateLimitConfig {
  /**
   * Maximum number of requests allowed in the time window
   */
  maxRequests: number;

  /**
   * Time window in milliseconds
   */
  windowMs: number;

  /**
   * Custom message when rate limit is exceeded
   * @default 'Too many requests. Please try again later.'
   */
  message?: string;

  /**
   * Key prefix for Redis keys (useful for namespacing by portal)
   * @default 'rl:'
   */
  keyPrefix?: string;

  /**
   * Whether to use Redis (true) or in-memory (false)
   * @default true
   */
  useRedis?: boolean;
}

export interface RateLimitResult {
  /**
   * Whether the request is allowed
   */
  allowed: boolean;

  /**
   * Number of requests remaining in the current window
   */
  remaining: number;

  /**
   * Timestamp when the rate limit will reset (Unix timestamp in ms)
   */
  resetAt: number;

  /**
   * Seconds until the rate limit resets
   */
  retryAfter?: number;

  /**
   * Whether the result came from fallback (Redis unavailable)
   */
  fallback?: boolean;
}

// ============================================================================
// IN-MEMORY FALLBACK STORE
// ============================================================================

const memoryStore = new Map<string, RateLimitEntry>();

// Cleanup old entries every 5 minutes
setInterval(
  () => {
    const now = Date.now();
    for (const [key, entry] of Array.from(memoryStore.entries())) {
      if (entry.resetAt < now) {
        memoryStore.delete(key);
      }
    }
  },
  5 * 60 * 1000,
);

// ============================================================================
// RATE LIMITER CLASS
// ============================================================================

export class RateLimiter {
  private config: Required<RateLimitConfig>;
  private redisAvailable: boolean = true;
  private lastRedisCheck: number = 0;
  private readonly REDIS_CHECK_INTERVAL = 30000; // 30 seconds

  constructor(config: RateLimitConfig) {
    this.config = {
      maxRequests: config.maxRequests,
      windowMs: config.windowMs,
      message: config.message || "Too many requests. Please try again later.",
      keyPrefix: config.keyPrefix || "rl:",
      useRedis: config.useRedis !== false, // Default to true
    };
  }

  /**
   * Check if a request from the given identifier is allowed
   * Uses Redis with fail-open fallback to in-memory
   *
   * @param identifier - Unique identifier (e.g., IP address, user ID, tenant:user combo)
   * @returns Rate limit result
   */
  async check(identifier: string): Promise<RateLimitResult> {
    if (!this.config.useRedis) {
      return this.checkMemory(identifier);
    }

    // Try Redis first
    try {
      return await this.checkRedis(identifier);
    } catch (error) {
      // Log the failure for monitoring
      console.error("[RATE_LIMIT] Redis unavailable, using fallback:", error);
      this.redisAvailable = false;
      this.lastRedisCheck = Date.now();

      // FAIL-OPEN: Use in-memory fallback
      return {
        ...this.checkMemory(identifier),
        fallback: true,
      };
    }
  }

  /**
   * Check rate limit using Redis (sliding window counter)
   */
  private async checkRedis(identifier: string): Promise<RateLimitResult> {
    const redis = getRedisClient();
    const key = `${this.config.keyPrefix}${identifier}`;
    const now = Date.now();
    const windowStart = now - this.config.windowMs;

    // Use Redis MULTI for atomic operations
    const pipeline = redis.multi();

    // Remove old entries outside the window
    pipeline.zremrangebyscore(key, 0, windowStart);

    // Count current requests in window
    pipeline.zcard(key);

    // Add current request with timestamp as score
    pipeline.zadd(key, now, `${now}:${Math.random()}`);

    // Set expiry on the key
    pipeline.pexpire(key, this.config.windowMs);

    const results = await pipeline.exec();

    if (!results) {
      throw new Error("Redis pipeline returned null");
    }

    // Get count from zcard result (index 1)
    const countResult = results[1];
    const currentCount = (countResult?.[1] as number) || 0;

    const resetAt = now + this.config.windowMs;
    const remaining = Math.max(0, this.config.maxRequests - currentCount - 1);

    if (currentCount >= this.config.maxRequests) {
      // Rate limit exceeded - remove the request we just added
      await redis.zremrangebyscore(key, now, now + 1);

      const retryAfter = Math.ceil(this.config.windowMs / 1000);
      return {
        allowed: false,
        remaining: 0,
        resetAt,
        retryAfter,
      };
    }

    return {
      allowed: true,
      remaining,
      resetAt,
    };
  }

  /**
   * Check rate limit using in-memory store (fallback)
   */
  private checkMemory(identifier: string): RateLimitResult {
    const key = `${this.config.keyPrefix}${identifier}`;
    const now = Date.now();
    const entry = memoryStore.get(key);

    // Clean up expired entry
    if (entry && entry.resetAt < now) {
      memoryStore.delete(key);
    }

    const current = memoryStore.get(key);

    if (!current) {
      // First request in window
      const resetAt = now + this.config.windowMs;
      memoryStore.set(key, {
        count: 1,
        resetAt,
      });
      return {
        allowed: true,
        remaining: this.config.maxRequests - 1,
        resetAt,
      };
    }

    if (current.count >= this.config.maxRequests) {
      // Rate limit exceeded
      const retryAfter = Math.ceil((current.resetAt - now) / 1000);
      return {
        allowed: false,
        remaining: 0,
        resetAt: current.resetAt,
        retryAfter,
      };
    }

    // Increment count
    current.count++;
    memoryStore.set(key, current);

    return {
      allowed: true,
      remaining: this.config.maxRequests - current.count,
      resetAt: current.resetAt,
    };
  }

  /**
   * Reset rate limit for a specific identifier
   * Useful for clearing rate limits after successful authentication
   *
   * @param identifier - Unique identifier to reset
   */
  async reset(identifier: string): Promise<void> {
    const key = `${this.config.keyPrefix}${identifier}`;

    // Clear from memory
    memoryStore.delete(key);

    // Clear from Redis if available
    if (this.config.useRedis) {
      try {
        const redis = getRedisClient();
        await redis.del(key);
      } catch (error) {
        console.error("[RATE_LIMIT] Failed to reset Redis key:", error);
      }
    }
  }

  /**
   * Get current rate limit status without incrementing
   *
   * @param identifier - Unique identifier to check
   * @returns Current rate limit status
   */
  async status(identifier: string): Promise<RateLimitResult> {
    const key = `${this.config.keyPrefix}${identifier}`;
    const now = Date.now();

    if (this.config.useRedis) {
      try {
        const redis = getRedisClient();
        const windowStart = now - this.config.windowMs;

        // Count requests in current window
        const count = await redis.zcount(key, windowStart, "+inf");

        const resetAt = now + this.config.windowMs;
        const remaining = Math.max(0, this.config.maxRequests - count);

        return {
          allowed: count < this.config.maxRequests,
          remaining,
          resetAt,
          retryAfter:
            count >= this.config.maxRequests
              ? Math.ceil(this.config.windowMs / 1000)
              : undefined,
        };
      } catch (error) {
        console.error("[RATE_LIMIT] Redis status check failed:", error);
      }
    }

    // Fallback to memory
    const entry = memoryStore.get(key);

    if (!entry || entry.resetAt < now) {
      return {
        allowed: true,
        remaining: this.config.maxRequests,
        resetAt: now + this.config.windowMs,
      };
    }

    const retryAfter =
      entry.count >= this.config.maxRequests
        ? Math.ceil((entry.resetAt - now) / 1000)
        : undefined;

    return {
      allowed: entry.count < this.config.maxRequests,
      remaining: Math.max(0, this.config.maxRequests - entry.count),
      resetAt: entry.resetAt,
      retryAfter,
    };
  }

  /**
   * Check if Redis is currently available
   * Periodically re-checks if Redis was previously unavailable
   */
  async isRedisAvailable(): Promise<boolean> {
    if (!this.config.useRedis) return false;

    const now = Date.now();

    // If Redis was unavailable, periodically re-check
    if (
      !this.redisAvailable &&
      now - this.lastRedisCheck > this.REDIS_CHECK_INTERVAL
    ) {
      try {
        const redis = getRedisClient();
        await redis.ping();
        this.redisAvailable = true;
        console.log("[RATE_LIMIT] Redis connection restored");
      } catch {
        this.lastRedisCheck = now;
      }
    }

    return this.redisAvailable;
  }
}

// ============================================================================
// NEXT.JS MIDDLEWARE WRAPPER
// ============================================================================

/**
 * Extract client IP address from Next.js Request
 */
function getClientIp(req: Request): string {
  const forwardedFor = req.headers.get("x-forwarded-for");
  if (forwardedFor) {
    return forwardedFor.split(",")[0].trim();
  }

  const realIp = req.headers.get("x-real-ip");
  if (realIp) {
    return realIp;
  }

  return "unknown";
}

/**
 * Extract user ID from request headers (set by auth proxy)
 */
function getUserId(req: Request): string | null {
  return req.headers.get("x-user-id");
}

/**
 * Extract tenant ID from request headers (set by auth proxy)
 */
function getTenantId(req: Request): string | null {
  return req.headers.get("x-tenant-id");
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
  options: RateLimitConfig = { maxRequests: 100, windowMs: 15 * 60 * 1000 },
): T {
  const limiter = new RateLimiter(options);
  const message =
    options.message || "Too many requests. Please try again later.";

  return (async (...args: unknown[]) => {
    const req = args[0] as Request;

    // Build identifier: prefer user+tenant, fallback to IP
    const userId = getUserId(req);
    const tenantId = getTenantId(req);
    const ip = getClientIp(req);

    // Use composite key for better isolation
    const identifier = userId && tenantId ? `${tenantId}:${userId}` : ip;

    // Check rate limit
    const { allowed, remaining, resetAt, retryAfter, fallback } =
      await limiter.check(identifier);

    if (!allowed) {
      // Log rate limit event for security monitoring
      console.warn("[RATE_LIMIT] Exceeded:", {
        identifier,
        ip,
        userId,
        tenantId,
        endpoint: new URL(req.url).pathname,
        timestamp: new Date().toISOString(),
      });

      return new Response(
        JSON.stringify({
          success: false,
          error: {
            code: "RATE_LIMIT_EXCEEDED",
            message,
            retryAfter,
          },
        }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Retry-After": (retryAfter || 60).toString(),
            "X-RateLimit-Limit": options.maxRequests.toString(),
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Reset": new Date(resetAt).toISOString(),
          },
        },
      );
    }

    // Call original handler
    const response = await handler(...args);

    // Add rate limit headers to successful responses
    if (response instanceof Response) {
      response.headers.set("X-RateLimit-Limit", options.maxRequests.toString());
      response.headers.set("X-RateLimit-Remaining", remaining.toString());
      response.headers.set(
        "X-RateLimit-Reset",
        new Date(resetAt).toISOString(),
      );

      // Indicate if fallback was used (useful for monitoring)
      if (fallback) {
        response.headers.set("X-RateLimit-Fallback", "true");
      }
    }

    return response;
  }) as T;
}

// ============================================================================
// PRESET CONFIGURATIONS
// ============================================================================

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
    message: "Too many authentication attempts. Please try again later.",
    keyPrefix: "rl:auth:",
  },

  /**
   * Moderate rate limiting for user management endpoints
   * 30 requests per 15 minutes
   */
  userManagement: {
    maxRequests: 30,
    windowMs: 15 * 60 * 1000,
    message: "Too many requests. Please try again later.",
    keyPrefix: "rl:user:",
  },

  /**
   * Standard rate limiting for general API endpoints
   * 100 requests per minute
   */
  general: {
    maxRequests: 100,
    windowMs: 60 * 1000,
    message: "Too many requests. Please try again later.",
    keyPrefix: "rl:api:",
  },

  /**
   * High rate limiting for read-heavy endpoints
   * 200 requests per minute
   */
  reads: {
    maxRequests: 200,
    windowMs: 60 * 1000,
    message: "Too many requests. Please try again later.",
    keyPrefix: "rl:read:",
  },

  /**
   * Lower rate limiting for write operations
   * 30 requests per minute
   */
  writes: {
    maxRequests: 30,
    windowMs: 60 * 1000,
    message: "Too many write requests. Please try again later.",
    keyPrefix: "rl:write:",
  },

  /**
   * High rate limiting for internal validation endpoints
   * 1000 requests per 15 minutes (called on every request by proxy)
   */
  internal: {
    maxRequests: 1000,
    windowMs: 15 * 60 * 1000,
    message: "Too many requests. Please try again later.",
    keyPrefix: "rl:internal:",
  },

  /**
   * Relaxed rate limiting for webhook endpoints
   * 200 requests per 15 minutes
   */
  webhook: {
    maxRequests: 200,
    windowMs: 15 * 60 * 1000,
    message: "Too many webhook requests. Please try again later.",
    keyPrefix: "rl:webhook:",
  },

  /**
   * Very strict rate limiting for password reset endpoints
   * 3 requests per 15 minutes
   */
  passwordReset: {
    maxRequests: 3,
    windowMs: 15 * 60 * 1000,
    message: "Too many password reset attempts. Please try again later.",
    keyPrefix: "rl:pwreset:",
  },

  /**
   * Rate limiting for sensitive data export
   * 5 requests per hour
   */
  export: {
    maxRequests: 5,
    windowMs: 60 * 60 * 1000,
    message: "Too many export requests. Please try again later.",
    keyPrefix: "rl:export:",
  },
} as const;

// ============================================================================
// HOSPITAL-SPECIFIC PRESETS
// ============================================================================

/**
 * Hospital portal specific rate limit presets
 * Designed for healthcare compliance and operational needs
 */
export const HospitalRateLimitPresets = {
  /**
   * PHI (Protected Health Information) access
   * Moderate limits to allow clinical workflows while preventing abuse
   * 50 requests per minute
   */
  phiAccess: {
    maxRequests: 50,
    windowMs: 60 * 1000,
    message: "Too many patient data requests. Please try again later.",
    keyPrefix: "rl:hospital:phi:",
  },

  /**
   * Patient registration
   * Lower limits to prevent mass registration abuse
   * 20 requests per minute
   */
  patientRegistration: {
    maxRequests: 20,
    windowMs: 60 * 1000,
    message: "Too many registration attempts. Please try again later.",
    keyPrefix: "rl:hospital:reg:",
  },

  /**
   * Billing operations
   * Moderate limits for financial operations
   * 30 requests per minute
   */
  billing: {
    maxRequests: 30,
    windowMs: 60 * 1000,
    message: "Too many billing requests. Please try again later.",
    keyPrefix: "rl:hospital:billing:",
  },

  /**
   * Report generation
   * Lower limits due to resource-intensive operations
   * 10 requests per minute
   */
  reports: {
    maxRequests: 10,
    windowMs: 60 * 1000,
    message: "Too many report requests. Please try again later.",
    keyPrefix: "rl:hospital:reports:",
  },

  /**
   * Emergency module - higher limits for critical care
   * 100 requests per minute
   */
  emergency: {
    maxRequests: 100,
    windowMs: 60 * 1000,
    message: "Rate limit exceeded. Contact support if this is an emergency.",
    keyPrefix: "rl:hospital:emergency:",
  },

  /**
   * OPD queue operations
   * Higher limits for busy clinic workflows
   * 80 requests per minute
   */
  opdQueue: {
    maxRequests: 80,
    windowMs: 60 * 1000,
    message: "Too many queue requests. Please try again later.",
    keyPrefix: "rl:hospital:opd:",
  },

  /**
   * IPD ward operations
   * Moderate limits for inpatient workflows
   * 60 requests per minute
   */
  ipdWard: {
    maxRequests: 60,
    windowMs: 60 * 1000,
    message: "Too many ward requests. Please try again later.",
    keyPrefix: "rl:hospital:ipd:",
  },

  /**
   * Prescription creation
   * Lower limits to prevent prescription abuse
   * 30 requests per minute
   */
  prescription: {
    maxRequests: 30,
    windowMs: 60 * 1000,
    message: "Too many prescription requests. Please try again later.",
    keyPrefix: "rl:hospital:rx:",
  },

  /**
   * Lab order creation
   * Moderate limits for diagnostic workflows
   * 40 requests per minute
   */
  labOrders: {
    maxRequests: 40,
    windowMs: 60 * 1000,
    message: "Too many lab order requests. Please try again later.",
    keyPrefix: "rl:hospital:lab:",
  },

  /**
   * Settings/configuration changes
   * Very low limits for admin operations
   * 10 requests per minute
   */
  settings: {
    maxRequests: 10,
    windowMs: 60 * 1000,
    message: "Too many configuration changes. Please try again later.",
    keyPrefix: "rl:hospital:settings:",
  },
} as const;

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Create a rate limiter with tenant-specific key prefix
 *
 * @param tenantId - Tenant identifier for isolation
 * @param preset - Base preset configuration
 * @returns Configured RateLimiter instance
 */
export function createTenantRateLimiter(
  tenantId: string,
  preset: RateLimitConfig,
): RateLimiter {
  return new RateLimiter({
    ...preset,
    keyPrefix: `${preset.keyPrefix || "rl:"}${tenantId}:`,
  });
}

/**
 * Build a composite rate limit identifier
 * Combines multiple factors for better isolation
 *
 * @param parts - Parts to combine (e.g., tenantId, userId, ip)
 * @returns Combined identifier string
 */
export function buildRateLimitKey(
  ...parts: (string | null | undefined)[]
): string {
  return parts.filter(Boolean).join(":");
}
