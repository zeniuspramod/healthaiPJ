# Queue Token Race Condition Fix

**Date:** 2026-01-23  
**Priority:** 🔴 CRITICAL  
**Status:** ⚠️ NEEDS FIX

---

## Problem Statement

**Issue:** Getting `Unique constraint failed on the fields: (queueToken)` error when registering walk-in patients.

**Error:**
```
Invalid `prisma.labOrder.create()` invocation:
Unique constraint failed on the fields: (`queueToken`)
```

**Root Cause:** Race condition in token generation between multiple services.

---

## Root Cause Analysis

### The Flow

1. **Registration API** calls `UnifiedAppointmentService.createAppointment()`
2. **UnifiedAppointmentService** calls `LabOrderService.createOrder()`
3. **LabOrderService** calls `QueueService.generateLabToken()`
4. **QueueService** queries database for highest token number
5. **Multiple concurrent requests** can get the same "highest" number
6. **Both try to create orders** with the same token → **UNIQUE CONSTRAINT VIOLATION**

### The Race Condition

```typescript
// Request 1 (Time: 0ms)
QueueService.generateLabToken() 
  → Queries DB: finds A001 as highest
  → Generates: A002

// Request 2 (Time: 5ms - before Request 1 saves)
QueueService.generateLabToken()
  → Queries DB: still finds A001 as highest (Request 1 hasn't saved yet!)
  → Generates: A002 (DUPLICATE!)

// Request 1 (Time: 10ms)
LabOrderService.createOrder({ queueToken: "A002" })
  → SUCCESS

// Request 2 (Time: 15ms)
LabOrderService.createOrder({ queueToken: "A002" })
  → ERROR: Unique constraint failed on queueToken
```

---

## Current Implementation (Problematic)

### QueueService.generateLabToken()
```typescript
static async generateLabToken(tenantId: string): Promise<string> {
  const { db } = await getDiagnosticTenantContext(tenantId);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  // ❌ PROBLEM: This query doesn't prevent race conditions
  const orders = await db.labOrder.findMany({
    where: {
      tenantId,
      createdAt: { gte: today, lt: tomorrow },
      queueToken: { not: null },
    },
    select: { queueToken: true },
    orderBy: { createdAt: "desc" },
  });

  // ❌ PROBLEM: Multiple requests can get the same maxNumber
  let maxNumber = 0;
  for (const order of orders) {
    if (order.queueToken) {
      const match = order.queueToken.match(/A(\d+)/);
      if (match) {
        const num = parseInt(match[1]);
        if (num > maxNumber) {
          maxNumber = num;
        }
      }
    }
  }

  const nextNumber = maxNumber + 1;
  return `A${nextNumber.toString().padStart(3, "0")}`;
}
```

**Problem:** The time between querying and creating allows race conditions.

---

## Solution Options

### Option 1: Database-Level Sequence (RECOMMENDED)

Use PostgreSQL sequences for atomic token generation.

**Pros:**
- ✅ Atomic at database level
- ✅ No race conditions possible
- ✅ Best performance

**Cons:**
- ⚠️ Requires schema migration
- ⚠️ More complex setup

**Implementation:**

```sql
-- Migration: Add sequence for queue tokens
CREATE SEQUENCE IF NOT EXISTS queue_token_seq_${tenantId} START 1;

-- Function to generate token
CREATE OR REPLACE FUNCTION generate_queue_token(tenant_id TEXT)
RETURNS TEXT AS $$
DECLARE
  next_num INTEGER;
  token TEXT;
BEGIN
  -- Get next number from sequence
  SELECT nextval('queue_token_seq_' || tenant_id) INTO next_num;
  
  -- Format as A001, A002, etc.
  token := 'A' || LPAD(next_num::TEXT, 3, '0');
  
  RETURN token;
END;
$$ LANGUAGE plpgsql;
```

```typescript
// Service code
static async generateLabToken(tenantId: string): Promise<string> {
  const { db } = await getDiagnosticTenantContext(tenantId);
  
  // Use database function for atomic generation
  const result = await db.$queryRaw<[{ token: string }]>`
    SELECT generate_queue_token(${tenantId}) as token
  `;
  
  return result[0].token;
}
```

---

### Option 2: Database Transaction with Row Locking (SIMPLER)

Use `FOR UPDATE` to lock rows during token generation.

**Pros:**
- ✅ No schema changes needed
- ✅ Prevents race conditions
- ✅ Simpler to implement

**Cons:**
- ⚠️ Slightly slower (locks table briefly)
- ⚠️ Requires transaction

**Implementation:**

```typescript
static async generateLabToken(tenantId: string): Promise<string> {
  const { db } = await getDiagnosticTenantContext(tenantId);

  // Use transaction with row locking
  return await db.$transaction(async (tx) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // ✅ FIX: Use FOR UPDATE to lock rows
    const lastOrder = await tx.$queryRaw<Array<{ queueToken: string }>>`
      SELECT "queueToken"
      FROM "LabOrder"
      WHERE "tenantId" = ${tenantId}
        AND "createdAt" >= ${today}
        AND "createdAt" < ${tomorrow}
        AND "queueToken" IS NOT NULL
      ORDER BY "queueToken" DESC
      LIMIT 1
      FOR UPDATE
    `;

    let nextNumber = 1;
    if (lastOrder.length > 0 && lastOrder[0].queueToken) {
      const match = lastOrder[0].queueToken.match(/A(\d+)/);
      if (match) {
        nextNumber = parseInt(match[1]) + 1;
      }
    }

    return `A${nextNumber.toString().padStart(3, "0")}`;
  });
}
```

---

### Option 3: Application-Level Mutex (TEMPORARY FIX)

Use in-memory lock to serialize token generation.

**Pros:**
- ✅ Quick to implement
- ✅ No database changes

**Cons:**
- ❌ Doesn't work across multiple server instances
- ❌ Not production-ready for scaled deployments
- ❌ Memory leak risk

**Implementation:**

```typescript
// Global mutex map (one per tenant)
const tokenGenerationLocks = new Map<string, Promise<string>>();

static async generateLabToken(tenantId: string): Promise<string> {
  // Check if token generation is already in progress for this tenant
  const existingLock = tokenGenerationLocks.get(tenantId);
  if (existingLock) {
    // Wait for existing generation to complete, then generate new one
    await existingLock;
  }

  // Create new lock
  const lockPromise = this._generateLabTokenInternal(tenantId);
  tokenGenerationLocks.set(tenantId, lockPromise);

  try {
    const token = await lockPromise;
    return token;
  } finally {
    // Release lock
    tokenGenerationLocks.delete(tenantId);
  }
}

private static async _generateLabTokenInternal(tenantId: string): Promise<string> {
  const { db } = await getDiagnosticTenantContext(tenantId);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const orders = await db.labOrder.findMany({
    where: {
      tenantId,
      createdAt: { gte: today, lt: tomorrow },
      queueToken: { not: null },
    },
    select: { queueToken: true },
    orderBy: { createdAt: "desc" },
  });

  let maxNumber = 0;
  for (const order of orders) {
    if (order.queueToken) {
      const match = order.queueToken.match(/A(\d+)/);
      if (match) {
        const num = parseInt(match[1]);
        if (num > maxNumber) {
          maxNumber = num;
        }
      }
    }
  }

  const nextNumber = maxNumber + 1;
  return `A${nextNumber.toString().padStart(3, "0")}`;
}
```

---

## Recommended Solution

**Use Option 2: Database Transaction with Row Locking**

**Why:**
1. ✅ No schema changes required
2. ✅ Works immediately
3. ✅ Production-ready
4. ✅ Works across multiple server instances
5. ✅ Simple to implement

**Implementation Steps:**

1. Update `QueueService.generateLabToken()` to use transaction with `FOR UPDATE`
2. Test with concurrent requests
3. Verify no duplicate tokens generated
4. Deploy

---

## Implementation

### File: `packages/services/src/diagnostic/queue-service.ts`

```typescript
/**
 * Generate lab queue token (persistent) with race condition protection
 * Uses database transaction with row locking to prevent duplicates
 */
static async generateLabToken(tenantId: string): Promise<string> {
  const { db } = await getDiagnosticTenantContext(tenantId);

  // Use transaction with row locking to prevent race conditions
  return await db.$transaction(async (tx) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Use FOR UPDATE to lock the last order row
    // This prevents concurrent requests from getting the same max number
    const lastOrder = await tx.$queryRaw<Array<{ queueToken: string }>>`
      SELECT "queueToken"
      FROM "LabOrder"
      WHERE "tenantId" = ${tenantId}
        AND "createdAt" >= ${today}
        AND "createdAt" < ${tomorrow}
        AND "queueToken" IS NOT NULL
      ORDER BY "queueToken" DESC
      LIMIT 1
      FOR UPDATE
    `;

    let nextNumber = 1;
    if (lastOrder.length > 0 && lastOrder[0].queueToken) {
      const match = lastOrder[0].queueToken.match(/A(\d+)/);
      if (match) {
        nextNumber = parseInt(match[1]) + 1;
      }
    }

    return `A${nextNumber.toString().padStart(3, "0")}`;
  });
}
```

---

## Testing

### Test Case 1: Sequential Requests
```bash
# Request 1
curl -X POST /api/queue/register -d '{ ... }'
# Expected: Token A001

# Request 2
curl -X POST /api/queue/register -d '{ ... }'
# Expected: Token A002
```

### Test Case 2: Concurrent Requests
```bash
# Send 10 concurrent requests
for i in {1..10}; do
  curl -X POST /api/queue/register -d '{ ... }' &
done
wait

# Expected: Tokens A001 through A010 (no duplicates)
```

### Test Case 3: Verify No Errors
```bash
# Check server logs for unique constraint errors
# Expected: No errors
```

---

## Verification Checklist

- [ ] Update `QueueService.generateLabToken()` with transaction + FOR UPDATE
- [ ] Run unit tests
- [ ] Test with concurrent requests (10+ simultaneous)
- [ ] Verify no duplicate tokens in database
- [ ] Check server logs for errors
- [ ] Deploy to staging
- [ ] Monitor for 24 hours
- [ ] Deploy to production

---

## Rollback Plan

If issues occur:

1. **Immediate:** Revert to previous version
2. **Temporary:** Add application-level mutex (Option 3)
3. **Long-term:** Investigate and fix root cause

---

## Related Documentation

- `QUEUE_TOKEN_UNIQUE_CONSTRAINT_FIX.md` - Previous fix attempt
- `TOKEN_RECEIPT_FIX.md` - Token generation documentation
- `DATABASE_CONNECTION_LEAK_FIX.md` - Connection management

---

**Status:** Ready for Implementation  
**Priority:** P0 - Critical  
**Estimated Effort:** 2 hours  
**Risk:** Low (transaction-based solution is safe)
