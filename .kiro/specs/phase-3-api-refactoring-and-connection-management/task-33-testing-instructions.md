# Task 33 Testing Instructions: POST /api/queue/register

## Overview

Test the refactored POST /api/queue/register endpoint to verify patient registration functionality works correctly for both walk-in registration and appointment check-in scenarios.

## Prerequisites

1. Ensure the diagnostic center application is running
2. Have valid authentication token
3. Have test patient data ready
4. Have test lab tests and imaging services configured
5. Have a scheduled appointment for check-in testing

## Test Scenarios

### Test 1: Walk-in Registration with Lab Tests Only

**Purpose**: Verify walk-in patient registration with lab tests creates patient, appointment, lab order, and payment.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/queue/register" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "patient": {
      "firstName": "John",
      "lastName": "Doe",
      "phone": "9876543210",
      "gender": "male",
      "age": 35,
      "email": "john.doe@example.com",
      "addressLine1": "123 Main St",
      "city": "Mumbai",
      "state": "Maharashtra",
      "pincode": "400001"
    },
    "tests": [
      {
        "id": "{lab_test_id}",
        "type": "TEST",
        "name": "Complete Blood Count",
        "price": 500
      }
    ],
    "payment": {
      "method": "CASH",
      "amount": 500,
      "cashReceived": 500,
      "changeGiven": 0
    }
  }'
```

**Expected Response** (200 OK):

```json
{
  "success": true,
  "patientId": "{patient_id}",
  "queueToken": "A001",
  "labOrderId": "{lab_order_id}",
  "labAppointmentNumber": "{appointment_number}",
  "receiptNumber": "{receipt_number}"
}
```

**Verification**:

- Patient is created in database
- Lab appointment is created
- Lab order is created with queue token
- Payment record is created
- Queue item appears in active queue
- Socket.IO events emitted (check browser console)

---

### Test 2: Walk-in Registration with Imaging Tests Only

**Purpose**: Verify walk-in patient registration with imaging tests creates patient, appointment, imaging order, and payment.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/queue/register" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "patient": {
      "firstName": "Jane",
      "lastName": "Smith",
      "phone": "9876543211",
      "gender": "female",
      "age": 28,
      "email": "jane.smith@example.com"
    },
    "tests": [
      {
        "id": "{imaging_service_id}",
        "type": "IMAGING",
        "name": "Chest X-Ray",
        "price": 800,
        "category": "radiology"
      }
    ],
    "payment": {
      "method": "UPI",
      "amount": 800,
      "transactionId": "UPI123456789"
    }
  }'
```

**Expected Response** (200 OK):

```json
{
  "success": true,
  "patientId": "{patient_id}",
  "queueToken": "{imaging_queue_token}",
  "imagingOrderId": "{imaging_order_id}",
  "imagingAppointmentNumber": "{appointment_number}",
  "receiptNumber": "{receipt_number}"
}
```

**Verification**:

- Patient is created in database
- Imaging appointment is created
- Imaging order is created with queue token
- Payment record is created
- Socket.IO events emitted

---

### Test 3: Walk-in Registration with Both Lab and Imaging Tests

**Purpose**: Verify walk-in patient registration with mixed tests creates both lab and imaging orders.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/queue/register" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "patient": {
      "firstName": "Bob",
      "lastName": "Johnson",
      "phone": "9876543212",
      "gender": "male",
      "age": 45
    },
    "tests": [
      {
        "id": "{lab_test_id}",
        "type": "TEST",
        "name": "Lipid Profile",
        "price": 600
      },
      {
        "id": "{imaging_service_id}",
        "type": "IMAGING",
        "name": "Ultrasound Abdomen",
        "price": 1200,
        "category": "sonography"
      }
    ],
    "payment": {
      "method": "CARD",
      "amount": 1800,
      "transactionId": "CARD1234"
    }
  }'
```

**Expected Response** (200 OK):

```json
{
  "success": true,
  "patientId": "{patient_id}",
  "queueToken": "A002",
  "labOrderId": "{lab_order_id}",
  "imagingOrderId": "{imaging_order_id}",
  "labAppointmentNumber": "{lab_appointment_number}",
  "imagingAppointmentNumber": "{imaging_appointment_number}",
  "receiptNumber": "{receipt_number}"
}
```

**Verification**:

- Patient is created
- Both lab and imaging appointments created
- Both lab and imaging orders created
- Payment record created with items for both orders
- Both queue tokens assigned

---

### Test 4: Existing Patient Registration

**Purpose**: Verify registration with existing patient ID doesn't create duplicate patient.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/queue/register" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "patient": {
      "id": "{existing_patient_id}",
      "firstName": "John",
      "lastName": "Doe",
      "phone": "9876543210",
      "gender": "male"
    },
    "tests": [
      {
        "id": "{lab_test_id}",
        "type": "TEST",
        "name": "Blood Sugar",
        "price": 300
      }
    ],
    "payment": {
      "method": "CASH",
      "amount": 300,
      "cashReceived": 500,
      "changeGiven": 200
    }
  }'
```

**Expected Response** (200 OK):

```json
{
  "success": true,
  "patientId": "{existing_patient_id}",
  "queueToken": "A003",
  "labOrderId": "{lab_order_id}",
  "labAppointmentNumber": "{appointment_number}",
  "receiptNumber": "{receipt_number}"
}
```

**Verification**:

- No new patient created (patient count unchanged)
- Order linked to existing patient
- Payment created correctly

---

### Test 5: Scheduled Appointment Check-in

**Purpose**: Verify checking in a scheduled appointment creates orders and updates appointment status.

**Setup**: Create a scheduled appointment first with tests stored in chiefComplaint.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/queue/register" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "patient": {
      "id": "{patient_id}",
      "firstName": "Alice",
      "lastName": "Williams",
      "phone": "9876543213",
      "gender": "female"
    },
    "tests": [],
    "appointmentId": "{scheduled_appointment_id}",
    "payment": {
      "method": "CASH",
      "amount": 1000,
      "cashReceived": 1000,
      "changeGiven": 0
    }
  }'
```

**Expected Response** (200 OK):

```json
{
  "success": true,
  "patientId": "{patient_id}",
  "queueToken": "A004",
  "labOrderId": "{lab_order_id}",
  "appointmentId": "{scheduled_appointment_id}"
}
```

**Verification**:

- Appointment status updated to "in_progress"
- Appointment checkedInAt timestamp set
- Lab/imaging orders created based on stored tests
- Payment created
- Socket.IO appointment checked-in event emitted

---

### Test 6: Registration with Package

**Purpose**: Verify registration with test package creates order correctly.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/queue/register" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "patient": {
      "firstName": "Charlie",
      "lastName": "Brown",
      "phone": "9876543214",
      "gender": "male",
      "age": 50
    },
    "tests": [
      {
        "id": "{package_id}",
        "type": "PACKAGE",
        "name": "Health Checkup Package",
        "price": 2500
      }
    ],
    "payment": {
      "method": "UPI",
      "amount": 2500,
      "transactionId": "UPI987654321"
    }
  }'
```

**Expected Response** (200 OK):

```json
{
  "success": true,
  "patientId": "{patient_id}",
  "queueToken": "A005",
  "labOrderId": "{lab_order_id}",
  "labAppointmentNumber": "{appointment_number}",
  "receiptNumber": "{receipt_number}"
}
```

**Verification**:

- Package order created correctly
- All tests in package included
- Payment matches package price

---

### Test 7: Registration with Referring Provider

**Purpose**: Verify registration with referring provider ID links correctly.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/queue/register" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "patient": {
      "firstName": "David",
      "lastName": "Miller",
      "phone": "9876543215",
      "gender": "male",
      "age": 40
    },
    "tests": [
      {
        "id": "{lab_test_id}",
        "type": "TEST",
        "name": "Thyroid Profile",
        "price": 700
      }
    ],
    "referringProviderId": "{referring_provider_id}",
    "payment": {
      "method": "CASH",
      "amount": 700,
      "cashReceived": 1000,
      "changeGiven": 300
    }
  }'
```

**Expected Response** (200 OK):

```json
{
  "success": true,
  "patientId": "{patient_id}",
  "queueToken": "A006",
  "labOrderId": "{lab_order_id}",
  "labAppointmentNumber": "{appointment_number}",
  "receiptNumber": "{receipt_number}"
}
```

**Verification**:

- Order linked to referring provider
- Referring provider ID stored in order

---

### Test 8: Registration Without Payment

**Purpose**: Verify registration without payment creates orders but no payment record.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/queue/register" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "patient": {
      "firstName": "Eve",
      "lastName": "Davis",
      "phone": "9876543216",
      "gender": "female",
      "age": 32
    },
    "tests": [
      {
        "id": "{lab_test_id}",
        "type": "TEST",
        "name": "Hemoglobin",
        "price": 200
      }
    ]
  }'
```

**Expected Response** (200 OK):

```json
{
  "success": true,
  "patientId": "{patient_id}",
  "queueToken": "A007",
  "labOrderId": "{lab_order_id}",
  "labAppointmentNumber": "{appointment_number}"
}
```

**Verification**:

- Order created successfully
- No payment record created
- No receiptNumber in response

---

## Error Scenarios

### Test 9: Validation Error - Missing Required Fields

**Purpose**: Verify validation errors are returned correctly.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/queue/register" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "patient": {
      "firstName": "Test"
    },
    "tests": []
  }'
```

**Expected Response** (400 Bad Request):

```json
{
  "error": "Validation error",
  "details": [
    {
      "path": ["patient", "lastName"],
      "message": "Last name is required"
    },
    {
      "path": ["patient", "phone"],
      "message": "Valid phone number required"
    },
    {
      "path": ["tests"],
      "message": "At least one test is required"
    }
  ]
}
```

---

### Test 10: Appointment Not Found

**Purpose**: Verify error when checking in non-existent appointment.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/queue/register" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "patient": {
      "id": "{patient_id}",
      "firstName": "Test",
      "lastName": "User",
      "phone": "9876543210",
      "gender": "male"
    },
    "tests": [],
    "appointmentId": "non-existent-id"
  }'
```

**Expected Response** (500 Internal Server Error):

```json
{
  "error": "Appointment not found"
}
```

---

### Test 11: No Capacity Available

**Purpose**: Verify error when no capacity blocks are available.

**Setup**: Disable all capacity blocks for the current time.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/queue/register" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "patient": {
      "firstName": "Test",
      "lastName": "User",
      "phone": "9876543210",
      "gender": "male"
    },
    "tests": [
      {
        "id": "{lab_test_id}",
        "type": "TEST",
        "name": "Test",
        "price": 100
      }
    ]
  }'
```

**Expected Response** (400 Bad Request):

```json
{
  "error": "No Capacity Available",
  "message": "No active capacity block found for lab at {time}",
  "code": "NO_CAPACITY"
}
```

---

### Test 12: Unauthorized Access

**Purpose**: Verify authentication is required.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/queue/register" \
  -H "Content-Type: application/json" \
  -d '{
    "patient": {
      "firstName": "Test",
      "lastName": "User",
      "phone": "9876543210",
      "gender": "male"
    },
    "tests": [
      {
        "id": "{lab_test_id}",
        "type": "TEST",
        "name": "Test",
        "price": 100
      }
    ]
  }'
```

**Expected Response** (401 Unauthorized):

```json
{
  "error": "Unauthorized"
}
```

---

## Socket.IO Event Verification

After successful registration, verify the following Socket.IO events are emitted:

1. **For Lab Orders**:
   - `labOrderCreated` event with order details
   - `queueItemAdded` event with queue token

2. **For Imaging Orders**:
   - `imagingOrderCreated` event with order details

3. **For New Patients**:
   - `patientCreated` event with patient details

4. **For Appointment Check-ins**:
   - `appointmentCheckedIn` event with updated appointment

**How to Verify**:

- Open browser developer console
- Connect to Socket.IO server
- Listen for events during registration
- Verify event payloads match expected format

---

## Database Verification

After each test, verify in the database:

1. **Patients Table**:
   - New patients created with correct data
   - Existing patients not duplicated

2. **Appointments Table**:
   - Appointments created with correct status
   - Check-in appointments updated to "in_progress"

3. **Lab Orders Table**:
   - Orders created with queue tokens
   - Order items linked correctly

4. **Imaging Orders Table**:
   - Orders created with queue tokens
   - Order items linked correctly

5. **Payments Table**:
   - Payment records created when payment provided
   - Receipt numbers generated
   - Payment methods stored correctly

---

## Performance Testing

Test the endpoint under load to verify:

1. **Concurrent Registrations**:
   - Multiple simultaneous registrations don't create duplicate queue tokens
   - Connection pool handles concurrent requests

2. **Response Time**:
   - Registration completes within 2-3 seconds
   - No timeout errors

---

## Approval Checklist

After completing all tests, verify:

- [ ] Walk-in registration with lab tests works
- [ ] Walk-in registration with imaging tests works
- [ ] Walk-in registration with mixed tests works
- [ ] Existing patient registration works
- [ ] Scheduled appointment check-in works
- [ ] Package registration works
- [ ] Referring provider linking works
- [ ] Registration without payment works
- [ ] Validation errors returned correctly
- [ ] Appointment not found error works
- [ ] No capacity error works
- [ ] Unauthorized access blocked
- [ ] Socket.IO events emitted correctly
- [ ] Database records created correctly
- [ ] No duplicate patients created
- [ ] Queue tokens unique and sequential
- [ ] Payment records accurate
- [ ] No connection leaks observed

---

## Notes

- Replace `{your_token}`, `{lab_test_id}`, `{imaging_service_id}`, `{patient_id}`, etc. with actual values from your test environment
- Ensure capacity blocks are configured for the current time
- Test during different hours to verify hour block calculation
- Monitor server logs for any errors or warnings
- Check connection pool metrics during testing

**Once all tests pass, please approve to proceed to the next task.**
