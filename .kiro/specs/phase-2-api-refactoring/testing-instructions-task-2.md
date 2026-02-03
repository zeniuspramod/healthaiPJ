# Manual Testing Instructions: GET /api/lab-orders/[id]

## Overview

This document provides manual testing instructions for the refactored GET /api/lab-orders/[id] API endpoint. The endpoint has been refactored to use `LabOrderService.getLabOrderById()` instead of raw Prisma queries.

## Prerequisites

1. Ensure the diagnostic-center application is running
2. Have valid authentication credentials (user with tenantId)
3. Have at least one lab order in the database to test with
4. Note down a valid lab order ID for testing

## Test Cases

### Test 1: Retrieve Existing Lab Order (Success Case)

**Purpose:** Verify that a valid lab order can be retrieved with all related data

**Request:**

```bash
curl -X GET "http://localhost:3000/api/lab-orders/{ORDER_ID}" \
  -H "Authorization: Bearer {YOUR_AUTH_TOKEN}" \
  -H "Cookie: {YOUR_SESSION_COOKIE}"
```

**Expected Response:**

- Status Code: `200 OK`
- Response Body: JSON object containing:
  - All lab order fields (id, orderNumber, status, etc.)
  - Patient information (firstName, lastName, phone, gender, age, mrn)
  - Order items with:
    - Test details (if item is a test)
    - Package details with nested tests (if item is a package)
    - Test parameters with id, name, code, unit, minValue, maxValue
  - Results array (if any results exist)
  - Samples array (if any samples exist)

**Sample Expected Response Structure:**

```json
{
  "id": "clx...",
  "tenantId": "tenant_...",
  "orderNumber": "ORD-...",
  "patientId": "clx...",
  "status": "pending",
  "priority": "routine",
  "totalAmount": 1500.0,
  "netAmount": 1575.0,
  "paymentStatus": "pending",
  "patient": {
    "id": "clx...",
    "firstName": "John",
    "lastName": "Doe",
    "phone": "+919876543210",
    "gender": "male",
    "age": 35,
    "mrn": "MRN001"
  },
  "items": [
    {
      "id": "clx...",
      "itemType": "test",
      "name": "Complete Blood Count",
      "price": 500.0,
      "test": {
        "id": "clx...",
        "name": "Complete Blood Count",
        "code": "CBC",
        "sampleType": "Blood",
        "parameters": [
          {
            "id": "clx...",
            "name": "Hemoglobin",
            "code": "HGB",
            "unit": "g/dL",
            "minValue": 12.0,
            "maxValue": 16.0
          }
        ]
      }
    }
  ],
  "results": [],
  "samples": []
}
```

**Validation Points:**

- ✅ Response contains all expected fields
- ✅ Patient information is included and complete
- ✅ Items array contains test/package details
- ✅ Test parameters are included with all fields
- ✅ Results and samples arrays are present (even if empty)
- ✅ No database fields are missing
- ✅ Response structure matches previous implementation

---

### Test 2: Retrieve Lab Order with Package Items

**Purpose:** Verify that lab orders with package items return nested test information correctly

**Request:**

```bash
curl -X GET "http://localhost:3000/api/lab-orders/{ORDER_ID_WITH_PACKAGE}" \
  -H "Authorization: Bearer {YOUR_AUTH_TOKEN}" \
  -H "Cookie: {YOUR_SESSION_COOKIE}"
```

**Expected Response:**

- Status Code: `200 OK`
- Response Body: JSON object with items containing package details:

```json
{
  "items": [
    {
      "id": "clx...",
      "itemType": "package",
      "name": "Health Checkup Package",
      "price": 2500.00,
      "package": {
        "id": "clx...",
        "name": "Health Checkup Package",
        "code": "HCP001",
        "tests": [
          {
            "test": {
              "id": "clx...",
              "name": "Complete Blood Count",
              "code": "CBC",
              "parameters": [...]
            }
          },
          {
            "test": {
              "id": "clx...",
              "name": "Lipid Profile",
              "code": "LIPID",
              "parameters": [...]
            }
          }
        ]
      }
    }
  ]
}
```

**Validation Points:**

- ✅ Package details are included
- ✅ Nested tests within package are present
- ✅ Each test has parameters
- ✅ All test fields are populated correctly

---

### Test 3: Retrieve Lab Order with Results and Samples

**Purpose:** Verify that lab orders with results and samples return complete information

**Request:**

```bash
curl -X GET "http://localhost:3000/api/lab-orders/{ORDER_ID_WITH_RESULTS}" \
  -H "Authorization: Bearer {YOUR_AUTH_TOKEN}" \
  -H "Cookie: {YOUR_SESSION_COOKIE}"
```

**Expected Response:**

- Status Code: `200 OK`
- Response Body: JSON object with populated results and samples:

```json
{
  "results": [
    {
      "id": "clx...",
      "reportNumber": "RPT-...",
      "reportDate": "2026-01-24T10:30:00.000Z",
      "status": "verified",
      "hasCriticalValues": false
    }
  ],
  "samples": [
    {
      "id": "clx...",
      "barcodeNumber": "BC-...",
      "sampleType": "Blood",
      "status": "collected",
      "collectedAt": "2026-01-24T09:00:00.000Z",
      "collectedBy": "user_..."
    }
  ]
}
```

**Validation Points:**

- ✅ Results array contains result objects with all fields
- ✅ Samples array contains sample objects with all fields
- ✅ Dates are properly formatted
- ✅ Status values are correct

---

### Test 4: Non-Existent Lab Order (404 Error)

**Purpose:** Verify that requesting a non-existent order returns 404

**Request:**

```bash
curl -X GET "http://localhost:3000/api/lab-orders/non_existent_id_12345" \
  -H "Authorization: Bearer {YOUR_AUTH_TOKEN}" \
  -H "Cookie: {YOUR_SESSION_COOKIE}"
```

**Expected Response:**

- Status Code: `404 Not Found`
- Response Body: `"Order not found"`

**Validation Points:**

- ✅ Status code is 404
- ✅ Error message matches expected text
- ✅ No stack trace or sensitive information exposed

---

### Test 5: Lab Order from Different Tenant (404 Error)

**Purpose:** Verify tenant isolation - users cannot access orders from other tenants

**Request:**

```bash
# Use an order ID that belongs to a different tenant
curl -X GET "http://localhost:3000/api/lab-orders/{OTHER_TENANT_ORDER_ID}" \
  -H "Authorization: Bearer {YOUR_AUTH_TOKEN}" \
  -H "Cookie: {YOUR_SESSION_COOKIE}"
```

**Expected Response:**

- Status Code: `404 Not Found`
- Response Body: `"Order not found"`

**Validation Points:**

- ✅ Status code is 404 (not 403 or 401)
- ✅ Order from different tenant is not accessible
- ✅ Tenant isolation is maintained
- ✅ No information leakage about other tenant's data

---

### Test 6: Unauthorized Access (401 Error)

**Purpose:** Verify that unauthenticated requests are rejected

**Request:**

```bash
curl -X GET "http://localhost:3000/api/lab-orders/{ORDER_ID}"
# No Authorization header or Cookie
```

**Expected Response:**

- Status Code: `401 Unauthorized`
- Response Body: `"Unauthorized"`

**Validation Points:**

- ✅ Status code is 401
- ✅ Error message matches expected text
- ✅ No data is returned

---

### Test 7: Invalid Order ID Format (500 or 404 Error)

**Purpose:** Verify error handling for malformed order IDs

**Request:**

```bash
curl -X GET "http://localhost:3000/api/lab-orders/invalid-format-!@#" \
  -H "Authorization: Bearer {YOUR_AUTH_TOKEN}" \
  -H "Cookie: {YOUR_SESSION_COOKIE}"
```

**Expected Response:**

- Status Code: `404 Not Found` or `500 Internal Server Error`
- Response Body: Error message (exact message may vary)

**Validation Points:**

- ✅ Error is handled gracefully
- ✅ No application crash
- ✅ Error message is logged to console

---

## Browser Testing (Alternative to cURL)

If you prefer to test via browser:

1. **Open Browser DevTools** (F12)
2. **Navigate to Lab Orders page** in the diagnostic-center app
3. **Click on a lab order** to view details
4. **Check Network tab** to see the API request to `/api/lab-orders/[id]`
5. **Verify response** matches expected structure

**Expected Behavior:**

- Lab order details page loads successfully
- All patient information is displayed
- All test/package items are shown
- Results and samples (if any) are displayed
- No console errors

---

## Verification Checklist

After completing all tests, verify:

- [ ] All test cases pass with expected responses
- [ ] Response structure is identical to previous implementation
- [ ] All HTTP status codes match expected values
- [ ] Error messages are consistent with previous behavior
- [ ] Tenant isolation is maintained (Test 5)
- [ ] Authentication is enforced (Test 6)
- [ ] No TypeScript or runtime errors in console
- [ ] No Prisma client imports in API route file
- [ ] Service method is being called correctly
- [ ] All related data (patient, items, results, samples) is loaded

---

## Rollback Plan

If any test fails or unexpected behavior is observed:

1. **Document the failure** with screenshots/logs
2. **Revert changes** to the API route file
3. **Investigate the issue** in the service method
4. **Fix and re-test** before proceeding

---

## Notes

- The refactoring maintains **exact backward compatibility**
- No changes to request/response schemas
- No changes to error handling behavior
- Only the internal implementation has changed (raw Prisma → service layer)
- All business logic remains identical

---

## Approval

After completing all tests successfully:

✅ **I confirm that all test cases pass and the refactored API behaves identically to the previous implementation.**

Tester Name: **\*\*\*\***\_\_\_**\*\*\*\***  
Date: **\*\*\*\***\_\_\_**\*\*\*\***  
Signature: **\*\*\*\***\_\_\_**\*\*\*\***
