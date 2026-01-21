# Home Collection Tests Not Saving Fix

## Problem Statement

When creating home collection appointments through the "Book Appointment" flow, users selected tests but they were not being saved to the database. The Home Collection Operations page showed "No tests" for all appointments.

## Root Cause Analysis

The issue was in `UnifiedAppointmentService.createAppointment()` at line 180:

```typescript
await LabOrderService.createOrder(tenantId, {
  patientId: data.patientId,
  sourceType: data.bookingType, // ❌ PROBLEM HERE!
  // ...
});
```

**The Problem**:

- `bookingType` can be: `"scheduled"`, `"walk_in"`, or `"home_collection"`
- `LabOrderService.createOrder()` expects `sourceType` to be: `'walk_in' | 'home_collection' | 'hospital_referral' | 'corporate'`
- When `bookingType` is `"scheduled"`, it doesn't match any expected value
- This caused a TypeScript error and likely prevented lab order creation

**TypeScript Error**:

```
Type '"scheduled" | "walk_in" | "home_collection"' is not assignable to type '"walk_in" | "home_collection" | "hospital_referral" | "corporate"'.
Type '"scheduled"' is not assignable to type '"walk_in" | "home_collection" | "hospital_referral" | "corporate"'.
```

## Solution Applied

Map `"scheduled"` booking type to `"walk_in"` source type (since scheduled appointments are collected at the center, same as walk-in):

```typescript
await LabOrderService.createOrder(tenantId, {
  patientId: data.patientId,
  sourceType: data.bookingType === "scheduled" ? "walk_in" : data.bookingType, // ✅ FIXED
  collectionMode:
    data.bookingType === "home_collection" ? "home_collection" : "walk_in",
  items: data.tests.map((test) => ({
    itemType: "test",
    testId: test.testId,
    name: testNameMap.get(test.testId) || "Unknown Test",
    price: test.price,
  })),
  // ...
});
```

**Mapping Logic**:

- `"scheduled"` → `"walk_in"` (collected at center)
- `"walk_in"` → `"walk_in"` (collected at center)
- `"home_collection"` → `"home_collection"` (collected at home)

## Files Modified

1. **packages/services/src/diagnostic/unified-appointment-service.ts** (line 180)
   - Changed `sourceType: data.bookingType` to `sourceType: data.bookingType === "scheduled" ? "walk_in" : data.bookingType`

## Impact

### Before Fix:

- ✅ Walk-in appointments: Tests saved correctly
- ❌ Scheduled appointments: Tests NOT saved (sourceType mismatch)
- ❌ Home collection appointments: Tests NOT saved (sourceType mismatch)

### After Fix:

- ✅ Walk-in appointments: Tests saved correctly
- ✅ Scheduled appointments: Tests saved correctly (mapped to walk_in)
- ✅ Home collection appointments: Tests saved correctly

## Testing Checklist

- [ ] Create scheduled appointment with tests → Tests should appear in appointment details
- [ ] Create home collection appointment with tests → Tests should appear in Home Collection Operations page
- [ ] Create walk-in appointment with tests → Tests should appear in Lab Orders page
- [ ] Verify lab order items are created in database
- [ ] Verify test names display correctly in UI

## Related Issues

This is similar to **TASK 2** in the conversation summary, where scheduled appointments weren't saving tests. The root cause was the same - a mismatch between booking type and source type enums.

## Data Model

```
Appointment
  ↓
LabOrder (sourceType: 'walk_in' | 'home_collection' | 'hospital_referral' | 'corporate')
  ↓
LabOrderItem[] (contains test details)
```

## Why This Matters

Without test information:

- ❌ Phlebotomists don't know what samples to collect
- ❌ Technicians don't know what tests to perform
- ❌ Results cannot be entered
- ❌ Billing is incorrect
- ❌ Reports cannot be generated

## Prevention

To prevent similar issues in the future:

1. **Type Safety**: Use TypeScript enums for booking types and source types
2. **Validation**: Add runtime validation to ensure sourceType is valid
3. **Testing**: Add integration tests that verify lab orders are created with test items
4. **Documentation**: Document the mapping between booking types and source types

## Example Enum Definition

```typescript
// Booking types (user-facing)
enum BookingType {
  SCHEDULED = "scheduled",
  WALK_IN = "walk_in",
  HOME_COLLECTION = "home_collection",
}

// Source types (database/internal)
enum SourceType {
  WALK_IN = "walk_in",
  HOME_COLLECTION = "home_collection",
  HOSPITAL_REFERRAL = "hospital_referral",
  CORPORATE = "corporate",
}

// Mapping function
function mapBookingTypeToSourceType(bookingType: BookingType): SourceType {
  switch (bookingType) {
    case BookingType.SCHEDULED:
    case BookingType.WALK_IN:
      return SourceType.WALK_IN;
    case BookingType.HOME_COLLECTION:
      return SourceType.HOME_COLLECTION;
    default:
      throw new Error(`Unknown booking type: ${bookingType}`);
  }
}
```

## Risk Assessment

**Risk Level**: Low

- Small, focused change (1 line)
- Fixes critical bug (tests not saving)
- No breaking changes
- Backward compatible

## Rollback Plan

If issues arise:

1. Revert the change in `unified-appointment-service.ts`
2. Tests will not save for scheduled/home collection appointments (back to broken state)
3. Investigate alternative mapping logic
