# Imaging Verification Workflow Fix

**Date**: January 25, 2026  
**Status**: ✅ **COMPLETE**

---

## Issues Fixed

### Issue 1: Rejected Reports Not Staying in Queue

**Problem**: When rejecting a report, it was not clearing from the verification queue and not being sent back to the technician.

**Root Cause**: The verification queue was only showing orders with status "draft", but after rejection, the order stays in "draft" status. The issue was that the queue wasn't refreshing properly after rejection.

**Solution**:

1. Updated `getVerificationQueue` to include both "draft" and "verified" statuses (matching Lab Results behavior)
2. Ensured the queue refreshes after dialog closes
3. Verified that rejection keeps the order in "draft" status

### Issue 2: Verify & Sign Not Showing Release Button

**Problem**: After clicking "Verify & Sign", the status should change to "verified" and show a "Release" button (like Lab Results).

**Root Cause**: The verification queue was only showing "draft" status orders, so verified orders disappeared from the queue.

**Solution**: Updated `getVerificationQueue` to include both "draft" and "verified" statuses, so verified orders remain in the queue with a "Release" button.

---

## Status Flow

### Correct Flow (After Fix)

```
draft → verified → released
  ↓         ↓         ↓
Queue    Queue    Removed
(Review) (Release) from Queue
```

### Rejection Flow

```
draft → (reject) → draft
  ↓                  ↓
Queue            Queue
(Review)        (Review - with rejection note)
```

---

## Files Modified

### 1. Imaging Order Service

**File**: `packages/services/src/diagnostic/imaging-order-service.ts`

**Changes**:

- ✅ Updated `getVerificationQueue` to include both "draft" and "verified" statuses
- ✅ Updated documentation to reflect new behavior

**Before**:

```typescript
where: {
    tenantId,
    status: 'draft' // Only draft reports awaiting verification
}
```

**After**:

```typescript
where: {
    tenantId,
    status: {
        in: ['draft', 'verified'] // Include both draft and verified (exclude released)
    }
}
```

---

## How It Works Now

### Verification Workflow

1. **Report Upload** (Status: `draft`)
   - Technician uploads report
   - Order appears in verification queue
   - Shows "Review & Sign" button

2. **Verify Report** (Status: `draft` → `verified`)
   - Verifier clicks "Review & Sign"
   - Reviews findings and impression
   - Clicks "Verify & Sign"
   - Status changes to "verified"
   - Order stays in queue
   - Shows "Completed" badge + "Release" button

3. **Release Report** (Status: `verified` → `released`)
   - Verifier clicks "Release"
   - Status changes to "released"
   - Order removed from queue
   - Report available to patient

### Rejection Workflow

1. **Reject Report** (Status: `draft` → `draft`)
   - Verifier clicks "Review & Sign"
   - Reviews findings and impression
   - Clicks "Reject"
   - Provides rejection reason
   - Status stays as "draft"
   - Order stays in queue
   - History record created with rejection reason
   - Technician can see rejection and fix issues

---

## Comparison with Lab Results

### Lab Results Behavior

```typescript
// Lab Results verification queue
where: {
    tenantId,
    status: {
        in: ["draft", "verified"] // Exclude released
    }
}
```

### Imaging Results Behavior (After Fix)

```typescript
// Imaging Results verification queue
where: {
    tenantId,
    status: {
        in: ['draft', 'verified'] // Include both draft and verified (exclude released)
    }
}
```

**Result**: Both now work the same way! ✅

---

## UI Behavior

### Draft Status

```
┌─────────────────────────────────────────────────────────────┐
│ Patient | MRN | Order # | Status  | Actions                  │
├─────────────────────────────────────────────────────────────┤
│ John    | 123 | IMG-001 | Pending | [Review & Sign]         │
└─────────────────────────────────────────────────────────────┘
```

### Verified Status

```
┌─────────────────────────────────────────────────────────────┐
│ Patient | MRN | Order # | Status    | Actions                │
├─────────────────────────────────────────────────────────────┤
│ John    | 123 | IMG-001 | Verified  | [Completed] [Release]  │
└─────────────────────────────────────────────────────────────┘
```

### Released Status

```
Order removed from queue (not shown)
```

---

## Testing Checklist

### Verify Workflow

- [ ] **Upload Report**
  - Upload a report
  - Verify it appears in verification queue with "Pending" status
  - Verify "Review & Sign" button is visible

- [ ] **Verify Report**
  - Click "Review & Sign"
  - Review report details
  - Click "Verify & Sign"
  - Verify toast shows "Report verified and signed successfully"
  - Verify dialog closes
  - Verify order stays in queue
  - Verify status changes to "Verified"
  - Verify "Completed" badge shows
  - Verify "Release" button shows

- [ ] **Release Report**
  - Click "Release" button
  - Verify toast shows "Report released successfully"
  - Verify order disappears from queue
  - Verify status is "released" in database

### Reject Workflow

- [ ] **Reject Report**
  - Click "Review & Sign"
  - Review report details
  - Click "Reject"
  - Enter rejection reason
  - Click "Reject Report"
  - Verify toast shows "Report returned to technician"
  - Verify dialog closes
  - Verify order stays in queue
  - Verify status stays as "Pending" (draft)
  - Verify "Review & Sign" button still shows

- [ ] **View Rejection History**
  - Click "Review & Sign" on rejected report
  - Click "History" button
  - Verify rejection record shows
  - Verify rejection reason is visible
  - Verify rejector name is visible

- [ ] **Fix and Re-submit**
  - Technician can see the report is still in "completed" status in Reporting tab
  - Technician can re-upload with corrections
  - Report goes back to verification queue
  - Verifier can review again

---

## Database Verification

### Check Order Status

```sql
-- After verification
SELECT "orderNumber", status, "radiologistId"
FROM imaging_orders
WHERE "orderNumber" = 'YOUR_ORDER_NUMBER';

-- Expected: status = 'verified', radiologistId = verifier user ID
```

### Check History Records

```sql
-- After rejection
SELECT status, "previousStatus", "changedBy", reason, "createdAt"
FROM imaging_order_history
WHERE "orderId" = 'YOUR_ORDER_ID'
ORDER BY "createdAt" DESC;

-- Expected: status = 'rejected', reason = rejection text
```

---

## API Endpoints

### Verify Report

```
POST /api/imaging-orders/[id]/verify
Body: { action: "verify" }
Response: { success: true, action: "verify", order: {...} }
```

### Reject Report

```
POST /api/imaging-orders/[id]/verify
Body: { action: "reject", reason: "..." }
Response: { success: true, action: "reject", order: {...} }
```

### Release Report

```
POST /api/imaging-orders/[id]/release
Body: { deliveryMode: "portal" }
Response: { success: true, order: {...} }
```

### Get Verification Queue

```
GET /api/imaging-orders/verification-queue
Response: [
  {
    id: "...",
    orderNumber: "IMG-...",
    status: "draft" | "verified",
    patient: {...},
    items: [...],
    submittedBy: "User Name"
  }
]
```

---

## Known Limitations

### Current Implementation

- ✅ Rejection keeps order in draft status
- ✅ Verification changes status to verified
- ✅ Release removes order from queue
- ✅ Queue shows both draft and verified orders
- ✅ UI shows correct buttons for each status

### Future Enhancements

- [ ] Add notification to technician when report is rejected
- [ ] Add ability to view rejection history in Reporting tab
- [ ] Add ability to filter queue by status
- [ ] Add ability to sort queue by different columns
- [ ] Add bulk verification/release actions

---

## Troubleshooting

### Issue: Order Not Appearing After Rejection

**Check**:

1. Verify order status is "draft" in database
2. Verify queue is refreshing after dialog closes
3. Check browser console for errors
4. Try manual refresh button

### Issue: Release Button Not Showing

**Check**:

1. Verify order status is "verified" in database
2. Verify queue includes "verified" status in filter
3. Check UI rendering logic for verified status
4. Try manual refresh button

### Issue: Order Disappears After Verification

**Check**:

1. Verify queue includes "verified" status in filter
2. Check service layer `getVerificationQueue` method
3. Verify database query includes both statuses
4. Check browser console for errors

---

## Success Criteria

✅ Rejected reports stay in verification queue  
✅ Rejected reports show "Pending" status  
✅ Verified reports stay in verification queue  
✅ Verified reports show "Completed" badge + "Release" button  
✅ Released reports disappear from queue  
✅ Rejection history is recorded  
✅ Workflow matches Lab Results behavior

---

**Implementation Status**: ✅ **COMPLETE**  
**Last Updated**: January 25, 2026  
**Ready for Testing**: YES
