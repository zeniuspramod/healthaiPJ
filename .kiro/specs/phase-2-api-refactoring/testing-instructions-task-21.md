# Testing Instructions: Task 21 - GET /api/appointments/[id]

## Overview

This document provides manual testing instructions for the newly created GET /api/appointments/[id] API endpoint.

**Note:** This is a NEW endpoint that was created from scratch, not a refactoring of existing code.

## Prerequisites

1. Ensure the development server is running
2. Have a valid authentication token
3. Have at least one appointment in the database to test with
4. Know the tenant ID you're testing with

## Test Cases

### Test 1: Retrieve Existing Appointment

**Purpose:** Verify that a valid appointment can be retrieved with complete details

**Request:**

```bash
curl -X GET "http://localhost:3000/api/appointments/{APPOINTMENT_ID}" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- Status: 200 OK
- Body: Appointment object with the following structure:

```json
{
  "id": "string",
  "tenantId": "string",
  "appointmentNumber": "string",
  "patientId": "string",
  "patientPhone": "string",
  "bookingType": "scheduled|walk_in|home_collection",
  "appointmentDate": "ISO date string",
  "appointmentTime": "string",
  "serviceType": "string",
  "bookingSource": "string",
  "status": "string",
  "capacityBlockId": "string|null",
  "capacityWeight": number,
  "homeCollectionSlotId": "string|null",
  "collectionAddress": "string|null",
  "collectionPincode": "string|null",
  "collectionLandmark": "string|null",
  "totalAmount": number|null,
  "advanceAmount": number,
  "paidAmount": number,
  "balanceAmount": number|null,
  "paymentStatus": "string",
  "paymentTiming": "string",
  "paymentRequired": boolean,
  "testsConfirmed": boolean,
  "checkedInAt": "ISO date string|null",
  "confirmedAt": "ISO date string|null",
  "cancelledAt": "ISO date string|null",
  "cancellationReason": "string|null",
  "patientNotes": "string|null",
  "chiefComplaint": "string|null",
  "createdAt": "ISO date string",
  "updatedAt": "ISO date string",
  "patient": {
    "id": "string",
    "firstName": "string",
    "lastName": "string",
    "phone": "string",
    "email": "string|null",
    "mrn": "string",
    "gender": "string|null",
    "age": number|null
  }
}
```

**Verification:**

- ✅ Status code is 200
- ✅ Response contains all appointment fields
- ✅ Patient object is included with correct fields
- ✅ All dates are in ISO format
- ✅ Numeric fields have correct types
- ✅ Boolean fields have correct types

---

### Test 2: Retrieve Non-Existent Appointment

**Purpose:** Verify that requesting a non-existent appointment returns 404

**Request:**

```bash
curl -X GET "http://localhost:3000/api/appointments/non-existent-id" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- Status: 404 Not Found
- Body:

```json
{
  "error": "Appointment not found"
}
```

**Verification:**

- ✅ Status code is 404
- ✅ Error message is clear and appropriate

---

### Test 3: Unauthorized Access (No Token)

**Purpose:** Verify that unauthenticated requests are rejected

**Request:**

```bash
curl -X GET "http://localhost:3000/api/appointments/{APPOINTMENT_ID}" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- Status: 401 Unauthorized
- Body:

```json
{
  "error": "Unauthorized"
}
```

**Verification:**

- ✅ Status code is 401
- ✅ Error message indicates unauthorized access

---

### Test 4: Tenant Isolation

**Purpose:** Verify that appointments from other tenants cannot be accessed

**Setup:**

1. Create an appointment for Tenant A
2. Authenticate as a user from Tenant B
3. Try to access Tenant A's appointment

**Request:**

```bash
curl -X GET "http://localhost:3000/api/appointments/{TENANT_A_APPOINTMENT_ID}" \
  -H "Authorization: Bearer {TENANT_B_TOKEN}" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- Status: 404 Not Found
- Body:

```json
{
  "error": "Appointment not found"
}
```

**Verification:**

- ✅ Status code is 404 (not 403, to avoid information leakage)
- ✅ Tenant B cannot access Tenant A's appointment
- ✅ No information about the appointment is revealed

---

### Test 5: Different Appointment Types

**Purpose:** Verify that all appointment types are retrieved correctly

**Test 5a: Scheduled Appointment**

```bash
curl -X GET "http://localhost:3000/api/appointments/{SCHEDULED_APPOINTMENT_ID}" \
  -H "Authorization: Bearer {YOUR_TOKEN}"
```

**Expected:**

- bookingType: "scheduled"
- capacityBlockId: should have a value
- homeCollectionSlotId: should be null

**Test 5b: Walk-in Appointment**

```bash
curl -X GET "http://localhost:3000/api/appointments/{WALKIN_APPOINTMENT_ID}" \
  -H "Authorization: Bearer {YOUR_TOKEN}"
```

**Expected:**

- bookingType: "walk_in"
- paymentRequired: true
- paidAmount: should be greater than 0

**Test 5c: Home Collection Appointment**

```bash
curl -X GET "http://localhost:3000/api/appointments/{HOME_COLLECTION_APPOINTMENT_ID}" \
  -H "Authorization: Bearer {YOUR_TOKEN}"
```

**Expected:**

- bookingType: "home_collection"
- homeCollectionSlotId: should have a value
- collectionAddress: should have a value
- collectionPincode: should have a value

**Verification:**

- ✅ Each appointment type returns correct fields
- ✅ Type-specific fields are populated appropriately

---

### Test 6: Appointment with Different Statuses

**Purpose:** Verify that appointments in different statuses are retrieved correctly

**Test 6a: Scheduled Status**

```bash
curl -X GET "http://localhost:3000/api/appointments/{SCHEDULED_STATUS_ID}" \
  -H "Authorization: Bearer {YOUR_TOKEN}"
```

**Expected:**

- status: "scheduled"
- checkedInAt: null
- confirmedAt: null

**Test 6b: Confirmed Status**

```bash
curl -X GET "http://localhost:3000/api/appointments/{CONFIRMED_STATUS_ID}" \
  -H "Authorization: Bearer {YOUR_TOKEN}"
```

**Expected:**

- status: "confirmed"
- confirmedAt: should have a timestamp

**Test 6c: Cancelled Status**

```bash
curl -X GET "http://localhost:3000/api/appointments/{CANCELLED_STATUS_ID}" \
  -H "Authorization: Bearer {YOUR_TOKEN}"
```

**Expected:**

- status: "cancelled"
- cancelledAt: should have a timestamp
- cancellationReason: should have a value

**Verification:**

- ✅ Status field is correct
- ✅ Status-specific timestamps are populated
- ✅ Cancellation reason is present for cancelled appointments

---

### Test 7: Cache Headers

**Purpose:** Verify that appropriate cache headers are set

**Request:**

```bash
curl -X GET "http://localhost:3000/api/appointments/{APPOINTMENT_ID}" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -v
```

**Expected Response Headers:**

```
Cache-Control: public, s-maxage=60, stale-while-revalidate=120
```

**Verification:**

- ✅ Cache-Control header is present
- ✅ Cache duration is appropriate (60 seconds)
- ✅ Stale-while-revalidate is set (120 seconds)

---

### Test 8: Invalid Appointment ID Format

**Purpose:** Verify handling of malformed appointment IDs

**Request:**

```bash
curl -X GET "http://localhost:3000/api/appointments/" \
  -H "Authorization: Bearer {YOUR_TOKEN}"
```

**Expected Response:**

- Status: 404 Not Found (Next.js routing)

**Verification:**

- ✅ Request is handled gracefully
- ✅ No server errors occur

---

## Integration Testing

### Test 9: End-to-End Flow

**Purpose:** Verify the complete flow from appointment creation to retrieval

**Steps:**

1. Create a new appointment via POST /api/appointments
2. Note the returned appointmentId
3. Retrieve the appointment via GET /api/appointments/[id]
4. Verify all data matches

**Verification:**

- ✅ Created appointment can be retrieved
- ✅ All fields match the creation request
- ✅ Patient details are correctly included
- ✅ Timestamps are set appropriately

---

## Performance Testing

### Test 10: Response Time

**Purpose:** Verify that the API responds within acceptable time limits

**Request:**

```bash
time curl -X GET "http://localhost:3000/api/appointments/{APPOINTMENT_ID}" \
  -H "Authorization: Bearer {YOUR_TOKEN}"
```

**Expected:**

- Response time: < 500ms for local development
- Response time: < 1000ms for production

**Verification:**

- ✅ Response is returned quickly
- ✅ No noticeable delays

---

## Error Handling Testing

### Test 11: Database Connection Error

**Purpose:** Verify graceful handling of database errors

**Setup:** Temporarily stop the database or use an invalid connection

**Expected Response:**

- Status: 500 Internal Server Error
- Body:

```json
{
  "error": "Internal server error"
}
```

**Verification:**

- ✅ Error is caught and handled
- ✅ Appropriate error message is returned
- ✅ Error is logged to console

---

## Checklist

After completing all tests, verify:

- [ ] All test cases pass
- [ ] Authentication is enforced
- [ ] Tenant isolation is maintained
- [ ] Error handling is appropriate
- [ ] Response schema is correct
- [ ] Cache headers are set
- [ ] No raw database queries in API route
- [ ] Service layer is used correctly
- [ ] Template compliance is maintained

---

## Notes

- This is a NEW endpoint, so there's no "before" behavior to compare against
- The endpoint follows the same patterns as other single-record retrieval endpoints (lab orders, imaging orders, patients)
- All fields are verified against the Prisma schema
- Tenant isolation is enforced at the service layer

---

## Troubleshooting

**Issue:** 401 Unauthorized even with valid token

- Check that the token is valid and not expired
- Verify that the user has a tenantId

**Issue:** 404 Not Found for valid appointment

- Verify the appointment ID is correct
- Check that the appointment belongs to the authenticated user's tenant
- Confirm the appointment exists in the database

**Issue:** Missing fields in response

- Check the Prisma schema for field names
- Verify the service method includes all necessary fields
- Check for typos in field names

**Issue:** 500 Internal Server Error

- Check server logs for detailed error messages
- Verify database connection is working
- Check that all required environment variables are set
