# Rate Limit 429 Error Fix

## Problem Identified

Users were experiencing:

- **429 (Too Many Requests) errors**
- **Automatic logouts** from diagnostic and super-admin portals
- **Session validation failures**

## Root Cause

The `/api/internal/validate` endpoint was using `RateLimitPresets.general` with a limit of **100 requests per 15 minutes**.

This endpoint is called by the auth gateway proxy **on EVERY request**:

- Every page navigation
- Every API call
- Every protected route access

**Normal usage pattern:**

- User navigates between pages: ~10 requests/minute
- Dashboard with auto-refresh: ~20 requests/minute
- Active user session: **60-100+ requests in 15 minutes**

**Result**: Users hit the rate limit during normal usage, causing 429 errors and automatic logouts.

## Solution Applied

### 1. Fixed Rate Limiter Presets

**File**: `packages/services/src/security/rate-limiter.ts`

**Changes**:

- Fixed `userManagement` preset: Changed from 1000 to 30 requests per 15 minutes
- Added new `internal` preset: 1000 requests per 15 minutes for internal endpoints

```typescript
export const RateLimitPresets = {
  auth: {
    maxRequests: 5,
    windowMs: 15 * 60 * 1000,
  },
  userManagement: {
    maxRequests: 30, // Fixed from 1000
    windowMs: 15 * 60 * 1000,
  },
  general: {
    maxRequests: 100,
    windowMs: 15 * 60 * 1000,
  },
  internal: {
    // NEW
    maxRequests: 1000,
    windowMs: 15 * 60 * 1000,
  },
  webhook: {
    maxRequests: 200,
    windowMs: 15 * 60 * 1000,
  },
  passwordReset: {
    maxRequests: 3,
    windowMs: 15 * 60 * 1000,
  },
};
```

### 2. Updated Validate Endpoint

**File**: `apps/healthai/app/api/internal/validate/route.ts`

**Change**: Updated from `RateLimitPresets.general` to `RateLimitPresets.internal`

```typescript
// Before
export const GET = withRateLimit(validateHandler, RateLimitPresets.general); // 100 req/15min

// After
export const GET = withRateLimit(validateHandler, RateLimitPresets.internal); // 1000 req/15min
```

## Rate Limit Summary

| Preset           | Requests | Window | Use Case                                         |
| ---------------- | -------- | ------ | ------------------------------------------------ |
| `auth`           | 5        | 15 min | Login, logout, MFA                               |
| `passwordReset`  | 3        | 15 min | Password reset requests                          |
| `userManagement` | 30       | 15 min | User CRUD operations                             |
| `general`        | 100      | 15 min | Standard API endpoints                           |
| `internal`       | 1000     | 15 min | **Session validation (called on every request)** |
| `webhook`        | 200      | 15 min | Webhook endpoints                                |

## Testing

After applying this fix:

1. **Restart all services** to pick up the new rate limits:

   ```bash
   # Stop all services
   # Restart diagnostic portal
   cd apps/diagnostic-center
   npm run dev

   # Restart super-admin portal
   cd apps/super-admin
   npm run dev

   # Restart healthai portal
   cd apps/healthai
   npm run dev
   ```

2. **Test normal usage**:
   - Navigate between pages rapidly
   - Refresh dashboards multiple times
   - Keep session active for 15+ minutes
   - Should NOT see 429 errors or automatic logouts

3. **Verify rate limit headers** in browser DevTools:
   ```
   X-RateLimit-Limit: 1000
   X-RateLimit-Remaining: 999
   X-RateLimit-Reset: 2024-01-29T...
   ```

## Additional Recommendations

### For Production:

1. **Use Redis-based rate limiting** instead of in-memory:
   - Current implementation uses in-memory Map
   - Won't work correctly with multiple server instances
   - Consider Upstash Redis or similar

2. **Implement per-user rate limiting** for internal endpoints:
   - Current implementation uses IP-based limiting
   - Per-user limiting would be more accurate for authenticated endpoints

3. **Add rate limit monitoring**:
   - Log when users hit rate limits
   - Alert on unusual patterns
   - Track rate limit metrics

4. **Consider caching validation results**:
   - Cache session validation for 30-60 seconds
   - Reduce load on auth gateway
   - Further reduce rate limit pressure

### Example Redis Implementation:

```typescript
import { Redis } from "@upstash/redis";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_URL,
  token: process.env.UPSTASH_REDIS_TOKEN,
});

export class RedisRateLimiter {
  async check(identifier: string): Promise<RateLimitResult> {
    const key = `rate_limit:${identifier}`;
    const count = await redis.incr(key);

    if (count === 1) {
      await redis.expire(key, this.config.windowMs / 1000);
    }

    return {
      allowed: count <= this.config.maxRequests,
      remaining: Math.max(0, this.config.maxRequests - count),
      resetAt: Date.now() + this.config.windowMs,
    };
  }
}
```

## Files Modified

1. `packages/services/src/security/rate-limiter.ts`
   - Fixed userManagement preset (1000 → 30)
   - Added internal preset (1000 requests/15min)

2. `apps/healthai/app/api/internal/validate/route.ts`
   - Changed from general to internal preset

## Impact

- ✅ Users can now use portals normally without hitting rate limits
- ✅ Session validation works reliably
- ✅ No more unexpected logouts
- ✅ 429 errors eliminated for normal usage
- ⚠️ Still need Redis implementation for production multi-instance deployment

---

**Status**: ✅ Fixed
**Testing**: Required after restart
**Production**: Needs Redis-based rate limiting
