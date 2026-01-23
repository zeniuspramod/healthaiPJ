# Verification Queue and Report Review - Test Grouping Fix

## Issues Fixed

### Issue 1: Verification Queue Showing All Parameters

**Problem**: The verification queue table was showing all test parameters in the "Tests" column instead of just unique test/package names.

**Example**:

- Before: "Hematocrit, Hemoglobin, WBC Count, RBC Count, ..." (all parameters)
- After: "Complete Blood Count" (just the test name)

**Root Cause**: The API was mapping all result items to test names without deduplication.

**Fix**: Updated `verification-queue/route.ts` to use `Array.from(new Set(...))` to get unique test names only.

```typescript
// Get unique test names (not parameters)
const uniqueTestNames = Array.from(
  new Set(report.items?.map((item) => item.testName) || []),
);
```

### Issue 2: Report Review Creating Page Per Parameter

**Problem**: The report review dialog was creating a separate page for each parameter instead of grouping all parameters of a test together on one page.

**Example**:

- Before: Page 1: "Hematocrit", Page 2: "Hemoglobin", Page 3: "WBC Count", etc.
- After: Page 1: "Complete Blood Count" with all parameters (Hematocrit, Hemoglobin, WBC Count, etc.)

**Root Cause**:

1. The result entry modal was sending `testName: test.parameterName` instead of the actual test name
2. This caused each parameter to be stored with its parameter name as the test name
3. The report review dialog couldn't group them properly

**Fix Applied**:

1. **Result Entry Modal** (`result-entry-modal.tsx`):
   - Changed to send correct structure:
     - `testName`: Parent test/package name (e.g., "Complete Blood Count")
     - `parameter`: Actual parameter name (e.g., "Hematocrit")

```typescript
const resultsArray = tests.map((test) => ({
  testName: test.testName, // Parent test/package name
  parameter: test.parameterName || test.name, // Actual parameter name
  value: results[test.id],
  unit: test.unit,
  referenceRange: test.referenceRange,
  isCritical: isCritical(test, results[test.id]),
}));
```

2. **Report Review Dialog** (`report-review-dialog.tsx`):
   - Changed grouping logic to group by `testName` instead of `testId`
   - Fixed all references from `testIds` to `testNames`
   - Removed dependency on `testNamesMap` since we're now grouping by the actual test name

```typescript
// Group items by testName (since testId might be empty)
const groupedItems = useMemo(() => {
  if (!data?.report?.items) return {};
  const groups: Record<string, any[]> = {};
  data.report.items.forEach((item: any) => {
    // Group by testName
    const key = item.testName || "Unknown Test";
    if (!groups[key]) groups[key] = [];
    groups[key].push(item);
  });
  return groups;
}, [data]);
```

## Data Flow

### Correct Data Structure

1. **Work Queue** extracts parameters:

```typescript
{
  testName: "Complete Blood Count",  // Parent test/package
  parameterName: "Hematocrit",       // Actual parameter
  unit: "%",
  referenceRange: "15 - 60 %"
}
```

2. **Result Entry Modal** submits:

```typescript
{
  testName: "Complete Blood Count",  // Parent test/package
  parameter: "Hematocrit",           // Actual parameter
  value: "45",
  unit: "%",
  referenceRange: "15 - 60 %"
}
```

3. **Database** stores:

```typescript
LabResultItem {
  testName: "Complete Blood Count",  // For grouping
  parameter: "Hematocrit",           // For display
  value: "45",
  unit: "%",
  normalRange: "15 - 60 %"
}
```

4. **Report Review** groups by `testName` and displays all parameters together.

## Files Modified

1. `apps/diagnostic-center/app/api/results/verification-queue/route.ts`
   - Added deduplication of test names using `Array.from(new Set(...))`

2. `apps/diagnostic-center/components/technician/result-entry-modal.tsx`
   - Fixed `handleSubmit` to send correct `testName` and `parameter` fields

3. `apps/diagnostic-center/components/results/report-review-dialog.tsx`
   - Changed grouping from `testId` to `testName`
   - Fixed all references from `testIds` to `testNames`
   - Removed dependency on `testNamesMap`

## Testing Recommendations

1. **Verification Queue**:
   - Create an order with a package (e.g., Complete Blood Count)
   - Enter results for all parameters
   - Check verification queue - should show "Complete Blood Count" once, not all parameters

2. **Report Review**:
   - Open a report with multiple tests
   - Verify that each test shows on one page with all its parameters
   - Verify pagination shows "Test 1 of N" not "Parameter 1 of N"
   - Verify test name appears in progress indicator

3. **Simple Tests**:
   - Test with a simple test (no parameters, like ESR)
   - Should show one page with one parameter

## Related Issues

- This fix complements the earlier fix for the result entry modal where test/package names weren't showing
- Both fixes ensure consistent data structure throughout the result entry and verification workflow
