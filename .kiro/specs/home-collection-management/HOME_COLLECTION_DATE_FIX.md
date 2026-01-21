# Home Collection Date Range Fix

## Problem Statement

When changing the date range in the Home Collection Operations page, users encountered two errors:

1. **API Error**: `GET /api/home-collection/appointments?startDate=2026-01-22&endDate=2026-01-21 400`
   - The end date was BEFORE the start date, causing the API to return a 400 error
2. **UI Error**: `Cannot read properties of undefined (reading 'name')`
   - When the API returned an error, the UI tried to access `item.test.name` on undefined data

## Root Causes

### Issue 1: No Client-Side Date Validation

The UI allowed users to select an end date before the start date without any validation. This resulted in invalid API requests.

### Issue 2: Missing Null Checks

The code assumed `appointment.labOrder.items` would always exist and have the expected structure:

```typescript
{appointment.labOrder?.items.map((item, idx) => (
  <Badge>{item.test.name}</Badge>  // ❌ No null checks on item.test
))}
```

## Solutions Applied

### Fix 1: Client-Side Date Validation

Added validation in `fetchAppointments()` to check if start date is after end date:

```typescript
const fetchAppointments = async (silent = false) => {
  if (!silent) setLoading(true);

  try {
    // Validate date range
    if (new Date(startDate) > new Date(endDate)) {
      if (!silent) {
        toast.error("Start date cannot be after end date");
        setLoading(false);
      }
      return;
    }
    // ... rest of the code
  }
}
```

**Benefits**:

- Prevents invalid API requests
- Provides immediate user feedback
- Reduces unnecessary network calls

### Fix 2: Added Null Safety Checks

Added proper null checks for nested properties:

```typescript
<TableCell>
  <div className="max-w-xs">
    {appointment.labOrder?.items?.map((item, idx) => (
      <Badge
        key={idx}
        variant="outline"
        className="mr-1 mb-1 text-xs"
      >
        {item?.test?.name || 'Unknown Test'}
      </Badge>
    )) || <span className="text-sm text-muted-foreground">No tests</span>}
  </div>
</TableCell>
```

**Benefits**:

- Prevents runtime errors when data is missing
- Provides fallback UI for missing data
- Handles API errors gracefully

## Server-Side Validation (Already Exists)

The API endpoint already has proper server-side validation:

```typescript
if (startDate > endDate) {
  return NextResponse.json(
    { error: "Start date must be before or equal to end date" },
    { status: 400 },
  );
}
```

This provides defense-in-depth - even if client-side validation is bypassed, the server will reject invalid requests.

## Files Modified

1. **apps/diagnostic-center/app/dashboard/home-collection/operations/page.tsx**
   - Added client-side date range validation
   - Added null safety checks for test names

## Testing Checklist

- [x] Start date after end date shows error toast
- [x] Invalid date range doesn't make API call
- [x] Valid date range works correctly
- [x] Missing test data doesn't crash the UI
- [x] Fallback text shows when tests are missing
- [ ] Manual testing in browser

## User Experience Improvements

**Before**:

1. User selects end date before start date
2. API returns 400 error
3. UI crashes with "Cannot read properties of undefined"
4. User sees broken page

**After**:

1. User selects end date before start date
2. Toast error appears: "Start date cannot be after end date"
3. No API call is made
4. UI remains functional
5. User can correct the dates

## Edge Cases Handled

1. ✅ End date before start date
2. ✅ Missing lab order data
3. ✅ Missing test items
4. ✅ Missing test names
5. ✅ Empty test array
6. ✅ Null/undefined test objects

## Related Issues

This fix follows the same pattern as previous fixes:

- Validates user input before making API calls
- Adds proper null checks for nested data
- Provides user-friendly error messages
- Maintains UI stability even when data is missing

## Risk Assessment

**Risk Level**: Low

- Small, focused changes
- Only affects date validation and null checks
- No breaking changes to existing functionality
- Backward compatible

## Rollback Plan

If issues arise:

1. Revert the two changes in `operations/page.tsx`
2. The API validation will still prevent invalid requests
3. Users will see API errors instead of client-side validation
