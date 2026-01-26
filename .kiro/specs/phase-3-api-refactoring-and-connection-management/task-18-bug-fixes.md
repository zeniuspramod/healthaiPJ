# Package API Bug Fixes

## Issues Identified

### Issue 1: NaN Price Display in Frontend

**Symptom:** When editing a package, the price shows as "NaN"

**Root Cause:**
When loading an existing package for editing, the form was creating test objects with `mrp: 0`:

```typescript
const pkgTests = pkg.tests.map((t) => ({
  id: t.testId,
  code: "",
  name: t.test.name,
  category: "",
  mrp: 0, // ❌ This causes NaN in calculations
}));
```

This caused the `individualPrice` calculation to return 0, leading to NaN in the discount percentage calculation.

**Fix:**
Fetch the full test details from the API to get the actual MRP values:

```typescript
const fetchPackageTests = async (packageId: string) => {
  try {
    const testsRes = await fetch("/api/tests");
    if (testsRes.ok) {
      const allTests = await testsRes.json();
      const pkgTestIds = pkg?.tests.map((t) => t.testId) || [];
      const pkgTests = allTests.filter((test: LabTest) =>
        pkgTestIds.includes(test.id),
      );
      setSelectedTests(pkgTests); // ✅ Now has correct MRP values
    }
  } catch (error) {
    console.error("Failed to fetch package tests", error);
  }
};
```

---

### Issue 2: Prisma Validation Error on Update

**Symptom:**

```
Error [PrismaClientValidationError]: Invalid `prisma.testPackage.update()` invocation:
Unknown argument `testIds`. Did you mean `tests`?
```

**Root Cause:**
The `updatePackage` service method was spreading the entire input object, which included `testIds`. Prisma doesn't accept `testIds` as a direct field - it needs to be transformed into a nested `tests` relation.

```typescript
// ❌ Before - spreads testIds which Prisma doesn't accept
data: {
    ...input,  // This includes testIds
    ...pricingUpdate,
    tests: { create: [...] }
}
```

**Fix:**
Destructure to remove `testIds` before spreading:

```typescript
// ✅ After - removes testIds before spreading
const { testIds: _, ...updateData } = input

data: {
    ...updateData,  // No testIds here
    ...pricingUpdate,
    tests: { create: [...] }
}
```

---

### Issue 3: Frontend Sending Calculated Fields

**Symptom:** Frontend was sending `individualPrice` and `discountPercent` to the backend

**Root Cause:**
The form was spreading all formData and adding calculated fields:

```typescript
// ❌ Before
const payload = {
  ...formData, // Includes mrp, b2bPrice, etc.
  individualPrice, // Backend should calculate this
  discountPercent, // Backend should calculate this
  testIds: selectedTests.map((t) => t.id),
};
```

**Fix:**
Only send the fields the backend expects, let backend calculate pricing:

```typescript
// ✅ After
const calculatedDiscountPercent =
  individualPrice > 0
    ? ((individualPrice - formData.mrp) / individualPrice) * 100
    : 0;

const payload = {
  code: formData.code,
  name: formData.name,
  category: formData.category || "General",
  description: formData.description,
  discountPercent: calculatedDiscountPercent,
  isActive: formData.isActive,
  isCorporate: formData.isCorporate,
  b2bPrice: formData.b2bPrice || undefined,
  testIds: selectedTests.map((t) => t.id),
};
```

---

## Files Modified

### 1. Backend Service

**File:** `packages/services/src/diagnostic/package-service.ts`

**Change:** Fixed `updatePackage` method to exclude `testIds` from spread

```typescript
// Remove testIds before spreading to avoid Prisma error
const { testIds: _, ...updateData } = input

data: {
    ...updateData,
    ...pricingUpdate,
    ...(input.testIds && {
        tests: {
            create: input.testIds.map(testId => ({ testId }))
        }
    })
}
```

### 2. Frontend Form Component

**File:** `apps/diagnostic-center/components/packages/package-form-dialog.tsx`

**Changes:**

1. **Added `fetchPackageTests` function** to load full test details with MRP values
2. **Updated `useEffect`** to call `fetchPackageTests` when editing
3. **Fixed `handleSubmit`** to only send necessary fields and calculate discount

---

## Testing Verification

### Test 1: Create Package

**Steps:**

1. Click "Create Package"
2. Fill in code, name, category
3. Search and add tests
4. Observe price calculation
5. Set package MRP
6. Click Create

**Expected:**

- ✅ Individual price shows correct sum of test MRPs
- ✅ Discount percentage calculates correctly
- ✅ Package created successfully
- ✅ No NaN values

### Test 2: Edit Package

**Steps:**

1. Click edit on existing package
2. Observe loaded data
3. Modify name or category
4. Click Update

**Expected:**

- ✅ Tests load with correct MRP values
- ✅ Individual price shows correctly (not NaN)
- ✅ Discount percentage shows correctly
- ✅ Package updates successfully
- ✅ No Prisma validation errors

### Test 3: Edit Package Tests

**Steps:**

1. Click edit on existing package
2. Remove a test
3. Add a different test
4. Observe price recalculation
5. Click Update

**Expected:**

- ✅ Individual price recalculates correctly
- ✅ Discount percentage updates
- ✅ Package updates with new tests
- ✅ Old test associations removed
- ✅ New test associations created

---

## Root Cause Analysis

### Why These Issues Occurred

1. **NaN Issue:** The form was creating incomplete test objects without MRP values when editing. This is a common pattern issue where edit mode needs to fetch full data, not just IDs.

2. **Prisma Error:** The service method was too generic in spreading input, not accounting for fields that need transformation (testIds → tests relation).

3. **Calculated Fields:** The frontend was sending fields that the backend should calculate, creating a mismatch in responsibility.

### Prevention

1. **Always fetch full data for edit mode** - Don't create partial objects
2. **Be explicit with Prisma updates** - Don't spread inputs that contain relation fields
3. **Clear API contracts** - Backend calculates pricing, frontend only sends user input
4. **Type safety** - Use TypeScript interfaces to enforce correct payloads

---

## Impact

### Before Fixes

- ❌ Cannot edit packages (Prisma error)
- ❌ Price shows as NaN when editing
- ❌ Confusing user experience
- ❌ Data integrity issues

### After Fixes

- ✅ Can create packages successfully
- ✅ Can edit packages successfully
- ✅ Prices calculate correctly
- ✅ Clean user experience
- ✅ Data integrity maintained

---

## Additional Notes

### Backend Pricing Calculation

The backend automatically calculates:

- `individualPrice` = sum of all test MRPs
- `mrp` = individualPrice \* (1 - discountPercent / 100)
- `discountedPrice` = mrp

The frontend only needs to send:

- `testIds` - which tests to include
- `discountPercent` - what discount to apply (calculated from user's MRP input)

### Soft Delete Behavior

The DELETE endpoint performs soft delete (sets `isActive: false`), so deleted packages:

- Still exist in database
- Can be reactivated
- Preserve historical data
- Don't appear in active listings

---

## Verification Checklist

- [x] NaN issue fixed
- [x] Prisma validation error fixed
- [x] Frontend sends correct payload
- [x] Backend calculates pricing correctly
- [x] Create package works
- [x] Edit package works
- [x] Update tests works
- [x] Delete package works
- [x] No TypeScript errors
- [x] No runtime errors

---

## Summary

Fixed three critical bugs in the package management system:

1. **NaN price display** - Now fetches full test details with MRP values
2. **Prisma validation error** - Properly excludes testIds from spread
3. **Payload mismatch** - Frontend sends only necessary fields

All CRUD operations now work correctly with proper pricing calculations and data integrity.
