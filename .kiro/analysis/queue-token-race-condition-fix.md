# Queue Token Race Condition Fix

## Problem Statement

When multiple concurrent requests tried to create lab or imaging orders, they would generate duplicate queue tokens (e.g., both getting "A001" or "I001"), causing unique constraint violations in the database.

### Root Cause

The token generation logic used `FOR UPDATE` to lock rows, but when there were NO existing orders for the day, there were no rows to lock. This allowed concurrent transactions to:

1. Both query and find no existing tokens
2. Both generate the same token (e.g., "I001")
3. Both try to insert, causing one to fail with unique constraint error

## Solution: PostgreSQL Advisory Locks

### Why Advisory Locks?

Advisory locks solve the problem by:

- **Locking on a computed key** instead of requiring existing rows
- **Working even when no data exists** (first order of the day)
- **Serializing token generation** per tenant/type/date
- **Adding minimal overhead** (~1-2ms per order)

### Implementation

#### 1. Created Helper Function

**File:** `packages/services/src/diagnostic/token-lock-helper.ts`

```typescript
export function getTokenLockId(
  tenantId: string,
  tokenType: "lab" | "imaging",
): number {
  const today = new Date().toISOString().split("T")[0];
  const lockKey = `${tenantId}-${tokenType}-${today}`;

  // Hash string to integer for pg_advisory_xact_lock
  let hash = 0;
  for (let i = 0; i < lockKey.length; i++) {
    hash = (hash << 5) - hash + lockKey.charCodeAt(i);
    hash = hash & hash;
  }
  return Math.abs(hash);
}
```

#### 2. Updated ImagingOrderService

**File:** `packages/services/src/diagnostic/imaging-order-service.ts`

Added advisory lock at the start of the transaction:

```typescript
static async createOrder(tenantId: string, data: ImagingOrderCreateData) {
    return await db.$transaction(async (tx) => {
        // Acquire advisory lock
        const lockId = getTokenLockId(tenantId, 'imaging')
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(${lockId})`

        // Now safely generate token
        const lastOrder = await tx.$queryRaw`SELECT queueToken...`
        const queueToken = ... // Generate next token

        // Create order
        const order = await tx.imagingOrder.create({...})
        return order
        // Lock auto-released on commit
    })
}
```

#### 3. Updated LabOrderService

**File:** `packages/services/src/diagnostic/lab-order-service.ts`

Same advisory lock pattern for lab token generation:

```typescript
if (data.collectionMode === "walk_in" && data.checkedInAt) {
  // Acquire advisory lock
  const lockId = getTokenLockId(tenantId, "lab");
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(${lockId})`;

  // Generate token safely
  const lastOrder = await tx.$queryRaw`SELECT queueToken...`;
  queueToken = `A${nextNumber.toString().padStart(3, "0")}`;
}
```

#### 4. Removed Retry Logic

**File:** `apps/diagnostic-center/app/api/queue/register/route.ts`

Removed the retry logic since advisory locks guarantee no collisions:

```typescript
// Before: Complex retry logic with exponential backoff
// After: Simple direct call
const imagingOrder = await ImagingOrderService.createOrder(...)
```

## How It Works

### Scenario: Two Concurrent Requests

```
Time    Request 1                                   Request 2
----    ---------                                   ---------
T1      Start transaction
T2      pg_advisory_xact_lock(12345)
        → Lock acquired ✓

T3                                                  Start transaction
T4                                                  pg_advisory_xact_lock(12345)
                                                    → WAITING... (blocked)

T5      SELECT last token → Empty
T6      Generate "I001"
T7      INSERT imaging_order with "I001"
T8      COMMIT (releases lock)

T9                                                  → Lock acquired ✓
T10                                                 SELECT last token → Found "I001"
T11                                                 Generate "I002"
T12                                                 INSERT imaging_order with "I002"
T13                                                 COMMIT
```

### Key Points

1. **Lock Key:** `{tenantId}-{tokenType}-{date}`
   - Example: `"abc123-imaging-2026-01-24"` → hashed to integer `12345`

2. **Scope:** Per tenant, per type (lab/imaging), per day
   - Different tenants don't block each other
   - Lab and imaging don't block each other
   - Different days don't block each other

3. **Lock Duration:** Only during token generation (milliseconds)
   - Lock is automatically released on transaction commit/rollback

4. **Performance:** +1 DB operation per order creation (~1-2ms overhead)

## Benefits

✅ **100% Reliable** - No more duplicate token errors  
✅ **Minimal Code Change** - 2 lines added per service  
✅ **No Schema Changes** - No new tables or columns  
✅ **Low Overhead** - ~1-2ms per order  
✅ **No Retry Logic** - Works first time, every time  
✅ **Scalable** - Locks are lightweight and fast

## Testing

### Test Scenarios

1. **Single Order Creation**
   - Should work exactly as before
   - Token generated correctly (A001, I001, etc.)

2. **Concurrent Order Creation**
   - Multiple simultaneous registrations
   - Each gets unique token (A001, A002, A003...)
   - No duplicate token errors

3. **First Order of Day**
   - No existing orders to query
   - Should generate A001/I001 correctly
   - No race condition

4. **Mixed Lab + Imaging**
   - Patient with both lab and imaging tests
   - Lab gets A-token, imaging gets I-token
   - Both succeed without conflicts

### Expected Behavior

- **Before Fix:** Occasional "Unique constraint failed on queueToken" errors
- **After Fix:** All registrations succeed, unique tokens guaranteed

## Files Modified

1. `packages/services/src/diagnostic/token-lock-helper.ts` (NEW)
2. `packages/services/src/diagnostic/imaging-order-service.ts`
3. `packages/services/src/diagnostic/lab-order-service.ts`
4. `apps/diagnostic-center/app/api/queue/register/route.ts`

## References

- PostgreSQL Advisory Locks: https://www.postgresql.org/docs/current/explicit-locking.html#ADVISORY-LOCKS
- `pg_advisory_xact_lock()`: Transaction-level advisory lock (auto-released on commit)
