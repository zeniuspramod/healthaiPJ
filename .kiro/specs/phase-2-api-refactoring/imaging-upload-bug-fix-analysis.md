# Imaging Report Upload Bug - Root Cause Analysis & Fix

## Issue Description

After uploading an imaging report:

- ❌ Order was NOT clearing from Reporting tab
- ❌ Order was NOT appearing in Results → Imaging Results verification queue

## Step-by-Step Analysis

### Step 1: Upload Modal ✅

**File**: `apps/diagnostic-center/components/imaging/upload-report-modal.tsx`

```typescript
body: JSON.stringify({
  status: "draft", // ✅ Correctly sets status to 'draft'
  findings,
  impression,
  imageUrls,
  reportedAt: new Date().toISOString(), // ⚠️ This causes the bug!
});
```

**Status**: Correctly sends `status: 'draft'`

### Step 2: API Route ✅

**File**: `apps/diagnostic-center/app/api/imaging-orders/[id]/route.ts`

The PATCH handler correctly calls `ImagingOrderService.updateImagingOrder()` with the request body.

**Status**: API route is correct

### Step 3: Service Layer ❌ **BUG FOUND**

**File**: `packages/services/src/diagnostic/imaging-order-service.ts`

**The Bug**:

```typescript
// Set timestamps for report workflow
if (data.reportedAt) {
  updateData.reportedAt = data.reportedAt;
  updateData.status = "completed"; // ❌ OVERRIDES 'draft' status!
  updateData.imagingCompletedAt = new Date();
}
```

**Root Cause**:
When `reportedAt` is provided, the service **unconditionally** overrides the status to `'completed'`, even if the caller explicitly set `status: 'draft'`. This happens AFTER the status is set, so it overwrites the draft status.

**Execution Order**:

1. Line 556: `updateData.status = 'draft'` (from request)
2. Line 571-575: `updateData.status = 'completed'` (overrides!)
3. Result: Order status becomes 'completed' instead of 'draft'

### Step 4: Reporting Tab Filter

**File**: `apps/diagnostic-center/components/imaging/imaging-work-queue.tsx`

```typescript
const status = activeTab === "imaging" ? "scheduled,in_progress" : "completed";
```

- Reporting tab fetches orders with `status === 'completed'`
- Since the bug causes status to be 'completed', order stays in Reporting tab
- Should fetch only 'completed' (not 'draft')

### Step 5: Verification Queue

**File**: `packages/services/src/diagnostic/imaging-order-service.ts`

```typescript
where: {
    tenantId,
    status: 'draft' // Only draft reports awaiting verification
}
```

- Verification queue fetches orders with `status === 'draft'`
- Since the bug causes status to be 'completed', order doesn't appear here
- This part is correct

## The Fix

### Fix 1: Service Layer Logic ✅

**File**: `packages/services/src/diagnostic/imaging-order-service.ts`

```typescript
// BEFORE (Bug)
if (data.reportedAt) {
  updateData.reportedAt = data.reportedAt;
  updateData.status = "completed"; // ❌ Always overrides
  updateData.imagingCompletedAt = new Date();
}

// AFTER (Fixed)
if (data.reportedAt) {
  updateData.reportedAt = data.reportedAt;
  // Don't override status if explicitly provided (e.g., 'draft' for verification workflow)
  if (!data.status) {
    updateData.status = "completed";
    updateData.imagingCompletedAt = new Date();
  }
}
```

**Logic**: Only set status to 'completed' if the caller didn't explicitly provide a status.

### Fix 2: Reporting Tab Filter ✅

**File**: `apps/diagnostic-center/components/imaging/imaging-work-queue.tsx`

```typescript
// Reporting tab shows ONLY completed (not draft)
const status = activeTab === "imaging" ? "scheduled,in_progress" : "completed";

// Filter logic
const tabMatch =
  activeTab === "imaging"
    ? item.status === "scheduled" || item.status === "in_progress"
    : item.status === "completed"; // Only completed, not draft
```

**Logic**: Reporting tab should only show orders awaiting report upload (status='completed'), not orders awaiting verification (status='draft').

## Expected Behavior After Fix

### Upload Report Flow

1. User clicks "Upload" in Reporting tab (order status = 'completed')
2. User enters findings, impression, images
3. User clicks "Upload Report"
4. **API Call**: PATCH `/api/imaging-orders/{id}` with:
   ```json
   {
     "status": "draft",
     "findings": "...",
     "impression": "...",
     "reportedAt": "2026-01-25T..."
   }
   ```
5. **Service Layer**:
   - Sets `status = 'draft'` (from request)
   - Sets `reportedAt` (from request)
   - Does NOT override status because `data.status` is provided
6. **Result**: Order status = 'draft'

### Queue Behavior

- **Reporting Tab**: Order disappears (no longer 'completed')
- **Results → Imaging Results**: Order appears (now 'draft')

### Status Lifecycle

```
Imaging Queue:
  scheduled → in_progress → completed
                              ↓
Reporting Tab:
  completed (Upload button)
     ↓ [Upload Report]
     ↓
Results Tab:
  draft (Review & Sign) → verified (Release) → released
```

## Testing Steps

### Test 1: Upload Report

1. Go to Imaging Queue → Reporting tab
2. Find an order with "Upload" button (status = 'completed')
3. Click "Upload"
4. Enter findings: "Clear lung fields"
5. Enter impression: "Normal chest X-ray"
6. Click "Upload Report"
7. ✅ **Expected**: Success toast "Report submitted for verification"
8. ✅ **Expected**: Order disappears from Reporting tab
9. ✅ **Expected**: Order appears in Results → Imaging Results tab

### Test 2: Verify Report

1. Go to Results → Imaging Results tab
2. Find the uploaded report (status = 'draft')
3. Click "Review & Sign"
4. Review findings and impression
5. Click "Verify & Sign"
6. ✅ **Expected**: Order status changes to 'verified'
7. ✅ **Expected**: "Release" button appears

### Test 3: Release Report

1. In Results → Imaging Results tab
2. Find verified report
3. Click "Release"
4. ✅ **Expected**: Order status changes to 'released'
5. ✅ **Expected**: Order disappears from verification queue

## Files Modified

1. **packages/services/src/diagnostic/imaging-order-service.ts**
   - Fixed `updateImagingOrder()` to respect explicit status parameter
   - Only sets status to 'completed' if no status provided

2. **apps/diagnostic-center/components/imaging/imaging-work-queue.tsx**
   - Reporting tab fetches only 'completed' status (not 'draft')
   - Filter logic excludes 'draft' from Reporting tab

## Database State Verification

To verify the fix is working, check the database:

```sql
-- Before upload (should be 'completed')
SELECT id, orderNumber, status, reportedAt
FROM imaging_orders
WHERE orderNumber = 'IMG-...';

-- After upload (should be 'draft')
SELECT id, orderNumber, status, reportedAt, findings, impression
FROM imaging_orders
WHERE orderNumber = 'IMG-...';
```

## Summary

**Root Cause**: The `updateImagingOrder()` service method was unconditionally overriding the status to 'completed' whenever `reportedAt` was provided, ignoring the explicitly set 'draft' status.

**Fix**: Modified the logic to only set status to 'completed' if the caller didn't explicitly provide a status value.

**Impact**: Orders now correctly transition from 'completed' → 'draft' when reports are uploaded, allowing them to appear in the verification queue instead of staying in the Reporting tab.
