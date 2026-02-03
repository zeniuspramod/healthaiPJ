# Testing Instructions: POST /api/appointments

## Overview

This document provides manual testing instructions for the refactored POST /api/appointments endpoint. The endpoint creates appointments with patient registration, test selection, slot booking, and optional payment processing.

## Prerequisites

1. Authenticated user session with valid tenant ID
2. Access to diagnostic center dashboard
3. Valid test IDs in the system
4. Available capacity blocks for scheduled appointments
5. Available home collection slots (for home collection tests)

## Test Scenarios

### Test 1: Create Scheduled Appointment with Existing Patient

**Description**: Create a scheduled appointment for an existing patient

**Request**:

```bash
curl -X POST "http://localhost:3000/api/appointments" \
  -H "Content-Type: application/json" \
  -H "Cookie: {your-session-cookie}" \
  -d '{
    "patient": {
      "id": "existing-patient-id",
      "firstName": "John",
      "lastName": "Doe",
      "phone": "1234567890",
      "gender": "male",
      "dateOfBirth": "1990-01-01"
    },
    "tests": [
      {
        "id": "test-id-1",
        "price": 500
      }
    ],
    "slot": {
      "date": "2026-01-26",
      "startTime": "09:00 AM",
      "capacityBlockId": "capacity-block-id"
    },
    "bookingType": "scheduled"
  }'
```

**Expected Response** (200 OK):

```json
{
  "success": true,
  "appointmentId": "appointment-id",
  "appointmentNumber": "APT-20260126-123456",
  "patientId": "existing-patient-id"
}
```

**Verification**:

- Appointment created in database
- Capacity reserved in capacity block
- Lab order created with test items
- Socket.IO events emitted
- Response includes appointment number

---

### Test 2: Create Walk-in Appointment with New Patient

**Description**: Create a walk-in appointment with full payment for a new patient

**Request**:

```bash
curl -X POST "http://localhost:3000/api/appointments" \
  -H "Content-Type: application/json" \
  -H "Cookie: {your-session-cookie}" \
  -d '{
    "patient": {
      "firstName": "Jane",
      "lastName": "Smith",
      "phone": "9876543210",
      "gender": "female",
      "dateOfBirth": "1985-05-15",
      "email": "jane.smith@example.com",
      "addressLine1": "123 Main St",
      "city": "Mumbai",
      "state": "Maharashtra",
      "pincode": "400001"
    },
    "tests": [
      {
        "id": "test-id-1",
        "price": 500
      },
      {
        "id": "test-id-2",
        "price": 300
      }
    ],
    "slot": {
      "date": "2026-01-26",
      "startTime": "10:00 AM",
      "capacityBlockId": "capacity-block-id"
    },
    "payment": {
      "amount": 800,
      "method": "cash"
    },
    "bookingType": "walk_in"
  }'
```

**Expected Response** (200 OK):

```json
{
  "success": true,
  "appointmentId": "appointment-id",
  "appointmentNumber": "APT-20260126-123457",
  "patientId": "new-patient-id"
}
```

**Verification**:

- New patient created with MRN
- Appointment created with walk-in type
- Payment recorded (800 paid, 0 balance)
- Lab order created with checked-in status
- Capacity reserved
- Socket.IO events emitted for both patient and appointment

---

### Test 3: Create Home Collection Appointment

**Description**: Create a home collection appointment with collection address

**Request**:

```bash
curl -X POST "http://localhost:3000/api/appointments" \
  -H "Content-Type: application/json" \
  -H "Cookie: {your-session-cookie}" \
  -d '{
    "patient": {
      "id": "existing-patient-id",
      "firstName": "John",
      "lastName": "Doe",
      "phone": "1234567890",
      "gender": "male",
      "dateOfBirth": "1990-01-01"
    },
    "tests": [
      {
        "id": "test-id-1",
        "price": 500
      }
    ],
    "slot": {
      "date": "2026-01-27",
      "timeWindow": "09:00 AM - 11:00 AM"
    },
    "bookingType": "home_collection",
    "collectionAddress": "456 Park Avenue, Apartment 5B",
    "collectionPincode": "400002",
    "collectionLandmark": "Near City Mall",
    "homeCollectionSlotId": "home-slot-id"
  }'
```

**Expected Response** (200 OK):

```json
{
  "success": true,
  "appointmentId": "appointment-id",
  "appointmentNumber": "APT-20260127-123458",
  "patientId": "existing-patient-id"
}
```

**Verification**:

- Appointment created with home_collection type
- Collection address stored
- Home collection slot booked
- No capacity block required
- Lab order created with home collection mode
- Socket.IO events emitted

---

### Test 4: Create Appointment with Multiple Tests

**Description**: Create appointment with multiple test items

**Request**:

```bash
curl -X POST "http://localhost:3000/api/appointments" \
  -H "Content-Type: application/json" \
  -H "Cookie: {your-session-cookie}" \
  -d '{
    "patient": {
      "id": "existing-patient-id",
      "firstName": "John",
      "lastName": "Doe",
      "phone": "1234567890",
      "gender": "male",
      "dateOfBirth": "1990-01-01"
    },
    "tests": [
      {
        "id": "test-id-1",
        "price": 500
      },
      {
        "id": "test-id-2",
        "price": 300
      },
      {
        "id": "test-id-3",
        "price": 700
      }
    ],
    "slot": {
      "date": "2026-01-26",
      "startTime": "11:00 AM",
      "capacityBlockId": "capacity-block-id"
    },
    "bookingType": "scheduled"
  }'
```

**Expected Response** (200 OK):

```json
{
  "success": true,
  "appointmentId": "appointment-id",
  "appointmentNumber": "APT-20260126-123459",
  "patientId": "existing-patient-id"
}
```

**Verification**:

- Appointment created with total amount 1500
- Lab order created with 3 test items
- Capacity weight calculated correctly (3 tests)
- All tests linked to lab order

---

### Test 5: Create Appointment with Partial Payment

**Description**: Create scheduled appointment with advance payment

**Request**:

```bash
curl -X POST "http://localhost:3000/api/appointments" \
  -H "Content-Type: application/json" \
  -H "Cookie: {your-session-cookie}" \
  -d '{
    "patient": {
      "id": "existing-patient-id",
      "firstName": "John",
      "lastName": "Doe",
      "phone": "1234567890",
      "gender": "male",
      "dateOfBirth": "1990-01-01"
    },
    "tests": [
      {
        "id": "test-id-1",
        "price": 1000
      }
    ],
    "slot": {
      "date": "2026-01-26",
      "startTime": "02:00 PM",
      "capacityBlockId": "capacity-block-id"
    },
    "payment": {
      "amount": 500,
      "method": "upi"
    },
    "bookingType": "scheduled"
  }'
```

**Expected Response** (200 OK):

```json
{
  "success": true,
  "appointmentId": "appointment-id",
  "appointmentNumber": "APT-20260126-123460",
  "patientId": "existing-patient-id"
}
```

**Verification**:

- Appointment created with payment status "PARTIAL"
- Paid amount: 500
- Balance amount: 500
- Payment timing: "advance"

---

## Error Scenarios

### Error Test 1: Missing Required Fields

**Request**:

```bash
curl -X POST "http://localhost:3000/api/appointments" \
  -H "Content-Type: application/json" \
  -H "Cookie: {your-session-cookie}" \
  -d '{
    "patient": {
      "firstName": "John"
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
      "path": ["tests"],
      "message": "At least one test is required"
    }
  ]
}
```

---

### Error Test 2: Walk-in Without Payment

**Request**:

```bash
curl -X POST "http://localhost:3000/api/appointments" \
  -H "Content-Type: application/json" \
  -H "Cookie: {your-session-cookie}" \
  -d '{
    "patient": {
      "id": "existing-patient-id",
      "firstName": "John",
      "lastName": "Doe",
      "phone": "1234567890",
      "gender": "male",
      "dateOfBirth": "1990-01-01"
    },
    "tests": [
      {
        "id": "test-id-1",
        "price": 500
      }
    ],
    "slot": {
      "date": "2026-01-26",
      "startTime": "03:00 PM",
      "capacityBlockId": "capacity-block-id"
    },
    "bookingType": "walk_in"
  }'
```

**Expected Response** (400 Bad Request):

```json
{
  "error": "Walk-in appointments require full payment"
}
```

---

### Error Test 3: Scheduled Appointment Without Capacity Block

**Request**:

```bash
curl -X POST "http://localhost:3000/api/appointments" \
  -H "Content-Type: application/json" \
  -H "Cookie: {your-session-cookie}" \
  -d '{
    "patient": {
      "id": "existing-patient-id",
      "firstName": "John",
      "lastName": "Doe",
      "phone": "1234567890",
      "gender": "male",
      "dateOfBirth": "1990-01-01"
    },
    "tests": [
      {
        "id": "test-id-1",
        "price": 500
      }
    ],
    "slot": {
      "date": "2026-01-26",
      "startTime": "04:00 PM"
    },
    "bookingType": "scheduled"
  }'
```

**Expected Response** (400 Bad Request):

```json
{
  "error": "Capacity block is required for clinic appointments"
}
```

---

### Error Test 4: Invalid Gender Value

**Request**:

```bash
curl -X POST "http://localhost:3000/api/appointments" \
  -H "Content-Type: application/json" \
  -H "Cookie: {your-session-cookie}" \
  -d '{
    "patient": {
      "firstName": "John",
      "lastName": "Doe",
      "phone": "1234567890",
      "gender": "unknown",
      "dateOfBirth": "1990-01-01"
    },
    "tests": [
      {
        "id": "test-id-1",
        "price": 500
      }
    ],
    "slot": {
      "date": "2026-01-26",
      "startTime": "05:00 PM",
      "capacityBlockId": "capacity-block-id"
    }
  }'
```

**Expected Response** (400 Bad Request):

```json
{
  "error": "Validation error",
  "details": [
    {
      "path": ["patient", "gender"],
      "message": "Gender must be male, female, or other"
    }
  ]
}
```

---

### Error Test 5: Unauthorized Access

**Request**:

```bash
curl -X POST "http://localhost:3000/api/appointments" \
  -H "Content-Type: application/json" \
  -d '{
    "patient": {
      "id": "existing-patient-id",
      "firstName": "John",
      "lastName": "Doe",
      "phone": "1234567890",
      "gender": "male",
      "dateOfBirth": "1990-01-01"
    },
    "tests": [
      {
        "id": "test-id-1",
        "price": 500
      }
    ],
    "slot": {
      "date": "2026-01-26",
      "startTime": "06:00 PM",
      "capacityBlockId": "capacity-block-id"
    }
  }'
```

**Expected Response** (401 Unauthorized):

```json
{
  "error": "Unauthorized"
}
```

---

### Error Test 6: Insufficient Capacity

**Request**: (Use a capacity block that's already full)

```bash
curl -X POST "http://localhost:3000/api/appointments" \
  -H "Content-Type: application/json" \
  -H "Cookie: {your-session-cookie}" \
  -d '{
    "patient": {
      "id": "existing-patient-id",
      "firstName": "John",
      "lastName": "Doe",
      "phone": "1234567890",
      "gender": "male",
      "dateOfBirth": "1990-01-01"
    },
    "tests": [
      {
        "id": "test-id-1",
        "price": 500
      }
    ],
    "slot": {
      "date": "2026-01-26",
      "startTime": "07:00 PM",
      "capacityBlockId": "full-capacity-block-id"
    },
    "bookingType": "scheduled"
  }'
```

**Expected Response** (400 Bad Request):

```json
{
  "error": "Insufficient capacity. Required: 1, Available: 0"
}
```

---

## UI Testing

### Test via Dashboard

1. Navigate to Appointments page
2. Click "New Appointment" button
3. Fill in patient details (or select existing patient)
4. Select tests from the list
5. Choose appointment type (scheduled/walk-in/home collection)
6. Select date and time slot
7. Enter payment details (if applicable)
8. Click "Create Appointment"

**Expected Behavior**:

- Form validates all required fields
- Shows available slots based on capacity
- Calculates total amount correctly
- Shows payment options based on booking type
- Creates appointment successfully
- Shows success message with appointment number
- Redirects to appointment details or list

---

## Socket.IO Event Verification

After creating an appointment, verify the following events are emitted:

1. **appointmentCreated** event:
   - Contains appointment ID
   - Contains appointment number
   - Contains patient details
   - Contains test details

2. **patientCreated** event (if new patient):
   - Contains patient ID
   - Contains MRN
   - Contains patient name
   - Contains phone number

**Verification Method**:

- Open browser console
- Monitor Socket.IO events
- Create appointment
- Verify events received in real-time

---

## Database Verification

After successful appointment creation, verify in database:

1. **Appointment Table**:
   - Record created with correct tenant ID
   - Appointment number generated
   - Status set to "scheduled"
   - Payment details recorded correctly
   - Capacity block linked (if applicable)

2. **Patient Table** (if new patient):
   - Record created with MRN
   - All details saved correctly
   - Linked to tenant

3. **LabOrder Table**:
   - Record created and linked to appointment
   - Test items created
   - Collection mode set correctly
   - Checked-in status for walk-in

4. **CapacityBlock Table**:
   - Available capacity decreased
   - Reserved capacity increased

5. **HomeCollectionSlot Table** (if home collection):
   - Slot marked as booked
   - Linked to appointment

---

## Performance Testing

Test the endpoint under load:

1. Create 10 appointments simultaneously
2. Verify all succeed without race conditions
3. Verify capacity management works correctly
4. Verify appointment numbers are unique

---

## Regression Testing

Verify existing functionality still works:

1. Existing appointments display correctly
2. Appointment filtering works
3. Appointment details page loads
4. Patient search works
5. Test selection works
6. Slot availability calculation works

---

## Checklist

- [ ] Test 1: Scheduled appointment with existing patient
- [ ] Test 2: Walk-in appointment with new patient
- [ ] Test 3: Home collection appointment
- [ ] Test 4: Appointment with multiple tests
- [ ] Test 5: Appointment with partial payment
- [ ] Error Test 1: Missing required fields
- [ ] Error Test 2: Walk-in without payment
- [ ] Error Test 3: Scheduled without capacity block
- [ ] Error Test 4: Invalid gender value
- [ ] Error Test 5: Unauthorized access
- [ ] Error Test 6: Insufficient capacity
- [ ] UI testing via dashboard
- [ ] Socket.IO events verification
- [ ] Database verification
- [ ] Performance testing
- [ ] Regression testing

---

## Notes

- All tests should be performed in a development/staging environment
- Use valid test data from your system
- Replace placeholder IDs with actual IDs from your database
- Verify Socket.IO events in browser console
- Check database records after each test
- Test with different user roles if applicable
- Verify tenant isolation (appointments only visible to correct tenant)

---

## Approval

After completing all tests, confirm:

- [ ] All success scenarios work correctly
- [ ] All error scenarios return appropriate errors
- [ ] UI functions as expected
- [ ] Socket.IO events emit correctly
- [ ] Database records created correctly
- [ ] No raw database queries in API route
- [ ] Template compliance verified
- [ ] Behavior matches pre-refactoring version

**Tester Signature**: **\*\*\*\***\_\_\_**\*\*\*\***

**Date**: **\*\*\*\***\_\_\_**\*\*\*\***

**Approved**: [ ] Yes [ ] No

**Comments**: **\*\*\*\***\_\_\_**\*\*\*\***
