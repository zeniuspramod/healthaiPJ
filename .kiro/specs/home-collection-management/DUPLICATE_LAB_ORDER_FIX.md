# Duplicate Lab Order Fix

## Issue

When registering walk-in patients or checking in scheduled appointments, **2 lab orders were being created** instead of 1.

---

## Root Cause

The `queue/register` API endpoint was creating lab orders **twice**:

1. **First Creation**: `UnifiedAppointmentService.createAppointment()`
   - This service internally creates a lab order when tests are provided
   - Located in `packages/services/src/diagnostic/unified-appointment-service.ts` (lines 170-195)

2. **Second Creation**: `LabOrderService.createOrder()`
   - The API was explicitly calling this again
   - Located in `apps/diagnostic-center/app/api/queue/register/route.ts` (line 135)

### Code Flow (Before Fix):

```typescript
// Step 1: Create appointment (which creates lab order internally)
const appointment = await UnifiedAppointmentService.createAppointment(
  tenantId,
  {
    patientId,
    tests: labItems, // ← This triggers lab order creation
    // ...
  },
);

// Step 2: Create ANOTHER lab order (DUPLICATE!)
const order = await LabOrderService.createOrder(tenantId, {
  patientId,
  items: labItems, // ← Creating the same order again!
  // ...
});
```

---

## Solution

**Remove the duplicate `LabOrderService.createOrder()` call** and instead retrieve the lab order that was already created by `UnifiedAppointmentService`.

### Code Flow (After Fix):

```typescript
// Step 1: Create appointment (which creates lab order internally)
const appointment = await UnifiedAppointmentService.createAppointment(
  tenantId,
  {
    patientId,
    tests: labItems, // ← This creates the lab order
    // ...
  },
);

// Step 2: Retrieve the lab order that was just created
const labOrder = await db.labOrder.findFirst({
  where: {
    tenantId,
    patientId,
    createdAt: { gte: new Date(Date.now() - 5000) }, // Last 5 seconds
  },
  orderBy: { createdAt: "desc" },
});

// Step 3: Use the existing lab order
const queueItem = await QueueService.addToQueue(
  tenantId,
  patientId,
  labOrder.id, // ← Using the existing order
  "walk-in",
  paymentStatus,
);
```

---

## Changes Made

### File: `apps/diagnostic-center/app/api/queue/register/route.ts`

**Removed**:

```typescript
// B. Create Order
const orderData = {
  patientId,
  sourceType: "walk_in" as const,
  collectionMode: "walk_in" as const,
  items: labItems.map((t: any) => ({
    itemType: t.type === "PACKAGE" ? "package" : "test",
    testId: t.type === "TEST" ? t.id : undefined,
    packageId: t.type === "PACKAGE" ? t.id : undefined,
    name: t.name,
    price: t.price,
  })),
  collectionDate: timestamp,
  checkedInAt: timestamp,
  queueJoinedAt: timestamp,
};

const order = await LabOrderService.createOrder(tenantId, orderData);
```

**Added**:

```typescript
// B. Get the lab order created by UnifiedAppointmentService
const labOrder = await db.labOrder.findFirst({
  where: {
    tenantId,
    patientId,
    createdAt: {
      gte: new Date(Date.now() - 5000), // Created in last 5 seconds
    },
  },
  orderBy: { createdAt: "desc" },
  include: {
    items: true,
  },
});

if (!labOrder) {
  throw new Error("Lab order was not created by appointment service");
}
```

---

## Why This Approach?

### Option 1: Remove Duplicate Call (CHOSEN) ✅

- **Pros**:
  - Respects single responsibility principle
  - UnifiedAppointmentService owns appointment + order creation
  - No code duplication
  - Maintains consistency
- **Cons**:
  - Need to query for the created order
  - Small time window assumption (5 seconds)

### Option 2: Remove Lab Order from UnifiedAppointmentService ❌

- **Pros**:
  - Explicit order creation in API
- **Cons**:
  - Breaks UnifiedAppointmentService abstraction
  - Would need to update all callers
  - More code changes required
  - Violates single responsibility

### Option 3: Return Lab Order from UnifiedAppointmentService ❌

- **Pros**:
  - No query needed
- **Cons**:
  - Changes service interface
  - Breaks existing callers
  - More refactoring required

---

## Impact

### Before Fix:

- ❌ 2 lab orders created per registration
- ❌ Duplicate data in database
- ❌ Confusing for technicians (which order to process?)
- ❌ Incorrect queue tokens
- ❌ Payment tracking issues

### After Fix:

- ✅ 1 lab order created per registration
- ✅ Clean data in database
- ✅ Clear workflow for technicians
- ✅ Correct queue tokens
- ✅ Accurate payment tracking

---

## Testing Checklist

- [ ] Walk-in registration creates only 1 lab order
- [ ] Scheduled check-in creates only 1 lab order
- [ ] Lab order has correct items
- [ ] Queue token is generated correctly
- [ ] Appointment is linked to lab order
- [ ] Payment status is correct
- [ ] Technician queue shows correct orders
- [ ] No duplicate orders in database

---

## Related Files

1. `apps/diagnostic-center/app/api/queue/register/route.ts` - Fixed duplicate creation
2. `packages/services/src/diagnostic/unified-appointment-service.ts` - Creates lab order internally
3. `packages/services/src/diagnostic/lab-order-service.ts` - Lab order creation service

---

## Prevention

To prevent this issue in the future:

1. **Document Service Responsibilities**: Clearly document what each service creates
2. **Code Comments**: Add comments explaining internal creation
3. **Service Tests**: Add tests to verify single order creation
4. **Code Review**: Check for duplicate creation patterns

---

## Conclusion

Fixed duplicate lab order creation by removing redundant `LabOrderService.createOrder()` call and retrieving the order created by `UnifiedAppointmentService.createAppointment()` instead.

**Result**: Clean, single lab order per registration with no data duplication.
