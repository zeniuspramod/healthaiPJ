# Manual Testing Instructions: Task 3 - Lab Order Creation Enhancement

## Overview

This task enhanced the `LabOrderService` with a `createEmptyOrder()` method and updated the appointment check-in flow to use it. The fallback case that previously used raw database queries now uses the service layer.

## Changes Made

### 1. Service Enhancement

- **File**: `packages/services/src/diagnostic/lab-order-service.ts`
- **Change**: Added `createEmptyOrder()` method
- **Features**:
  - Uses database transaction for atomicity
  - Generates order number consistently
  - Generates queue token for walk-in orders
  - Creates order with zero amounts
  - Maintains tenant isolation

### 2. API Route Update

- **File**: `apps/diagnostic-center/app/api/appointments/[id]/check-in/route.ts`
- **Change**: Replaced raw `db.labOrder.create()` with `LabOrderService.createEmptyOrder()`
- **Impact**: Fallback case now uses service layer (100% service layer usage)

## Testing Scenarios

### Prerequisites

1. Have a valid authentication token
2. Have access to a diagnostic center tenant
3. Have a patient record in the system
4. Have an appointment scheduled

### Test 1: Check-in with Tests (Main Path)

**Purpose**: Verify that appointments with tests stored create lab orders with items

**Steps**:

1. Create an appointment with tests stored in `chiefComplaint` field
2. Call the check-in endpoint

**Request**:

```bash
curl -X POST "http://localhost:3000/api/appointments/{appointment_id}/check-in" \
  -H "Authorization: Bearer {your_token}" \
  -H "Content-Type: application/json"
```

**Expected Result**:

- Status: 200 OK
- Response includes updated appointment with:
  - `status: "in_progress"`
  - `checkedInAt` timestamp
  - `serviceId` pointing to created lab order
  - `serviceType: "lab_test"`
- Lab order created with:
  - Order items matching the tests
  - Calculated amounts (totalAmount, gstAmount, netAmount)
  - Queue token generated (for walk-in)
  - Status: "pending"

**Verification**:

```bash
# Check the created lab order
curl -X GET "http://localhost:3000/api/lab-orders/{lab_order_id}" \
  -H "Authorization: Bearer {your_token}"
```

Expected: Lab order with items, proper amounts, and queue token

---

### Test 2: Check-in without Tests (Fallback Path - NEW SERVICE METHOD)

**Purpose**: Verify that appointments without tests create empty lab orders using the new service method

**Steps**:

1. Create an appointment WITHOUT tests (empty or missing `chiefComplaint`)
2. Call the check-in endpoint

**Request**:

```bash
curl -X POST "http://localhost:3000/api/appointments/{appointment_id}/check-in" \
  -H "Authorization: Bearer {your_token}" \
  -H "Content-Type: application/json"
```

**Expected Result**:

- Status: 200 OK
- Response includes updated appointment with:
  - `status: "in_progress"`
  - `checkedInAt` timestamp
  - `serviceId` pointing to created empty lab order
  - `serviceType: "lab_test"`
- Empty lab order created with:
  - No order items
  - Zero amounts (totalAmount: 0, gstAmount: 0, netAmount: 0)
  - Queue token generated (for walk-in)
  - Status: "pending"
  - Order number in format: `ORD-{timestamp}-{random}`

**Verification**:

```bash
# Check the created empty lab order
curl -X GET "http://localhost:3000/api/lab-orders/{lab_order_id}" \
  -H "Authorization: Bearer {your_token}"
```

Expected: Empty lab order with zero amounts and queue token

---

### Test 3: Queue Token Generation

**Purpose**: Verify queue tokens are generated correctly for walk-in orders

**Steps**:

1. Check in multiple appointments on the same day
2. Verify sequential queue token generation

**Request** (repeat for multiple appointments):

```bash
curl -X POST "http://localhost:3000/api/appointments/{appointment_id}/check-in" \
  -H "Authorization: Bearer {your_token}" \
  -H "Content-Type: application/json"
```

**Expected Result**:

- First check-in: Queue token `A001`
- Second check-in: Queue token `A002`
- Third check-in: Queue token `A003`
- Tokens are unique per day
- Tokens reset on new day

---

### Test 4: Tenant Isolation

**Purpose**: Verify tenant isolation is maintained

**Steps**:

1. Create appointments for different tenants
2. Check in appointments
3. Verify each tenant can only see their own lab orders

**Request** (as Tenant A):

```bash
curl -X POST "http://localhost:3000/api/appointments/{tenant_a_appointment_id}/check-in" \
  -H "Authorization: Bearer {tenant_a_token}" \
  -H "Content-Type: application/json"
```

**Request** (as Tenant B):

```bash
curl -X POST "http://localhost:3000/api/appointments/{tenant_b_appointment_id}/check-in" \
  -H "Authorization: Bearer {tenant_b_token}" \
  -H "Content-Type: application/json"
```

**Expected Result**:

- Each tenant's lab order is associated with their tenantId
- Tenant A cannot access Tenant B's lab orders
- Tenant B cannot access Tenant A's lab orders

**Verification**:

```bash
# As Tenant A, try to access Tenant B's lab order (should fail)
curl -X GET "http://localhost:3000/api/lab-orders/{tenant_b_lab_order_id}" \
  -H "Authorization: Bearer {tenant_a_token}"
```

Expected: 404 Not Found or 403 Forbidden

---

### Test 5: Transaction Atomicity

**Purpose**: Verify that order creation is atomic (all or nothing)

**Steps**:

1. Simulate a failure scenario (if possible, by temporarily breaking database connection)
2. Attempt to check in an appointment
3. Verify no partial data is created

**Expected Result**:

- If transaction fails, no lab order is created
- No orphaned records in database
- Appointment status remains unchanged
- Error response returned to client

---

### Test 6: Socket.IO Events

**Purpose**: Verify real-time events are emitted correctly

**Steps**:

1. Connect to Socket.IO server
2. Subscribe to appointment and lab order events
3. Check in an appointment
4. Verify events are received

**Expected Events**:

1. `appointmentCheckedIn` event with appointment data
2. `labOrderCreated` event with lab order data

---

### Test 7: Existing Lab Order (No Creation)

**Purpose**: Verify that if appointment already has a lab order, no new order is created

**Steps**:

1. Create an appointment with an existing `serviceId`
2. Call the check-in endpoint

**Request**:

```bash
curl -X POST "http://localhost:3000/api/appointments/{appointment_id}/check-in" \
  -H "Authorization: Bearer {your_token}" \
  -H "Content-Type: application/json"
```

**Expected Result**:

- Status: 200 OK
- No new lab order created
- Existing lab order ID preserved in `serviceId`
- Appointment status updated to "in_progress"
- `checkedInAt` timestamp added

---

## Edge Cases to Test

### Edge Case 1: Invalid Appointment ID

```bash
curl -X POST "http://localhost:3000/api/appointments/invalid-id/check-in" \
  -H "Authorization: Bearer {your_token}"
```

Expected: 404 Not Found

### Edge Case 2: Unauthorized Access

```bash
curl -X POST "http://localhost:3000/api/appointments/{appointment_id}/check-in"
```

Expected: 401 Unauthorized

### Edge Case 3: Appointment Already Checked In

```bash
# Check in the same appointment twice
curl -X POST "http://localhost:3000/api/appointments/{appointment_id}/check-in" \
  -H "Authorization: Bearer {your_token}"

# Second attempt
curl -X POST "http://localhost:3000/api/appointments/{appointment_id}/check-in" \
  -H "Authorization: Bearer {your_token}"
```

Expected: Should handle gracefully (either update or return existing)

---

## Verification Checklist

After testing, verify:

- [ ] Empty lab orders are created using `LabOrderService.createEmptyOrder()`
- [ ] No raw database queries in check-in route
- [ ] Order numbers are generated consistently
- [ ] Queue tokens are generated for walk-in orders
- [ ] Queue tokens are sequential per day
- [ ] Tenant isolation is maintained
- [ ] Transactions ensure atomicity
- [ ] Socket.IO events are emitted
- [ ] Zero amounts are set correctly for empty orders
- [ ] Appointments with tests still work correctly
- [ ] Existing lab orders are not duplicated
- [ ] Error cases are handled properly

---

## Success Criteria

✅ **Task 3 is complete when**:

1. All test scenarios pass
2. No raw database queries remain in check-in route
3. Empty lab orders are created via service layer
4. Queue token generation works correctly
5. Tenant isolation is verified
6. Transaction atomicity is confirmed
7. User approves the implementation

---

## Notes

- The main path (appointments with tests) was already using `LabOrderService.createOrder()`
- This task focused on the fallback path (appointments without tests)
- The new `createEmptyOrder()` method follows the same patterns as `createOrder()`
- Both methods use transactions for atomicity
- Both methods generate queue tokens consistently
- The check-in route now has 100% service layer usage (no raw DB queries)
