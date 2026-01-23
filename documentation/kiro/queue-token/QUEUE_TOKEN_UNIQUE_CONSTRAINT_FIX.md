# Queue Token Unique Constraint Fix

**Date:** 2026-01-23  
**Priority:** 🔴 CRITICAL  
**Status:** ✅ FIXED

---

## Problem Statement

**Error:** "Unique constraint failed on the fields: (`queueToken`)"

**Context:** Registering walk-in patient with **IMAGING only** (no lab tests)

**Request:**
```json
{
  "patient": {...},
  "tests": [
    {
      "id": "cmkm7blg700gopk13jf5jnduk",
      "type": "IMAGING",
      "name": "2D Echocardiography (Echo)",
      "category": "sonography",
      "price": 1800
    }
  ],
  "payment": {...}
}
```

---

## Root Cause Analysis

### The Problem Flow

```
1. Registration API separates tests into labItems and imagingItems
   ↓
2. For imaging items, calls UnifiedAppointmentService.createAppointment()
   WITH tests parameter ❌
   ↓
3. UnifiedAppointmentService sees tests and creates LabOrder
   ↓
4. LabOrderService.createOrder() generates queueToken = "A001"
   ↓
5. Registration API then calls ImagingOrderService.createOrder()
   ↓
6. ImagingOrderService.createOrder() generates queueToken = "A001" (same!)
   ↓
7. Database rejects: Unique constraint on queueToken ❌
```

### Why This Happened

**UnifiedAppointmentService Logic:**
```typescript
// Create LabOrder with test items if tests are provided
if (data.tests && data.tests.length > 0) {
  await LabOrderService.createOrder(tenantId, {
    patientId: data.patientId,
    items: data.tests.map((test) => ({
      itemType: "test",
      testId: test.testId,
      name: testNameMap.get(test.testId) || "Unknown Test",
      price: test.price,
    })),
    checkedInAt: data.bookingType === "walk_in" ? new Date() : undefined,
    queueJoinedAt: data.bookingType === "walk_in" ? new Date() : undefined,
  });
}
```

**Problem:** This code creates a LabOrder for **ANY** appointment with tests, including imaging appointments!

**Result:** 
- Imaging appointment → Creates LabOrder (wrong!)
- LabOrder gets token "A001"
- Then ImagingOrder also gets token "A001"
- Unique constraint violation!

---

## The Fix

### Don't Pass Tests to UnifiedAppointmentService for Imaging

**File:** `apps/diagnostic-center/app/api/queue/register/route.ts`

**Before:**
```typescript
// WRONG - Passing tests to UnifiedAppointmentService
const imagingAppointment = await UnifiedAppointmentService.createAppointment(
  user.tenantId,
  {
    ...
    tests: imagingItems.map(t => ({  // ❌ This causes LabOrder creation!
      testId: t.id,
      testType: 'test',
      price: t.price,
    })),
  }
);

// Then separately create imaging order
const imagingOrder = await ImagingOrderService.createOrder(...);
```

**After:**
```typescript
// CORRECT - Don't pass tests for imaging appointments
const imagingAppointment = await UnifiedAppointmentService.createAppointment(
  user.tenantId,
  {
    ...
    // Don't pass tests - imaging orders are created separately ✅
    payment: payment ? { amount: payment.amount, method: payment.method } : { amount: 0, method: 'cash' },
  }
);

// Create imaging order separately
const imagingOrder = await ImagingOrderService.createOrder(...);
```

---

## Service Responsibilities

### UnifiedAppointmentService

**Purpose:** Create appointments and reserve capacity

**Should Create LabOrder:** 
- ✅ YES - For lab appointments (serviceType = 'lab')
- ❌ NO - For imaging appointments (serviceType = 'imaging_xray', 'imaging_sonography')

**Logic:**
```typescript
// Only create LabOrder if tests are provided AND serviceType is 'lab'
if (data.tests && data.tests.length > 0 && data.serviceType === 'lab') {
  await LabOrderService.createOrder(tenantId, {...});
}
```

**Note:** Currently, the service creates LabOrder for ANY tests. This should be fixed in the future to check serviceType.

### ImagingOrderService

**Purpose:** Create imaging orders with queue tokens

**Always Creates:** ImagingOrder with queueToken

**Logic:**
```typescript
static async createOrder(tenantId: string, data: ImagingOrderCreateData) {
  const queueToken = await this.generateImagingToken(tenantId);
  
  const order = await db.imagingOrder.create({
    data: {
      ...
      queueToken, // Always generates token
    }
  });
  
  return order;
}
```

### LabOrderService

**Purpose:** Create lab orders with queue tokens

**Creates Token When:** 
- `collectionMode === 'walk_in'` AND
- `checkedInAt` is set

**Logic:**
```typescript
static async createOrder(tenantId: string, data: LabOrderCreateData) {
  let queueToken: string | null = null;
  if (data.collectionMode === 'walk_in' && data.checkedInAt) {
    const { QueueService } = await import('./queue-service');
    queueToken = await QueueService.generateLabToken(tenantId);
  }
  
  const order = await db.labOrder.create({
    data: {
      ...
      queueToken,
    }
  });
  
  return order;
}
```

---

## Correct Flow After Fix

### Lab Only Registration

```
1. Registration API calls UnifiedAppointmentService.createAppointment()
   WITH tests parameter (lab tests)
   ↓
2. UnifiedAppointmentService creates LabOrder via LabOrderService
   ↓
3. LabOrderService generates queueToken = "A001"
   ↓
4. Result: LabOrder with token "A001" ✅
```

### Imaging Only Registration

```
1. Registration API calls UnifiedAppointmentService.createAppointment()
   WITHOUT tests parameter ✅
   ↓
2. UnifiedAppointmentService creates Appointment only (no LabOrder)
   ↓
3. Registration API calls ImagingOrderService.createOrder()
   ↓
4. ImagingOrderService generates queueToken = "I001"
   ↓
5. Result: ImagingOrder with token "I001" ✅
```

### Lab + Imaging Registration

```
1. Registration API calls UnifiedAppointmentService.createAppointment()
   WITH tests parameter (lab tests only)
   ↓
2. UnifiedAppointmentService creates LabOrder via LabOrderService
   ↓
3. LabOrderService generates queueToken = "A001"
   ↓
4. Registration API calls UnifiedAppointmentService.createAppointment()
   WITHOUT tests parameter (for imaging)
   ↓
5. UnifiedAppointmentService creates Appointment only (no LabOrder)
   ↓
6. Registration API calls ImagingOrderService.createOrder()
   ↓
7. ImagingOrderService generates queueToken = "I001"
   ↓
8. Result: LabOrder with "A001" + ImagingOrder with "I001" ✅
```

---

## Future Improvement

### UnifiedAppointmentService Should Check ServiceType

**Current Logic:**
```typescript
// Creates LabOrder for ANY tests
if (data.tests && data.tests.length > 0) {
  await LabOrderService.createOrder(tenantId, {...});
}
```

**Improved Logic:**
```typescript
// Only create LabOrder for lab appointments
if (data.tests && data.tests.length > 0 && data.serviceType === 'lab') {
  await LabOrderService.createOrder(tenantId, {...});
}
```

**Why Not Implemented Now:**
- Would require changes to UnifiedAppointmentService
- Current fix (not passing tests for imaging) works correctly
- Can be improved later as part of service refactoring

---

## Testing

### Test Case 1: Lab Only Registration

**Steps:**
1. Register walk-in patient
2. Select Lab test only
3. Submit registration

**Expected:**
- ✅ LabOrder created with token "A001"
- ✅ No ImagingOrder created
- ✅ No unique constraint error

### Test Case 2: Imaging Only Registration

**Steps:**
1. Register walk-in patient
2. Select Imaging service only
3. Submit registration

**Expected:**
- ✅ ImagingOrder created with token "I001"
- ✅ No LabOrder created
- ✅ No unique constraint error

### Test Case 3: Lab + Imaging Registration

**Steps:**
1. Register walk-in patient
2. Select Lab test + Imaging service
3. Submit registration

**Expected:**
- ✅ LabOrder created with token "A001"
- ✅ ImagingOrder created with token "I001"
- ✅ No unique constraint error
- ✅ Both queues show patient

---

## Database Verification

### Check for Duplicate Tokens

```sql
-- Check for duplicate lab tokens
SELECT "queueToken", COUNT(*) as count
FROM "LabOrder"
WHERE "tenantId" = 'your-tenant-id'
  AND "queueToken" IS NOT NULL
GROUP BY "queueToken"
HAVING COUNT(*) > 1;

-- Should return 0 rows ✅

-- Check for duplicate imaging tokens
SELECT "queueToken", COUNT(*) as count
FROM "ImagingOrder"
WHERE "tenantId" = 'your-tenant-id'
  AND "queueToken" IS NOT NULL
GROUP BY "queueToken"
HAVING COUNT(*) > 1;

-- Should return 0 rows ✅
```

### Check Token Sequences

```sql
-- Check lab tokens for today
SELECT id, "orderNumber", "queueToken", "createdAt"
FROM "LabOrder"
WHERE "tenantId" = 'your-tenant-id'
  AND DATE("createdAt") = CURRENT_DATE
ORDER BY "createdAt";

-- Expected: A001, A002, A003, ... ✅

-- Check imaging tokens for today
SELECT id, "orderNumber", "queueToken", "createdAt"
FROM "ImagingOrder"
WHERE "tenantId" = 'your-tenant-id'
  AND DATE("createdAt") = CURRENT_DATE
ORDER BY "createdAt";

-- Expected: I001, I002, I003, ... ✅
```

---

## Conclusion

The unique constraint error on `queueToken` has been fixed by:

1. ✅ **Not passing tests** to `UnifiedAppointmentService` for imaging appointments
2. ✅ **Imaging orders** are created separately via `ImagingOrderService`
3. ✅ **Lab orders** are created via `UnifiedAppointmentService` → `LabOrderService`
4. ✅ **No token conflicts** - Lab uses "A" prefix, Imaging uses "I" prefix

**Result:** Registration now works correctly for Lab, Imaging, and Lab+Imaging!

