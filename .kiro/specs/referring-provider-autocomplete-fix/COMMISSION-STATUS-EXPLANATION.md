# Commission Status vs Payment Status - Explanation

## Summary

There are TWO separate payment concepts in the system:

1. **Patient Payment Status** - Whether the patient has paid for their order
2. **Commission Status** - Whether the referring provider's commission is payable/paid

These are INDEPENDENT of each other.

## Patient Payment Flow (Walk-in Registration)

### Registration Modal Steps:

1. **Step 1**: Identify Patient
2. **Step 2**: Select Tests
3. **Step 3**: Collect Payment ← Patient pays here
4. **Step 4**: Referring Provider Selection
5. **Step 5**: Registration Complete

### What Happens:

- Patient pays at Step 3 (before referring provider is selected)
- Payment is recorded via `PaymentService.createPayment()`
- Payment record includes: amount, method, receipt number, etc.
- This payment is for the ORDER, not the commission

## Commission Ledger Status Lifecycle

### Status Flow:

```
"pending" → "payable" → "paid"
```

### Status Meanings:

#### 1. "pending" (Initial Status)

- **When**: Order is created with referring provider
- **Location**: `LabOrderService.createOrder()` line 243
- **Meaning**: Order exists but results not released yet
- **Commission**: NOT yet payable to referring provider

#### 2. "payable" (After Results Released)

- **When**: Results are released to patient
- **Location**: `LabOrderService.releaseResults()` line 806
- **Meaning**: Results released, commission can now be paid
- **Commission**: Ready to be paid to referring provider

#### 3. "paid" (After Payment to Provider)

- **When**: Diagnostic center pays the referring provider
- **Location**: `CommissionService.recordPayment()`
- **Meaning**: Commission has been paid to referring provider
- **Commission**: Completed

## Key Points

### Patient Payment (Order Level)

- Happens at registration time (Step 3)
- Recorded in `payment` table
- Has its own status: PENDING, PARTIAL, PAID
- This is about patient paying the diagnostic center

### Commission Payment (Provider Level)

- Happens AFTER results are released
- Recorded in `commission_ledger` table
- Has status: pending, payable, paid
- This is about diagnostic center paying the referring provider

## Current Implementation Status

### ✅ Working Correctly:

1. Patient payment is collected at Step 3
2. Payment is recorded via PaymentService
3. Commission ledger entry is created with status "pending"
4. Referring provider is captured at Step 4
5. Commission status updates to "payable" when results released
6. Commission can be marked as "paid" via Commission Recording Modal

### 📋 Commission Ledger Entry Creation:

```typescript
// In LabOrderService.createOrder() - line 243
await tx.commissionLedger.create({
  data: {
    tenantId,
    providerId: data.referringProviderId,
    orderId: order.id,
    month,
    orderAmount: netAmount,
    commissionAmount,
    tdsAmount,
    netPayable,
    status: "pending", // ← Initial status
  },
});
```

### 📋 Commission Status Update to "payable":

```typescript
// In LabOrderService.releaseResults() - line 806
await tx.commissionLedger.updateMany({
  where: {
    tenantId,
    orderId,
    status: "pending",
  },
  data: {
    status: "payable", // ← Updated when results released
  },
});
```

## User's Question

**Question**: "Can you check in the walk-in registration modal when we are at the payment collection step..."

**Answer**: The payment collection step (Step 3) is for the PATIENT paying the diagnostic center for the tests. This is separate from the commission payment to the referring provider.

The commission ledger entry is created with status "pending" when the order is created (after Step 4). The commission becomes "payable" only after results are released, which happens much later in the workflow.

## Action Buttons in Commissions Tab

The action buttons show based on commission status:

- **"Not yet payable"** - Status is "pending" (results not released yet)
- **"Record Payment"** - Status is "payable" (results released, ready to pay provider)
- **"✓ Completed"** - Status is "paid" (provider has been paid)

## Files Involved

### Patient Payment:

- `apps/diagnostic-center/components/front-desk/payment-collection.tsx`
- `apps/diagnostic-center/app/api/queue/register/route.ts`
- `packages/services/src/diagnostic/payment-service.ts`

### Commission Tracking:

- `packages/services/src/diagnostic/lab-order-service.ts` (lines 243, 806)
- `packages/services/src/diagnostic/imaging-order-service.ts` (lines 164, 1130)
- `packages/services/src/diagnostic/commission-service.ts`
- `apps/diagnostic-center/components/referring-providers/commissions-tab.tsx`
- `apps/diagnostic-center/components/referring-providers/commission-recording-modal.tsx`

## Conclusion

Everything is working as designed. The commission status starts as "pending" when the order is created, becomes "payable" when results are released, and becomes "paid" when the diagnostic center pays the referring provider.

The patient payment (collected at Step 3) is completely separate from the commission payment lifecycle.
