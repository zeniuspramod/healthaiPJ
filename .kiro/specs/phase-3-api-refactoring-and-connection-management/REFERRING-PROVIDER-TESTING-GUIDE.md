# Referring Provider Selection Flow - Testing Guide

## Overview

This guide provides step-by-step instructions for testing the referring provider selection flow implementation.

## Prerequisites

1. **Database Schema Updated**: Prisma client regenerated with "payable" status
2. **Services Deployed**: All service layer changes deployed
3. **Test Data**: At least one referring provider with commission settings configured

## Test Scenarios

### Scenario 1: Walk-In Registration with Referring Provider

**Objective**: Verify complete flow from registration to commission ledger creation

**Steps**:

1. Navigate to Front Desk → Register Walk-In
2. Select or create a patient
3. Select lab tests (e.g., CBC, Lipid Profile)
4. Enter payment details (e.g., Cash ₹1000)
5. **NEW STEP**: Select referring provider
   - Search for doctor by name
   - Verify commission calculation displays:
     - Commission amount
     - TDS (10%)
     - Net payable
6. Click "Confirm & Register"
7. Verify queue token generated

**Expected Results**:

- ✅ Registration completes successfully
- ✅ Queue token displayed
- ✅ Commission ledger created with status "pending"

**Database Verification**:

```sql
SELECT * FROM commission_ledger
WHERE orderId = '<order_id>'
AND status = 'pending';
```

### Scenario 2: Skip Referring Provider

**Objective**: Verify optional provider selection works

**Steps**:

1. Follow steps 1-4 from Scenario 1
2. On provider selection step, click "Skip this step"
3. Click "Confirm & Register"

**Expected Results**:

- ✅ Registration completes without provider
- ✅ No commission ledger created
- ✅ Order created with referringProviderId = null

### Scenario 3: Commission Ledger Status Update (Lab)

**Objective**: Verify commission status changes to "payable" when results released

**Steps**:

1. Complete Scenario 1 (create order with provider)
2. Navigate to Lab → Results Entry
3. Enter results for the order
4. Mark results as "Verified"
5. Release results to patient

**Expected Results**:

- ✅ Commission ledger status updated from "pending" to "payable"

**Database Verification**:

```sql
SELECT * FROM commission_ledger
WHERE orderId = '<order_id>'
AND status = 'payable';
```

### Scenario 4: Commission Ledger Status Update (Imaging)

**Objective**: Verify commission status changes for imaging orders

**Steps**:

1. Register walk-in with imaging service (e.g., X-Ray)
2. Select referring provider
3. Complete registration
4. Navigate to Imaging → Reporting
5. Upload report with findings and impression
6. Navigate to Imaging → Verification
7. Verify the report
8. Release report to patient

**Expected Results**:

- ✅ Commission ledger created with status "pending" on registration
- ✅ Commission ledger status updated to "payable" on report release

### Scenario 5: Provider Stats Verification

**Objective**: Verify provider dashboard shows correct commission breakdown

**Steps**:

1. Create multiple orders with same provider:
   - Order 1: Lab tests, not released (pending)
   - Order 2: Lab tests, released (payable)
   - Order 3: Imaging, not released (pending)
2. Navigate to Referring Providers → View Provider Details
3. Check commission statistics

**Expected Results**:

- ✅ `totalCommissionPending`: Sum of Order 1 + Order 3
- ✅ `totalCommissionPayable`: Sum of Order 2
- ✅ `totalCommissionPaid`: 0 (none paid yet)

### Scenario 6: Commission Calculation Accuracy

**Objective**: Verify commission calculations are correct

**Test Data**:

- Provider: Dr. Smith
- Commission Type: Percentage
- Commission Value: 10%
- Order Amount: ₹1000

**Expected Calculations**:

- Commission Amount: ₹100 (10% of ₹1000)
- TDS Amount: ₹10 (10% of ₹100)
- Net Payable: ₹90 (₹100 - ₹10)

**Steps**:

1. Create provider with 10% commission
2. Register order with ₹1000 payment
3. Select the provider
4. Verify displayed calculations match expected values
5. Check database values

**Database Verification**:

```sql
SELECT
    orderAmount,
    commissionAmount,
    tdsAmount,
    netPayable,
    status
FROM commission_ledger
WHERE orderId = '<order_id>';
```

**Expected Database Values**:

- orderAmount: 1000.00
- commissionAmount: 100.00
- tdsAmount: 10.00
- netPayable: 90.00
- status: 'pending'

## Edge Cases

### Edge Case 1: Fixed Commission Type

**Setup**: Provider with fixed commission (₹50)

**Test**: Register order with ₹1000 payment

**Expected**:

- Commission Amount: ₹50 (fixed)
- TDS Amount: ₹5 (10% of ₹50)
- Net Payable: ₹45

### Edge Case 2: Multiple Orders Same Day

**Test**: Create 3 orders with same provider on same day

**Expected**:

- ✅ 3 separate commission ledger entries
- ✅ Each with correct order amount and commission
- ✅ All with status "pending"

### Edge Case 3: Order Cancellation

**Test**: Create order with provider, then cancel order

**Expected**:

- ✅ Commission ledger remains with status "pending"
- ✅ Commission not marked as "payable" (order not released)

## API Testing

### Test API Endpoint

**Endpoint**: `POST /api/queue/register`

**Request Body**:

```json
{
  "patient": {
    "id": "patient_id",
    "firstName": "John",
    "lastName": "Doe",
    "phone": "9876543210",
    "gender": "male"
  },
  "tests": [
    {
      "id": "test_id",
      "type": "TEST",
      "name": "CBC",
      "price": 500
    }
  ],
  "payment": {
    "method": "CASH",
    "amount": 525,
    "cashReceived": 600,
    "changeGiven": 75
  },
  "referringProviderId": "provider_id"
}
```

**Expected Response**:

```json
{
  "success": true,
  "patientId": "patient_id",
  "queueToken": "A001",
  "labOrderId": "order_id"
}
```

**Verify**:

- ✅ Order created with referringProviderId
- ✅ Commission ledger created

## Database Queries for Verification

### Check Commission Ledger Entry

```sql
SELECT
    cl.*,
    rp.name as provider_name,
    lo.orderNumber as order_number
FROM commission_ledger cl
JOIN referring_providers rp ON cl.providerId = rp.id
LEFT JOIN lab_orders lo ON cl.orderId = lo.id
WHERE cl.tenantId = '<tenant_id>'
ORDER BY cl.createdAt DESC
LIMIT 10;
```

### Check Provider Commission Summary

```sql
SELECT
    rp.name,
    COUNT(CASE WHEN cl.status = 'pending' THEN 1 END) as pending_count,
    COUNT(CASE WHEN cl.status = 'payable' THEN 1 END) as payable_count,
    COUNT(CASE WHEN cl.status = 'paid' THEN 1 END) as paid_count,
    SUM(CASE WHEN cl.status = 'pending' THEN cl.netPayable ELSE 0 END) as pending_amount,
    SUM(CASE WHEN cl.status = 'payable' THEN cl.netPayable ELSE 0 END) as payable_amount,
    SUM(CASE WHEN cl.status = 'paid' THEN cl.netPayable ELSE 0 END) as paid_amount
FROM referring_providers rp
LEFT JOIN commission_ledger cl ON rp.id = cl.providerId
WHERE rp.tenantId = '<tenant_id>'
GROUP BY rp.id, rp.name;
```

## Troubleshooting

### Issue: Commission not calculated

**Check**: Provider has commission settings configured
**Fix**: Update provider with commissionType and commissionValue

### Issue: Commission ledger not created

**Check**: referringProviderId passed to API
**Fix**: Verify provider selection component passes provider.id

### Issue: Status not updating to "payable"

**Check**: Results/report released successfully
**Fix**: Verify markResultsReleased() or releaseReport() called

## Success Criteria

All tests pass when:

- ✅ Provider selection step appears after payment
- ✅ Commission calculation displays correctly
- ✅ Commission ledger created with status "pending"
- ✅ Status updates to "payable" on release
- ✅ Provider stats show correct breakdown
- ✅ Optional selection works (can skip)
- ✅ Both lab and imaging orders work correctly
