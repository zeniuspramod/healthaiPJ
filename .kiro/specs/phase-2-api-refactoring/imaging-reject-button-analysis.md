# Imaging Report Reject Button Analysis

## Issue Report

User reports: "After I click on reject and enter the rejection reason, nothing seems to happen"

## Current Implementation Analysis

### 1. Reject Flow (Code Trace)

#### Step 1: User Action (Dialog Component)

**File**: `apps/diagnostic-center/components/results/imaging-report-review-dialog.tsx`
**Lines**: 195-230

```typescript
const handleReject = async () => {
  if (!rejectionReason.trim()) {
    toast.error("Please provide a reason for rejection");
    return;
  }

  setRejecting(true);
  try {
    const res = await fetch(`/api/imaging-orders/${reportId}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "reject",
        reason: rejectionReason,
      }),
    });

    if (res.ok) {
      toast.success("Report returned to technician");
      setShowRejectDialog(false); // Close reject dialog
      onOpenChange(false); // Close main review dialog
    } else {
      const error = await res.json();
      toast.error(error.error || "Failed to reject report");
    }
  } catch (error) {
    console.error("Error rejecting report:", error);
    toast.error("Failed to reject report");
  } finally {
    setRejecting(false);
  }
};
```

**Expected Behavior**:

- Shows success toast: "Report returned to technician"
- Closes reject reason dialog
- Closes main review dialog
- Queue table should refresh (via `onOpenChange` callback)

#### Step 2: API Route Handler

**File**: `apps/diagnostic-center/app/api/imaging-orders/[id]/verify/route.ts`
**Lines**: 60-95

```typescript
if (action === "reject") {
  result = await ImagingOrderService.rejectReport(
    user.tenantId,
    orderId,
    reason!,
    user.id,
  );
}

return NextResponse.json(
  {
    success: true,
    action,
    order: result,
  },
  { status: 200 },
);
```

**Expected Behavior**:

- Validates rejection reason is provided
- Calls service layer
- Returns 200 with success response

#### Step 3: Service Layer

**File**: `packages/services/src/diagnostic/imaging-order-service.ts`
**Lines**: 920-990

```typescript
static async rejectReport(
  tenantId: string,
  orderId: string,
  reason: string,
  rejectedBy: string
) {
  const { db } = await getDiagnosticTenantContext(tenantId)

  return await db.$transaction(async (tx) => {
    // Verify order exists and is in draft status
    const order = await tx.imagingOrder.findFirst({
      where: { id: orderId, tenantId }
    })

    if (!order) {
      throw new Error('Imaging order not found')
    }

    if (order.status !== 'draft') {
      throw new Error('Only draft reports can be rejected')
    }

    if (!reason || reason.trim().length === 0) {
      throw new Error('Rejection reason is required')
    }

    // Create history record
    await tx.imagingOrderHistory.create({
      data: {
        orderId: orderId,
        status: 'rejected',
        previousStatus: order.status,
        changedBy: rejectedBy,
        reason: reason
      }
    })

    // Keep order in draft status for re-submission
    const rejectedOrder = await tx.imagingOrder.update({
      where: { id: orderId, tenantId },
      data: {
        updatedAt: new Date()
      },
      include: {
        patient: true,
        items: true,
        referringProvider: true
      }
    })

    return rejectedOrder
  })
}
```

**Expected Behavior**:

- Creates history record with status="rejected"
- **Keeps order status as "draft"** (correct - order should stay in queue for technician to fix)
- Updates `updatedAt` timestamp
- Returns updated order

#### Step 4: Queue Refresh

**File**: `apps/diagnostic-center/components/results/imaging-verification-queue-table.tsx`
**Lines**: 260-270

```typescript
{selectedReport && (
  <ImagingReportReviewDialog
    reportId={selectedReport}
    open={!!selectedReport}
    onOpenChange={(open: boolean) => {
      if (!open) {
        setSelectedReport(null)
        fetchQueue() // ✅ Refresh after closing
      }
    }}
  />
)}
```

**Expected Behavior**:

- When dialog closes (`onOpenChange(false)`), queue refreshes
- Order should still appear in queue (status is still "draft")
- User can click "History" button to see rejection reason

## Expected vs Actual Behavior

### Expected Behavior (Correct Design)

1. ✅ User clicks "Reject" button
2. ✅ User enters rejection reason
3. ✅ User clicks "Reject Report"
4. ✅ Toast shows: "Report returned to technician"
5. ✅ Reject dialog closes
6. ✅ Main review dialog closes
7. ✅ Queue table refreshes
8. ✅ **Order STAYS in queue** with status="draft"
9. ✅ History record created with rejection reason
10. ✅ Technician can see rejection in history and fix the report

### What User Might Be Expecting (Incorrect)

- Order disappears from queue after rejection ❌
- This is NOT the correct behavior!
- Rejected orders should stay in "draft" status for technician to fix

## Comparison with Lab Results

**Lab Results Reject Flow**:

- Same behavior: Order stays in queue after rejection
- Status remains "draft"
- History record created
- Technician can fix and resubmit

## Possible Issues to Investigate

### 1. API Call Failing Silently

**Check**: Browser console for errors
**Look for**:

- Network errors (500, 400, 404)
- CORS errors
- Authentication errors

### 2. Toast Not Showing

**Check**: Is sonner toast provider configured?
**Look for**: Toast appearing briefly or not at all

### 3. Dialog Not Closing

**Check**: Are both dialogs closing?
**Look for**: Reject dialog closes but main dialog stays open

### 4. Queue Not Refreshing

**Check**: Is `fetchQueue()` being called?
**Look for**: Network request to `/api/imaging-orders/verification-queue`

### 5. History Not Being Created

**Check**: Click "History" button after rejection
**Look for**: Rejection record in history dialog

## Testing Steps

### Test 1: Check API Response

1. Open browser DevTools → Network tab
2. Click "Reject" button
3. Enter rejection reason
4. Click "Reject Report"
5. **Verify**: POST to `/api/imaging-orders/[id]/verify` returns 200
6. **Verify**: Response body contains `{ success: true, action: "reject", order: {...} }`

### Test 2: Check Toast

1. Perform rejection
2. **Verify**: Toast appears with message "Report returned to technician"
3. **Verify**: Toast is visible for 3-5 seconds

### Test 3: Check Dialogs

1. Perform rejection
2. **Verify**: Reject reason dialog closes immediately
3. **Verify**: Main review dialog closes immediately

### Test 4: Check Queue Refresh

1. Note the order in queue before rejection
2. Perform rejection
3. **Verify**: Queue table makes GET request to `/api/imaging-orders/verification-queue`
4. **Verify**: Order still appears in queue (status="draft")

### Test 5: Check History

1. Perform rejection
2. Open the same order again
3. Click "History" button
4. **Verify**: History shows rejection record with reason

## Recommended Actions

### Action 1: Add Console Logging

Add temporary logging to trace the flow:

```typescript
// In handleReject()
console.log('[REJECT] Starting rejection...')
console.log('[REJECT] Reason:', rejectionReason)

const res = await fetch(...)
console.log('[REJECT] Response status:', res.status)
console.log('[REJECT] Response ok:', res.ok)

if (res.ok) {
  console.log('[REJECT] Success! Closing dialogs...')
  toast.success("Report returned to technician")
  setShowRejectDialog(false)
  onOpenChange(false)
  console.log('[REJECT] Dialogs closed')
}
```

### Action 2: Check Browser Console

Look for any errors during rejection:

- API errors
- Network errors
- React errors
- Toast errors

### Action 3: Verify Database

Check if history record is created:

```sql
SELECT * FROM imaging_order_history
WHERE orderId = '[order-id]'
ORDER BY createdAt DESC;
```

### Action 4: Compare with Lab Results

Test the same flow in Lab Results tab:

1. Does rejection work there?
2. Does the order stay in queue?
3. Is the behavior identical?

## Conclusion

The code implementation appears **correct**. The reject functionality should:

1. Create a history record ✅
2. Keep order in "draft" status ✅
3. Show success toast ✅
4. Close dialogs ✅
5. Refresh queue ✅
6. Order stays visible in queue ✅

**Most likely issue**: User expectation mismatch - they expect the order to disappear, but it should stay in the queue for the technician to fix.

**Next steps**:

1. Check browser console for errors
2. Verify API response is 200
3. Verify history record is created
4. Confirm with user what "nothing seems to happen" means specifically
