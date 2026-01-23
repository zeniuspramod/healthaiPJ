# Results Entry Modal - Test/Package Name Display Fix

## Issue

The results entry modal was only showing parameter names (e.g., "Hematocrit") without the parent test/package name (e.g., "Complete Blood Count"). For simple tests without parameters, no input fields were showing at all.

## Root Cause

When extracting parameters from order items in `work-queue.tsx`, the logic wasn't properly handling:

1. **Packages**: Parameters from multiple tests within a package
2. **Tests with parameters**: Tests that have multiple parameters (like CBC)
3. **Simple tests**: Tests without a parameters array (the test itself is the parameter)

The previous implementation tried to handle all cases with a single logic path, which caused:

- Loss of parent test/package context
- Missing input fields for simple tests
- Inconsistent data structure passed to the modal

## Solution Implemented

### 1. Fixed Parameter Extraction in `work-queue.tsx`

Changed from a generic approach to explicit handling of each case:

```typescript
const allParameters = (order.items || []).flatMap((item: any) => {
  // Handle package items
  if (item.package) {
    const packageName = item.package.name || "Unknown Package";
    const params = item.package.parameters || [];

    return params.map((param: any) => ({
      ...param,
      testName: packageName, // Package name
      parameterName: param.name, // Parameter name
    }));
  }

  // Handle test items
  if (item.test) {
    const testName = item.test.name || "Unknown Test";
    const params = item.test.parameters || [];

    if (params.length > 0) {
      // Test with multiple parameters
      return params.map((param: any) => ({
        ...param,
        testName: testName, // Test name
        parameterName: param.name, // Parameter name
      }));
    } else {
      // Simple test - the test itself is the parameter
      return [
        {
          id: item.test.id || item.id,
          testName: testName,
          parameterName: testName, // For simple tests, parameter name = test name
          name: testName,
          unit: item.test.unit || "",
          referenceRange:
            item.test.referenceRange || item.test.normalRange || "",
          criticalMin: item.test.criticalValueMin,
          criticalMax: item.test.criticalValueMax,
        },
      ];
    }
  }

  // Fallback for unknown item types
  return [];
});
```

### 2. Enhanced Modal Display in `result-entry-modal.tsx`

Updated the modal to:

- Show parameter name as the label
- Display test/package name in the progress indicator
- Handle missing reference ranges gracefully
- Handle missing units gracefully

```typescript
<Label>
  {param.parameterName || param.name || param.testName}
</Label>
<p className="text-xs text-muted-foreground">
  Reference: {param.referenceRange || 'N/A'}
  {param.unit && ` ${param.unit}`}
</p>
```

## Data Structure

### TestParameter Interface

```typescript
interface TestParameter {
  id: string;
  testName: string; // Parent test/package name (e.g., "Complete Blood Count")
  parameterName?: string; // Actual parameter name (e.g., "Hematocrit")
  name?: string; // Fallback parameter name
  unit: string;
  referenceRange: string;
  criticalMin?: number;
  criticalMax?: number;
}
```

## Test Cases Covered

### 1. Package with Multiple Tests

- **Example**: "Complete Blood Count" package
- **Display**:
  - Progress: "Complete Blood Count"
  - Parameters: "Hematocrit", "Hemoglobin", "WBC Count", etc.

### 2. Test with Multiple Parameters

- **Example**: "Lipid Profile" test
- **Display**:
  - Progress: "Lipid Profile"
  - Parameters: "Total Cholesterol", "HDL", "LDL", "Triglycerides"

### 3. Simple Test (No Parameters)

- **Example**: "Erythrocyte Sedimentation Rate"
- **Display**:
  - Progress: "Erythrocyte Sedimentation Rate"
  - Parameters: "Erythrocyte Sedimentation Rate" (single input field)

## Files Modified

1. `apps/diagnostic-center/components/technician/work-queue.tsx`
   - Fixed parameter extraction logic
   - Added explicit handling for packages, tests with parameters, and simple tests

2. `apps/diagnostic-center/components/technician/result-entry-modal.tsx`
   - Enhanced display to handle missing reference ranges
   - Enhanced display to handle missing units
   - Improved label display logic

## Testing Recommendations

1. Test with a package order (e.g., Complete Blood Count)
2. Test with a simple test order (e.g., ESR)
3. Test with a test that has multiple parameters
4. Verify that the progress indicator shows the correct test/package name
5. Verify that parameter names are displayed correctly
6. Verify that reference ranges are displayed (or "N/A" if missing)

## Related Issues

- Previously, the modal showed "Required" error because the API expected `parameter` field
- This was fixed by making `parameter` optional in the API validation schema
- The API now defaults `parameter` to `testName` if not provided
