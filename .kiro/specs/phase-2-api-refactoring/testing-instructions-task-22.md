# Testing Instructions: Task 22 - Refactor Specialized Appointment Endpoints

## Overview

Task 22 refactored the specialized appointment endpoints to follow the api-template.ts structure and use UnifiedAppointmentService consistently. The following endpoints were refactored:

1. POST /api/appointments/[id]/reschedule
2. POST /api/appointments/[id]/cancel
3. POST /api/appointments/[id]/confirm
4. POST /api/appointments/[id]/check-in (already refactored)
5. POST /api/appointments/[id]/payment (NEW - now uses PaymentService)

## Prerequisites

- Valid authentication token
- Existing appointment IDs for testing
- Capacity blocks for reschedule testing
- Lab orders associated with appointments for payment testing

## Test 1: Reschedule Appointment

### Test 1.1: Successful Reschedule

**Request:**

```bash
curl -X POST "http://localhost:3000/api/appointments/[id]/reschedule" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "newCapacityBlockId": "cap_block_123",
    "newDate": "2026-02-01",
    "newTime": "10:00 AM"
  }'
```

**Expected Response:** 200 OK

```json
{
  "id": "apt_123",
  "appointmentNumber": "APT-20260125-123456",
  "appointmentDate": "2026-02-01T00:00:00.000Z",
  "appointmentTime": "10:00 AM",
  "capacityBlockId": "cap_block_123",
  "status": "scheduled",
  "patient": {
    "id": "pat_123",
    "firstName": "John",
    "lastName": "Doe"
  }
}
```

**Verify:**

- Old capacity block has capacity released
- New capacity block has capacity reserved
- Appointment date and time updated
- Status reset to "scheduled"
- Socket.IO event emitted

### Test 1.2: Missing Required Fields

**Request:**

```bash
curl -X POST "http://localhost:3000/api/appointments/[id]/reschedule" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "newDate": "2026-02-01"
  }'
```

**Expected Response:** 400 Bad Request

```json
{
  "error": "Missing required fields: newCapacityBlockId, newDate, newTime"
}
```

### Test 1.3: Insufficient Capacity

**Request:**

```bash
curl -X POST "http://localhost:3000/api/appointments/[id]/reschedule" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "newCapacityBlockId": "cap_block_full",
    "newDate": "2026-02-01",
    "newTime": "10:00 AM"
  }'
```

**Expected Response:** 400 Bad Request

```json
{
  "error": "Insufficient capacity. Required: 1, Available: 0"
}
```

### Test 1.4: Appointment Not Found

**Request:**

```bash
curl -X POST "http://localhost:3000/api/appointments/invalid_id/reschedule" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "newCapacityBlockId": "cap_block_123",
    "newDate": "2026-02-01",
    "newTime": "10:00 AM"
  }'
```

**Expected Response:** 404 Not Found

```json
{
  "error": "Appointment not found"
}
```

### Test 1.5: Unauthorized Access

**Request:**

```bash
curl -X POST "http://localhost:3000/api/appointments/[id]/reschedule" \
  -H "Content-Type: application/json" \
  -d '{
    "newCapacityBlockId": "cap_block_123",
    "newDate": "2026-02-01",
    "newTime": "10:00 AM"
  }'
```

**Expected Response:** 401 Unauthorized

```json
{
  "error": "Unauthorized"
}
```

---

## Test 2: Cancel Appointment

### Test 2.1: Successful Cancellation

**Request:**

```bash
curl -X POST "http://localhost:3000/api/appointments/[id]/cancel" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "reason": "Patient requested cancellation"
  }'
```

**Expected Response:** 200 OK

```json
{
  "id": "apt_123",
  "appointmentNumber": "APT-20260125-123456",
  "status": "cancelled",
  "cancelledAt": "2026-01-25T10:30:00.000Z",
  "cancellationReason": "Patient requested cancellation",
  "patient": {
    "id": "pat_123",
    "firstName": "John",
    "lastName": "Doe"
  }
}
```

**Verify:**

- Capacity released
- Status updated to "cancelled"
- Cancellation timestamp recorded
- Cancellation reason stored
- Socket.IO event emitted

### Test 2.2: Missing Cancellation Reason

**Request:**

```bash
curl -X POST "http://localhost:3000/api/appointments/[id]/cancel" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{}'
```

**Expected Response:** 400 Bad Request

```json
{
  "error": "Cancellation reason is required"
}
```

### Test 2.3: Appointment Not Found

**Request:**

```bash
curl -X POST "http://localhost:3000/api/appointments/invalid_id/cancel" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "reason": "Patient requested cancellation"
  }'
```

**Expected Response:** 404 Not Found

```json
{
  "error": "Appointment not found"
}
```

---

## Test 3: Confirm Appointment

### Test 3.1: Successful Confirmation

**Request:**

```bash
curl -X POST "http://localhost:3000/api/appointments/[id]/confirm" \
  -H "Authorization: Bearer {token}"
```

**Expected Response:** 200 OK

```json
{
  "id": "apt_123",
  "appointmentNumber": "APT-20260125-123456",
  "status": "confirmed",
  "patient": {
    "id": "pat_123",
    "firstName": "John",
    "lastName": "Doe"
  }
}
```

**Verify:**

- Status updated to "confirmed"
- Socket.IO event emitted

### Test 3.2: Appointment Not Found

**Request:**

```bash
curl -X POST "http://localhost:3000/api/appointments/invalid_id/confirm" \
  -H "Authorization: Bearer {token}"
```

**Expected Response:** 404 Not Found

```json
{
  "error": "Appointment not found"
}
```

---

## Test 4: Check-In Appointment

### Test 4.1: Successful Check-In

**Request:**

```bash
curl -X POST "http://localhost:3000/api/appointments/[id]/check-in" \
  -H "Authorization: Bearer {token}"
```

**Expected Response:** 200 OK

```json
{
  "id": "apt_123",
  "appointmentNumber": "APT-20260125-123456",
  "status": "in_progress",
  "checkedInAt": "2026-01-25T10:30:00.000Z",
  "serviceId": "lab_order_123",
  "serviceType": "lab_test",
  "patient": {
    "id": "pat_123",
    "firstName": "John",
    "lastName": "Doe"
  }
}
```

**Verify:**

- Lab order created (or imaging order if imaging appointment)
- Status updated to "in_progress"
- Check-in timestamp recorded
- Service ID linked to appointment
- Socket.IO events emitted for appointment and order

### Test 4.2: Check-In with Tests

**Setup:** Create appointment with tests stored in chiefComplaint field

**Request:**

```bash
curl -X POST "http://localhost:3000/api/appointments/[id]/check-in" \
  -H "Authorization: Bearer {token}"
```

**Expected Response:** 200 OK with lab order containing test items

**Verify:**

- Lab order created with test items
- Test items match appointment tests
- Prices correctly transferred

---

## Test 5: Process Payment

### Test 5.1: Successful Cash Payment

**Request:**

```bash
curl -X POST "http://localhost:3000/api/appointments/[id]/payment" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 500,
    "paymentMethod": "CASH"
  }'
```

**Expected Response:** 200 OK

```json
{
  "success": true,
  "payment": {
    "id": "pay_123",
    "receiptNumber": "RCP1234567890ABC",
    "totalAmount": 500,
    "paidAmount": 500,
    "balanceAmount": 0,
    "paymentMethod": "CASH",
    "paymentStatus": "PAID",
    "collectedBy": "user_123",
    "collectedAt": "2026-01-25T10:30:00.000Z"
  }
}
```

**Verify:**

- Payment record created via PaymentService
- Receipt number generated
- Lab order payment status updated
- Appointment status updated to "completed"
- All operations in transaction

### Test 5.2: Successful Card Payment

**Request:**

```bash
curl -X POST "http://localhost:3000/api/appointments/[id]/payment" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 750,
    "paymentMethod": "CARD"
  }'
```

**Expected Response:** 200 OK with payment details

### Test 5.3: Successful UPI Payment

**Request:**

```bash
curl -X POST "http://localhost:3000/api/appointments/[id]/payment" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 1000,
    "paymentMethod": "UPI"
  }'
```

**Expected Response:** 200 OK with payment details

### Test 5.4: Missing Required Fields

**Request:**

```bash
curl -X POST "http://localhost:3000/api/appointments/[id]/payment" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 500
  }'
```

**Expected Response:** 400 Bad Request

```json
{
  "error": "Missing required fields: amount, paymentMethod"
}
```

### Test 5.5: Invalid Payment Method

**Request:**

```bash
curl -X POST "http://localhost:3000/api/appointments/[id]/payment" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 500,
    "paymentMethod": "INVALID"
  }'
```

**Expected Response:** 400 Bad Request

```json
{
  "error": "Invalid payment method. Must be one of: CASH, CARD, UPI, PARTIAL"
}
```

### Test 5.6: No Lab Order Found

**Setup:** Create appointment without associated lab order

**Request:**

```bash
curl -X POST "http://localhost:3000/api/appointments/[id]/payment" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 500,
    "paymentMethod": "CASH"
  }'
```

**Expected Response:** 404 Not Found

```json
{
  "error": "No lab order found for this appointment"
}
```

### Test 5.7: Appointment Not Found

**Request:**

```bash
curl -X POST "http://localhost:3000/api/appointments/invalid_id/payment" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 500,
    "paymentMethod": "CASH"
  }'
```

**Expected Response:** 404 Not Found

```json
{
  "error": "Appointment not found"
}
```

---

## Integration Testing

### Workflow Test: Complete Appointment Lifecycle

1. **Create Appointment**

   ```bash
   POST /api/appointments
   ```

2. **Confirm Appointment**

   ```bash
   POST /api/appointments/[id]/confirm
   ```

3. **Reschedule Appointment** (optional)

   ```bash
   POST /api/appointments/[id]/reschedule
   ```

4. **Check-In Appointment**

   ```bash
   POST /api/appointments/[id]/check-in
   ```

5. **Process Payment**
   ```bash
   POST /api/appointments/[id]/payment
   ```

**Verify:**

- Each step completes successfully
- Data flows correctly between steps
- Status transitions are valid
- Capacity management works correctly
- Payment processing is centralized through PaymentService

---

## Edge Cases

### Edge Case 1: Reschedule Already Cancelled Appointment

**Setup:** Cancel an appointment first

**Request:** Try to reschedule the cancelled appointment

**Expected:** Should fail with appropriate error

### Edge Case 2: Pay for Already Completed Appointment

**Setup:** Complete an appointment with payment

**Request:** Try to process payment again

**Expected:** Should handle gracefully (may create duplicate payment or reject)

### Edge Case 3: Check-In Already Checked-In Appointment

**Setup:** Check-in an appointment

**Request:** Try to check-in again

**Expected:** Should handle gracefully (may be idempotent or reject)

---

## Performance Testing

### Test Concurrent Reschedules

**Setup:** Create multiple appointments for the same capacity block

**Action:** Attempt to reschedule multiple appointments to the same new capacity block simultaneously

**Expected:** Only one should succeed, others should fail with capacity error

### Test Transaction Rollback

**Setup:** Create appointment with payment processing

**Action:** Simulate database error during payment processing

**Expected:** All changes should be rolled back (appointment status, lab order status, payment record)

---

## Verification Checklist

After completing all tests, verify:

- [ ] All endpoints follow api-template.ts structure
- [ ] All endpoints use UnifiedAppointmentService methods
- [ ] Payment endpoint uses PaymentService (centralized payment handling)
- [ ] No raw database queries in API routes
- [ ] Proper error handling with correct status codes
- [ ] Socket.IO events emitted for all operations
- [ ] Transactions used for multi-step operations
- [ ] Tenant isolation maintained
- [ ] Rate limiting applied to all endpoints
- [ ] JSDoc comments present and accurate
- [ ] Capacity management works correctly
- [ ] Payment processing is atomic

---

## Notes

- The payment endpoint now uses PaymentService for centralized payment handling
- All specialized endpoints maintain their specific business logic
- Socket.IO events are emitted but don't fail the request if emission fails
- Transactions ensure atomicity for multi-step operations
- Capacity management is handled by CapacityService
- All endpoints follow consistent error handling patterns
