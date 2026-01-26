# Referring Provider UI Enhancements

## Overview

Enhance the referring provider management UI with better state selection, edit functionality, and improved referrals table with date filtering and pagination.

## Changes Required

### 1. Add/Edit Provider Dialog - Use States API

**File**: `apps/diagnostic-center/components/referring-providers/add-provider-dialog.tsx`

**Current Issue**: State field uses a text input
**Required Change**: Replace with dropdown using `/api/states` endpoint

**Implementation**:

- Fetch states from `/api/states` on component mount
- Replace state Input with Select component
- Populate Select with fetched states
- Handle loading and error states

### 2. Provider Details Page - Link Edit Button

**File**: `apps/diagnostic-center/app/dashboard/referring-providers/[id]/page.tsx`

**Current Issue**: Edit button navigates to non-existent edit page (line 147)
**Required Change**: Open AddProviderDialog in edit mode

**Implementation**:

- Import AddProviderDialog component
- Replace router.push with dialog trigger
- Pass provider data and mode='edit' to dialog
- Add onSuccess callback to refresh provider details

### 3. Referrals Table - Add Date Filter

**File**: `apps/diagnostic-center/app/dashboard/referring-providers/[id]/page.tsx`

**Current Issue**: No date filtering on referrals table
**Required Change**: Add date range filter

**Implementation**:

- Add date range picker (from/to dates)
- Add state for date filter
- Pass date filter to API call
- Update API endpoint to accept date parameters
- Add "Clear Filter" button

### 4. Referrals Table - Show Pagination by Default

**File**: `apps/diagnostic-center/app/dashboard/referring-providers/[id]/page.tsx`

**Current Issue**: Pagination only shows when totalPages > 1
**Required Change**: Always show pagination controls

**Implementation**:

- Remove conditional rendering of pagination (line 332)
- Show pagination even with 0 or 1 pages
- Disable buttons appropriately when no data or single page

## API Changes Required

### Update Referrals API Endpoint

**File**: `apps/diagnostic-center/app/api/referring-providers/[id]/referrals/route.ts`

**Add Parameters**:

- `startDate` (optional): Filter referrals from this date
- `endDate` (optional): Filter referrals to this date

**Service Layer**:
Update `ReferringProviderService.getProviderReferrals()` to accept date filters

## Testing Checklist

- [ ] States dropdown loads correctly in add/edit dialog
- [ ] Edit button opens dialog with pre-filled provider data
- [ ] Provider details refresh after successful edit
- [ ] Date filter correctly filters referrals
- [ ] Clear filter button resets date range
- [ ] Pagination shows even with 0 results
- [ ] Pagination shows even with 1 page of results
- [ ] Pagination buttons disabled appropriately

## Files to Modify

1. `apps/diagnostic-center/components/referring-providers/add-provider-dialog.tsx`
2. `apps/diagnostic-center/app/dashboard/referring-providers/[id]/page.tsx`
3. `apps/diagnostic-center/app/api/referring-providers/[id]/referrals/route.ts` (if exists)
4. `packages/services/src/diagnostic/referring-provider-service.ts`

## Priority

Medium - UI improvements for better user experience

## Estimated Time

2-3 hours
