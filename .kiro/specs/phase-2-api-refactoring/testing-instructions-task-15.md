# Manual Testing Instructions: POST /api/imaging-orders

## Overview

This document provides manual testing instructions for the newly created POST /api/imaging-orders endpoint.

## Prerequisites

- Server running on `http://localhost:3000` (or your configured port)
- Valid authentication token
- At least one existing patient in the database
- At least one imaging service configured in the system

## Test Environment Setup

### Get Authentication Token

```bash
# Login to get authentication token
# Replace with your actual login credentials
curl -X POST "http://localhost:3000/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "your-email@example.com",
    "password": "your-password"
  }'
```

Save the token from the response for use in subsequent requests.

### Get Existing Patient ID

```bash
# Get list of patients to find a valid patient ID
curl -X GET "http://localhost:3000/api/patients" \
  -H "Authorization: Bearer {YOUR_TOKEN}"
```

Note down a patient ID from the response.

### Get Imaging Service ID

```bash
# Get list of imaging services
curl -X GET "http://localhost:3000/api/imaging-services" \
  -H "Authorization: Bearer {YOUR_TOKEN}"
```

Note down a service ID, name, category, and price.

---

## Test Cases

### Test 1: Create Imaging Order - Minimal Required Fields

**Purpose**: Verify that an imaging order can be created with only required fields.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/imaging-orders" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{
    "patientId": "{PATIENT_ID}",
    "items": [
      {
        "serviceId": "{SERVICE_ID}",
        "serviceName": "X-Ray Chest PA",
        "category": "xray",
        "price": 500
      }
    ]
  }'
```

**Expected Response**:

- Status: `201 Created`
- Body should contain:
  - `id` (string)
  - `orderNumber` (format: `IMG-{timestamp}-{random}`)
  - `queueToken` (format: `I001`, `I002`, etc.)
  - `patientId` (matches request)
  - `status` (should be `"scheduled"`)
  - `priority` (should be `"routine"`)
  - `amount` (should equal sum of item prices: 500)
  - `paymentStatus` (should be `"pending"`)
  - `items` array with one item
  - `patient` object with patient details
  - `createdAt` (ISO date string)
  - `updatedAt` (ISO date string)

**Validation**:

- ✅ Order created successfully
- ✅ Queue token generated (e.g., I001)
- ✅ Order number generated with correct format
- ✅ Total amount calculated correctly
- ✅ Status set to "scheduled"
- ✅ Patient details included in response

---

### Test 2: Create Imaging Order - Multiple Items

**Purpose**: Verify that an imaging order can be created with multiple imaging items.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/imaging-orders" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{
    "patientId": "{PATIENT_ID}",
    "items": [
      {
        "serviceId": "{SERVICE_ID_1}",
        "serviceName": "X-Ray Chest PA",
        "category": "xray",
        "price": 500
      },
      {
        "serviceId": "{SERVICE_ID_2}",
        "serviceName": "Ultrasound Abdomen",
        "category": "sonography",
        "price": 1200
      }
    ]
  }'
```

**Expected Response**:

- Status: `201 Created`
- Body should contain:
  - `amount` (should equal 500 + 1200 = 1700)
  - `items` array with two items
  - All other fields as in Test 1

**Validation**:

- ✅ Order created with multiple items
- ✅ Total amount calculated correctly (1700)
- ✅ Both items present in response

---

### Test 3: Create Imaging Order - All Optional Fields

**Purpose**: Verify that an imaging order can be created with all optional fields.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/imaging-orders" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{
    "patientId": "{PATIENT_ID}",
    "referringProviderId": "{PROVIDER_ID}",
    "clinicalIndication": "Suspected pneumonia, chest pain",
    "items": [
      {
        "serviceId": "{SERVICE_ID}",
        "serviceName": "X-Ray Chest PA",
        "category": "xray",
        "price": 500
      }
    ],
    "checkedInAt": "2026-01-25T10:30:00.000Z",
    "queueJoinedAt": "2026-01-25T10:35:00.000Z"
  }'
```

**Expected Response**:

- Status: `201 Created`
- Body should contain:
  - `referringProviderId` (matches request)
  - `clinicalIndication` (matches request)
  - `checkedInAt` (matches request)
  - `queueJoinedAt` (matches request)
  - `referringProvider` object (if provider exists)
  - All other fields as in Test 1

**Validation**:

- ✅ Order created with all optional fields
- ✅ Clinical indication saved correctly
- ✅ Referring provider associated
- ✅ Workflow timestamps saved

---

### Test 4: Validation Error - Missing Patient ID

**Purpose**: Verify that validation fails when patient ID is missing.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/imaging-orders" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{
    "items": [
      {
        "serviceId": "{SERVICE_ID}",
        "serviceName": "X-Ray Chest PA",
        "category": "xray",
        "price": 500
      }
    ]
  }'
```

**Expected Response**:

- Status: `400 Bad Request`
- Body should contain:
  - `error: "Validation error"`
  - `details` array with validation errors
  - `message` containing "patientId: Patient ID is required"

**Validation**:

- ✅ Request rejected with 400 status
- ✅ Error message indicates missing patient ID

---

### Test 5: Validation Error - Empty Items Array

**Purpose**: Verify that validation fails when items array is empty.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/imaging-orders" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{
    "patientId": "{PATIENT_ID}",
    "items": []
  }'
```

**Expected Response**:

- Status: `400 Bad Request`
- Body should contain:
  - `error: "Validation error"`
  - `message` containing "At least one item is required"

**Validation**:

- ✅ Request rejected with 400 status
- ✅ Error message indicates items array must not be empty

---

### Test 6: Validation Error - Invalid Item Price

**Purpose**: Verify that validation fails when item price is not positive.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/imaging-orders" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{
    "patientId": "{PATIENT_ID}",
    "items": [
      {
        "serviceId": "{SERVICE_ID}",
        "serviceName": "X-Ray Chest PA",
        "category": "xray",
        "price": -500
      }
    ]
  }'
```

**Expected Response**:

- Status: `400 Bad Request`
- Body should contain:
  - `error: "Validation error"`
  - `message` containing "Price must be positive"

**Validation**:

- ✅ Request rejected with 400 status
- ✅ Error message indicates price must be positive

---

### Test 7: Validation Error - Invalid Date Format

**Purpose**: Verify that validation fails when date format is invalid.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/imaging-orders" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{
    "patientId": "{PATIENT_ID}",
    "items": [
      {
        "serviceId": "{SERVICE_ID}",
        "serviceName": "X-Ray Chest PA",
        "category": "xray",
        "price": 500
      }
    ],
    "checkedInAt": "invalid-date"
  }'
```

**Expected Response**:

- Status: `400 Bad Request`
- Body should contain:
  - `error: "Validation error"`
  - `message` containing date validation error

**Validation**:

- ✅ Request rejected with 400 status
- ✅ Error message indicates invalid date format

---

### Test 8: Error - Patient Not Found

**Purpose**: Verify that appropriate error is returned when patient doesn't exist.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/imaging-orders" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{
    "patientId": "non-existent-patient-id",
    "items": [
      {
        "serviceId": "{SERVICE_ID}",
        "serviceName": "X-Ray Chest PA",
        "category": "xray",
        "price": 500
      }
    ]
  }'
```

**Expected Response**:

- Status: `404 Not Found` or `500 Internal Server Error` (depending on database error)
- Body should contain:
  - `error` message indicating patient not found or database error

**Validation**:

- ✅ Request fails appropriately
- ✅ Error message is descriptive

---

### Test 9: Unauthorized Access

**Purpose**: Verify that authentication is required.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/imaging-orders" \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "{PATIENT_ID}",
    "items": [
      {
        "serviceId": "{SERVICE_ID}",
        "serviceName": "X-Ray Chest PA",
        "category": "xray",
        "price": 500
      }
    ]
  }'
```

**Expected Response**:

- Status: `401 Unauthorized`
- Body should contain:
  - `error: "Unauthorized"`

**Validation**:

- ✅ Request rejected without authentication
- ✅ 401 status returned

---

### Test 10: Queue Token Uniqueness

**Purpose**: Verify that queue tokens are unique and increment correctly.

**Request**: Create multiple imaging orders in succession (repeat Test 1 three times)

**Expected Response**:

- First order: `queueToken: "I001"` (or next available number)
- Second order: `queueToken: "I002"`
- Third order: `queueToken: "I003"`

**Validation**:

- ✅ Queue tokens increment sequentially
- ✅ No duplicate tokens generated
- ✅ Tokens reset daily (test on different days if possible)

---

### Test 11: Verify Order in Database

**Purpose**: Verify that created order can be retrieved via GET endpoint.

**Request**:

```bash
# First, create an order (use Test 1)
# Note the order ID from the response

# Then retrieve it
curl -X GET "http://localhost:3000/api/imaging-orders/{ORDER_ID}" \
  -H "Authorization: Bearer {YOUR_TOKEN}"
```

**Expected Response**:

- Status: `200 OK`
- Body should match the created order details

**Validation**:

- ✅ Order can be retrieved by ID
- ✅ All fields match the creation response

---

### Test 12: Verify Order in List

**Purpose**: Verify that created order appears in the orders list.

**Request**:

```bash
# Create an order (use Test 1)
# Note the patient ID

# Then list orders for that patient
curl -X GET "http://localhost:3000/api/imaging-orders?patientId={PATIENT_ID}" \
  -H "Authorization: Bearer {YOUR_TOKEN}"
```

**Expected Response**:

- Status: `200 OK`
- Body should contain array with the created order

**Validation**:

- ✅ Order appears in filtered list
- ✅ Order details are correct

---

## Edge Cases to Test

### Edge Case 1: Large Number of Items

Create an order with 10+ items to verify the system handles multiple items correctly.

### Edge Case 2: Special Characters in Clinical Indication

Test with clinical indication containing special characters, line breaks, etc.

### Edge Case 3: Concurrent Order Creation

Create multiple orders simultaneously (using parallel requests) to verify queue token generation handles race conditions correctly.

### Edge Case 4: Order Creation at Midnight

Test order creation around midnight to verify queue token date handling and daily reset.

---

## Success Criteria

All tests should pass with expected responses. Specifically:

✅ **Test 1-3**: Orders created successfully with correct data
✅ **Test 4-7**: Validation errors caught and reported correctly
✅ **Test 8**: Patient not found error handled appropriately
✅ **Test 9**: Authentication enforced
✅ **Test 10**: Queue tokens unique and sequential
✅ **Test 11-12**: Created orders retrievable via GET endpoints

---

## Troubleshooting

### Issue: 401 Unauthorized

- Verify authentication token is valid and not expired
- Check that token is included in Authorization header
- Ensure user has tenantId

### Issue: 404 Patient Not Found

- Verify patient ID exists in database
- Check that patient belongs to the same tenant

### Issue: 500 Internal Server Error

- Check server logs for detailed error message
- Verify database connection is working
- Ensure all required services are running

### Issue: Queue Token Not Generated

- Check that queueDate is being set correctly
- Verify PostgreSQL advisory locks are working
- Check for database transaction errors

---

## Notes

- Replace `{YOUR_TOKEN}`, `{PATIENT_ID}`, `{SERVICE_ID}`, etc. with actual values from your environment
- All timestamps should be in ISO 8601 format
- Queue tokens reset daily per tenant
- The endpoint uses rate limiting (30 requests per minute)

---

## Approval

After completing all tests, please confirm:

- [ ] All required tests passed
- [ ] Edge cases tested
- [ ] Error handling verified
- [ ] Queue token generation working correctly
- [ ] Orders retrievable via GET endpoints
- [ ] No unexpected errors or issues

**Tester Name**: **\*\***\_\_\_**\*\***
**Date**: **\*\***\_\_\_**\*\***
**Approval**: ☐ Approved ☐ Needs Changes

**Comments**:

---

---

---
