# Imaging Report Rejection Status Fix

## Issue

When rejecting an imaging report from Results page (Imaging Results tab):

- ❌ Record stays in Results page (verification queue)
- ❌ Record does NOT appear back in Imaging Queue page (Reporting tab)
- ❌ Technician cannot see rejected report to fix it

## Root Cause

The `rejectReport` service method was keeping the order status as `draft`, which:

- Keeps it in the verification queue (Results page)
- Does NOT show it in the Reporting tab (which filters by `status='completed'`)

## Expected Behavior (Matching Lab Results)

When rejecting a report:

1. ✅ Remove from Results page (verification queue)
2. ✅ Revert status back to allow technician to see it
3. ✅ Clear report data (findings, impression, images)
4. ✅ Create history record with rejection reason
5. ✅ Technician can upload new report

## Status Flow

### Imaging Queue Tabs

- **Imaging Tab**: Shows `scheduled` and `in_progress` (active scans)
- **Reporting Tab**: Shows `completed` (scans done, waiting for report upload)
- **Results Tab**: Shows `draft` (report uploaded, awaiting verification)

### Correct Rejection Flow

```
draft (Results tab)
  ↓ [REJECT]
completed (Reporting tab) ← Technician can see and re-upload
  ↓ [UPLOAD REPORT]
draft (Results tab) ← Back to verification queue
  ↓ [VERIFY]
verified (Results tab) ← Ready for release
  ↓ [RELEASE]
released (removed from all queues)
```

## Lab Results Comparison

### Lab Results Reject (Correct)

```typescript
// Step 3: Update result status to rejected
await tx.labResult.update({
  where: { id: resultId, tenantId },
  data: {
    status: "rejected",
    verifiedBy: null,
    verifiedAt: null,
  },
});

// Step 4: Update order status back to processing
await tx.labOrder.update({
  where: { id: existing.orderId, tenantId },
  data: {
    status: "processing", // ← Reverts to processing
  },
});
```

### Imaging Reject (Before Fix - Wrong)

```typescript
// Keep order in draft status for re-submission
const rejectedOrder = await tx.imagingOrder.update({
  where: { id: orderId, tenantId },
  data: {
    updatedAt: new Date(), // ← Only updates timestamp, keeps status="draft"
  },
  // ...
});
```

### Imaging Reject (After Fix - Correct)

```typescript
// Revert order status to "completed" and clear report data
const rejectedOrder = await tx.imagingOrder.update({
  where: { id: orderId, tenantId },
  data: {
    status: "completed", // ← Reverts to completed (Reporting tab)
    findings: null, // ← Clear report data
    impression: null, // ← Clear report data
    imageUrls: [], // ← Clear images
    reportedAt: null, // ← Clear timestamp
    updatedAt: new Date(),
  },
  // ...
});
```

## Changes Made

### File: `packages/services/src/diagnostic/imaging-order-service.ts`

**Method**: `rejectReport()`
**Lines**: ~920-990

**Changes**:

1. ✅ Changed status from `draft` to `completed`
2. ✅ Clear `findings` field (set to null)
3. ✅ Clear `impression` field (set to null)
4. ✅ Clear `imageUrls` array (set to empty array)
5. ✅ Clear `reportedAt` timestamp (set to null)
6. ✅ Updated documentation to reflect correct behavior

**Business Logic**:

- Reverts status from "draft" back to "completed"
- Creates history record with rejection reason
- Clears report data (findings, impression, images)
- Order appears back in Reporting tab for technician to fix

## Testing Steps

### Test 1: Reject from Results Page

1. Go to Results page → Imaging Results tab
2. Click "Review & Sign" on a draft report
3. Click "Reject" button
4. Enter rejection reason: "Image quality is poor, please retake"
5. Click "Reject Report"

**Expected**:

- ✅ Toast shows: "Report returned to technician"
- ✅ Dialog closes
- ✅ Report disappears from Results page (Imaging Results tab)

### Test 2: Verify Appears in Reporting Tab

1. Go to Imaging Queue page
2. Click "Reporting" tab
3. **Expected**: Rejected order appears in the list
4. **Expected**: Status shows as "completed"
5. **Expected**: "Upload Report" button is visible

### Test 3: Check History

1. From Reporting tab, click on the rejected order
2. Click "Upload Report" button
3. Click "History" button (if available)
4. **Expected**: History shows rejection record with reason

### Test 4: Re-upload Report

1. From Reporting tab, click "Upload Report" on rejected order
2. Enter new findings and impression
3. Upload new images
4. Click "Submit Report"
5. **Expected**: Order moves back to Results page (draft status)
6. **Expected**: Can verify and release again

### Test 5: Verify Data Cleared

1. After rejection, check database:

```sql
SELECT
  id,
  orderNumber,
  status,
  findings,
  impression,
  imageUrls,
  reportedAt
FROM imaging_orders
WHERE id = '[rejected-order-id]';
```

**Expected**:

- `status` = 'completed'
- `findings` = NULL
- `impression` = NULL
- `imageUrls` = [] (empty array)
- `reportedAt` = NULL

### Test 6: Verify History Record

```sql
SELECT * FROM imaging_order_history
WHERE orderId = '[rejected-order-id]'
ORDER BY createdAt DESC;
```

**Expected**:

- Latest record has `status` = 'rejected'
- `previousStatus` = 'draft'
- `reason` = rejection reason entered
- `changedBy` = user ID who rejected

## Impact Analysis

### Affected Components

1. ✅ `ImagingOrderService.rejectReport()` - Service layer (FIXED)
2. ✅ Imaging Queue - Reporting tab (will now show rejected orders)
3. ✅ Results page - Imaging Results tab (rejected orders removed)
4. ✅ Upload Report Modal (can re-upload after rejection)

### No Changes Needed

- ✅ API route `/api/imaging-orders/[id]/verify` - Already correct
- ✅ Dialog component `imaging-report-review-dialog.tsx` - Already correct
- ✅ Queue table `imaging-verification-queue-table.tsx` - Already correct
- ✅ Work queue `imaging-work-queue.tsx` - Already correct (filters by status)

## Verification Checklist

- [x] Service method updated to change status to "completed"
- [x] Service method clears report data (findings, impression, images)
- [x] Service method clears reportedAt timestamp
- [x] Documentation updated to reflect correct behavior
- [x] Matches Lab Results rejection behavior
- [ ] Tested: Report disappears from Results page after rejection
- [ ] Tested: Report appears in Reporting tab after rejection
- [ ] Tested: Can re-upload report from Reporting tab
- [ ] Tested: History shows rejection record
- [ ] Tested: Re-uploaded report goes back to verification queue

## Summary

The fix ensures that when an imaging report is rejected:

1. Status changes from `draft` → `completed`
2. Report data is cleared (findings, impression, images)
3. Order appears back in Reporting tab
4. Technician can see rejection reason in history
5. Technician can upload new report
6. New report goes back to verification queue

This matches the Lab Results behavior and provides a complete rejection workflow.
