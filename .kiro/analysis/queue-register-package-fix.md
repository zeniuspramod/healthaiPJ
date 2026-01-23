# Queue Register API - Package Handling Fix

## Issues Fixed

### Issue 1: Address Field Validation

**Error**: `Expected string, received null` for `patient.address` field

**Root Cause**: The Zod schema defined `address: z.string().optional()` which only accepts `undefined`, not `null`.

**Fix**: Changed to `address: z.string().nullable().optional()` to accept both `null` and `undefined`.

**File**: `apps/diagnostic-center/app/api/queue/register/route.ts`

### Issue 2: Foreign Key Constraint Violation for Packages

**Error**: `Foreign key constraint violated: lab_order_items_testId_fkey (index)`

**Root Cause**:

1. When registering a walk-in with a package (e.g., "Comprehensive Health Checkup"), the API was passing `testType: "PACKAGE"` and the package ID
2. `UnifiedAppointmentService.createAppointment()` was hardcoding `itemType: "test"` for all items
3. It was trying to look up the package ID in the `labTest` table (which failed)
4. It created an order item with `testId: <packageId>` which violated the foreign key constraint because the package ID doesn't exist in the `lab_tests` table

**Fix**: Updated `UnifiedAppointmentService` to:

1. Separate tests and packages based on `testType`
2. Look up tests in `labTest` table and packages in `testPackage` table
3. Create order items with correct `itemType` and either `testId` or `packageId`

**Code Changes**:

```typescript
// Before (WRONG):
const testIds = data.tests.map((t) => t.testId);
const labTests = await db.labTest.findMany({
  where: { id: { in: testIds }, tenantId },
  select: { id: true, name: true },
});

items: data.tests.map((test) => ({
  itemType: "test",  // HARDCODED - WRONG FOR PACKAGES
  testId: test.testId,  // WRONG FOR PACKAGES
  name: testNameMap.get(test.testId) || "Unknown Test",
  price: test.price,
}))

// After (CORRECT):
const testItems = data.tests.filter(t => t.testType === 'test');
const packageItems = data.tests.filter(t => t.testType === 'package');

const labTests = testIds.length > 0 ? await db.labTest.findMany({...}) : [];
const testPackages = packageIds.length > 0 ? await db.testPackage.findMany({...}) : [];

items: data.tests.map((test) => {
  if (test.testType === 'package') {
    return {
      itemType: "package",
      packageId: test.testId,  // CORRECT - uses packageId
      name: packageNameMap.get(test.testId) || "Unknown Package",
      price: test.price,
    };
  } else {
    return {
      itemType: "test",
      testId: test.testId,
      name: testNameMap.get(test.testId) || "Unknown Test",
      price: test.price,
    };
  }
})
```

**File**: `packages/services/src/diagnostic/unified-appointment-service.ts`

## Database Schema Context

### LabOrderItem Model

```prisma
model LabOrderItem {
  id         String  @id @default(cuid())
  orderId    String
  itemType   String  // "test" or "package"
  testId     String? // Foreign key to LabTest
  packageId  String? // Foreign key to TestPackage
  name       String
  price      Float

  order      LabOrder     @relation(...)
  test       LabTest?     @relation(...) // Foreign key constraint
  package    TestPackage? @relation(...)
}
```

The foreign key constraint `lab_order_items_testId_fkey` requires that if `testId` is set, it must reference a valid record in the `lab_tests` table. When we were setting `testId` to a package ID, this constraint was violated.

## Data Flow

### Correct Flow for Package Registration

1. **Frontend** sends:

```json
{
  "tests": [
    {
      "id": "cmkkryxx0009myxnvbkfhfcl1",
      "type": "PACKAGE",
      "name": "Comprehensive Health Checkup",
      "price": 3500
    }
  ]
}
```

2. **API** transforms to:

```typescript
{
  tests: [
    {
      testId: "cmkkryxx0009myxnvbkfhfcl1",
      testType: "package",
      price: 3500,
    },
  ];
}
```

3. **UnifiedAppointmentService** looks up in `testPackage` table and creates:

```typescript
{
  itemType: "package",
  packageId: "cmkkryxx0009myxnvbkfhfcl1",
  name: "Comprehensive Health Checkup",
  price: 3500
}
```

4. **LabOrderService** creates order item with:

```typescript
{
  itemType: "package",
  packageId: "cmkkryxx0009myxnvbkfhfcl1",  // Correct field
  testId: undefined,  // Not set - no FK violation
  name: "Comprehensive Health Checkup",
  price: 3500
}
```

## Files Modified

1. `apps/diagnostic-center/app/api/queue/register/route.ts`
   - Fixed `address` field validation to accept `null`

2. `packages/services/src/diagnostic/unified-appointment-service.ts`
   - Added logic to separate tests and packages
   - Added lookup for packages in `testPackage` table
   - Fixed order item creation to use correct `itemType` and ID field

## Testing Recommendations

1. **Test with Package**:
   - Register a walk-in with a package (e.g., "Comprehensive Health Checkup")
   - Verify order is created successfully
   - Verify order item has `itemType: "package"` and `packageId` set

2. **Test with Individual Test**:
   - Register a walk-in with an individual test
   - Verify order is created successfully
   - Verify order item has `itemType: "test"` and `testId` set

3. **Test with Mixed Items**:
   - Register a walk-in with both packages and individual tests
   - Verify all items are created correctly with appropriate types

4. **Test with Null Address**:
   - Register a patient with `address: null`
   - Verify validation passes

## Related Issues

- This fix is part of the queue token generation fixes
- Complements the earlier fix for unique queue tokens per day
- Ensures proper data structure for lab orders with packages
