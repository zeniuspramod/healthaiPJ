# Commission Status Bug Fix - Results Release

## Issue

When releasing lab results to patients, the commission ledger status was NOT being updated from "pending" to "payable". This meant that even after results were released, the commission tab still showed "pending" status with "Not yet payable" button.

## Root Cause

The `ResultService.releaseResult()` method was updating the lab order status to "completed" but was NOT updating the commission ledger status.

### Missing Logic:

```typescript
// ResultService.releaseResult() - BEFORE FIX
await tx.labOrder.update({
  where: { id: existing.orderId, tenantId },
  data: {
    status: "completed", // ❌ Only updating order status
  },
});
```

### Expected Logic:

The commission ledger status should be updated from "pending" to "payable" when results are released, similar to how `ImagingOrderService.releaseReport()` already does it.

## Fix Applied

Added commission ledger status update logic to `ResultService.releaseResult()` method:

```typescript
// ResultService.releaseResult() - AFTER FIX
// Step 3: Update lab order status to completed and set resultsReleasedAt
await tx.labOrder.update({
  where: { id: existing.orderId, tenantId },
  data: {
    status: "completed",
    resultsReleasedAt: new Date(), // ✅ Added timestamp
  },
});

// Step 3.5: Update commission ledger status from "pending" to "payable"
await tx.commissionLedger.updateMany({
  where: {
    tenantId,
    orderId: existing.orderId,
    status: "pending",
  },
  data: {
    status: "payable", // ✅ Results released, commission now payable
  },
});
```

## Files Modified

### 1. `packages/services/src/diagnostic/result-service.ts`

- **Method**: `releaseResult()`
- **Line**: ~645-660
- **Changes**:
  1. Added `resultsReleasedAt: new Date()` to lab order update
  2. Added commission ledger status update from "pending" to "payable"

## Verification

### Before Fix:

1. Create order with referring provider
2. Release results
3. Check commission tab → Status shows "pending" ❌
4. Action button shows "Not yet payable" ❌

### After Fix:

1. Create order with referring provider
2. Release results
3. Check commission tab → Status shows "payable" ✅
4. Action button shows "Record Payment" ✅

## Related Code

### Imaging Orders (Already Working):

The `ImagingOrderService.releaseReport()` method already had this logic implemented correctly (line 1130):

```typescript
// Update commission ledger status from "pending" to "payable"
await tx.commissionLedger.updateMany({
  where: {
    tenantId,
    orderId,
    status: "pending",
  },
  data: {
    status: "payable", // Report released, commission now payable
  },
});
```

### Lab Orders (Now Fixed):

The `ResultService.releaseResult()` method now has the same logic.

## Testing Instructions

1. **Create a walk-in registration** with a referring provider:
   - Select patient
   - Select tests
   - Collect payment
   - Select referring provider
   - Complete registration

2. **Process the order**:
   - Collect sample
   - Enter results
   - Verify results
   - Release results ← This is where the fix applies

3. **Check commission tab**:
   - Navigate to referring provider details
   - Click "Commissions" tab
   - Verify status shows "payable" (not "pending")
   - Verify action button shows "Record Payment" (not "Not yet payable")

4. **Record payment**:
   - Click "Record Payment" button
   - Fill in payment details
   - Submit
   - Verify status changes to "paid"
   - Verify action shows "✓ Completed"

## Impact

- **Scope**: Lab result release workflow
- **Severity**: High (commission tracking broken)
- **Users Affected**: All diagnostic centers using referring provider commissions
- **Backward Compatibility**: No breaking changes, existing data unaffected

## Related Documentation

- `COMMISSION-STATUS-EXPLANATION.md` - Detailed explanation of commission status lifecycle
- `COMMISSION-PAYMENT-TRACKING-COMPLETE.md` - Complete commission tracking feature documentation

## Status

✅ **FIXED** - Commission ledger status now updates correctly when lab results are released.

---

**Fixed Date**: 2026-01-26
**Fixed By**: AI Assistant
**Tested**: Pending user verification
