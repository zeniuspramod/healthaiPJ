# Imaging Queue UI Improvements

## Summary

Updated the Imaging Work Queue component to match the Lab Orders Work Queue UI pattern by adding a Token # column and making pagination controls always visible.

## Changes Made

### 1. Added Token # Column

- Added `token` field to `ImagingQueueItem` interface
- Updated data mapping to extract `queueToken` separately from `orderNumber`
- Added Token # column as the first column in the table
- Displays token in a Badge component with mono font styling (matching lab orders)

### 2. Updated Table Structure

**Before:**

- Order # (combined orderNumber || queueToken)
- Patient, MRN, Service, Category, Wait Time, Priority, Actions

**After:**

- Token # (queueToken with Badge styling)
- Order # (orderNumber only)
- Patient, MRN, Service, Category, Wait Time, Priority, Actions

### 3. Made Pagination Always Visible

**Before:**

```tsx
{
  totalPages > 1 && <div className="pagination">...</div>;
}
```

**After:**

```tsx
<div className="pagination">...</div>
```

Pagination controls now display regardless of the number of records, matching the lab orders pattern.

## Visual Changes

### Token # Column

- Displays as a Badge with `variant="secondary"`
- Uses `font-mono font-bold text-base` for clear visibility
- Shows "-" if no token is available

### Pagination

- Always visible at the bottom of the table
- Shows "Showing X to Y of Z entries"
- Previous/Next buttons with proper disabled states
- Page counter: "Page X of Y"

## Files Modified

- `apps/diagnostic-center/components/imaging/imaging-work-queue.tsx`

## Testing Recommendations

1. Navigate to the Imaging Queue page
2. Verify Token # column appears as the first column
3. Verify tokens display with Badge styling (gray background, mono font)
4. Verify Order # column shows order numbers separately
5. Verify pagination controls are visible even with 0-10 records
6. Test pagination with multiple pages of data
7. Verify Previous/Next buttons work correctly
8. Verify page counter updates correctly

## Alignment with Lab Orders

The Imaging Queue now matches the Lab Orders Work Queue in:

- Token # column placement and styling
- Pagination visibility (always shown)
- Table structure and layout
- Badge styling for tokens
