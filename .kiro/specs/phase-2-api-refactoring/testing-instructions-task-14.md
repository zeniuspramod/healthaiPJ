# Manual Testing Instructions: GET /api/imaging-orders/[id]

## Overview

This document provides manual testing instructions for the newly created GET /api/imaging-orders/[id] endpoint.

## Prerequisites

- Authenticated user session with valid tenantId
- At least one imaging order exists in the database
- Access to API testing tool (curl, Postman, or browser DevTools)

## Test Scenarios

### Test 1: Retrieve Existing Imaging Order (Happy Path)

**Purpose**: Verify that a valid imaging order can be retrieved with all related data

**Request**:

```bash
curl -X GET "http://localhost:3000/api/imaging-orders/{valid-order-id}" \
  -H "Cookie: {your-session-cookie}" \
  -H "Content-Type: application/json"
```

**Expected Response**:

- Status: `200 OK`
- Body: Imaging order object with complete data

```json
{
  "id": "clx...",
  "tenantId": "tenant-123",
  "orderNumber": "IMG-...",
  "patientId": "patient-123",
  "serviceId": "service-123",
  "serviceName": "X-Ray Chest",
  "category": "xray",
  "clinicalIndication": "Chest pain evaluation",
  "referringProviderId": "provider-123",
  "status": "scheduled",
  "priority": "routine",
  "amount": 500.00,
  "paymentStatus": "pending",
  "queueToken": "I001",
  "createdAt": "2026-01-25T...",
  "updatedAt": "2026-01-25T...",
  "patient": {
    "id": "patient-123",
    "firstName": "John",
    "lastName": "Doe",
    "mrn": "MRN001",
    ...
  },
  "items": [
    {
      "id": "item-123",
      "imagingOrderId": "clx...",
      "serviceId": "service-123",
      "serviceName": "X-Ray Chest",
      "category": "xray",
      "price": 500.00
    }
  ],
  "referringProvider": {
    "id": "provider-123",
    "name": "Dr. Smith",
    "type": "external",
    ...
  }
}
```

**Validation**:

- ✅ Response status is 200
- ✅ All imaging order fields are present
- ✅ Patient object is included with correct data
- ✅ Items array is included with all order items
- ✅ Referring provider is included (if exists)
- ✅ All timestamps are valid ISO 8601 format

---

### Test 2: Retrieve Order with No Referring Provider

**Purpose**: Verify that orders without a referring provider are handled correctly

**Request**:

```bash
curl -X GET "http://localhost:3000/api/imaging-orders/{order-id-without-provider}" \
  -H "Cookie: {your-session-cookie}" \
  -H "Content-Type: application/json"
```

**Expected Response**:

- Status: `200 OK`
- Body: Imaging order object with `referringProvider: null`

**Validation**:

- ✅ Response status is 200
- ✅ `referringProvider` field is null or not included
- ✅ All other fields are present and valid

---

### Test 3: Retrieve Non-Existent Order (404 Case)

**Purpose**: Verify proper error handling when order doesn't exist

**Request**:

```bash
curl -X GET "http://localhost:3000/api/imaging-orders/non-existent-id-12345" \
  -H "Cookie: {your-session-cookie}" \
  -H "Content-Type: application/json"
```

**Expected Response**:

- Status: `404 Not Found`
- Body:

```json
{
  "error": "Order not found"
}
```

**Validation**:

- ✅ Response status is 404
- ✅ Error message is clear and appropriate
- ✅ No sensitive information leaked

---

### Test 4: Retrieve Order from Different Tenant (Tenant Isolation)

**Purpose**: Verify tenant isolation - users cannot access orders from other tenants

**Request**:

```bash
curl -X GET "http://localhost:3000/api/imaging-orders/{order-id-from-different-tenant}" \
  -H "Cookie: {your-session-cookie}" \
  -H "Content-Type: application/json"
```

**Expected Response**:

- Status: `404 Not Found`
- Body:

```json
{
  "error": "Order not found"
}
```

**Validation**:

- ✅ Response status is 404 (not 403, to avoid information disclosure)
- ✅ Order from different tenant is not accessible
- ✅ No information about the order's existence is revealed

---

### Test 5: Unauthorized Access (No Session)

**Purpose**: Verify authentication is required

**Request**:

```bash
curl -X GET "http://localhost:3000/api/imaging-orders/{valid-order-id}" \
  -H "Content-Type: application/json"
```

(Note: No session cookie provided)

**Expected Response**:

- Status: `401 Unauthorized`
- Body:

```json
{
  "error": "Unauthorized"
}
```

**Validation**:

- ✅ Response status is 401
- ✅ Error message indicates unauthorized access
- ✅ No order data is returned

---

### Test 6: Retrieve Order with Different Statuses

**Purpose**: Verify orders in various states can be retrieved

**Test Cases**:

1. Order with status: `scheduled`
2. Order with status: `in_progress`
3. Order with status: `completed`
4. Order with status: `cancelled`

**Request** (for each status):

```bash
curl -X GET "http://localhost:3000/api/imaging-orders/{order-id-with-status}" \
  -H "Cookie: {your-session-cookie}" \
  -H "Content-Type: application/json"
```

**Expected Response**:

- Status: `200 OK`
- Body: Order object with correct status

**Validation**:

- ✅ All statuses return successfully
- ✅ Status field matches expected value
- ✅ Workflow timestamps are appropriate for status

---

### Test 7: Retrieve Order with Report Data (Completed Order)

**Purpose**: Verify completed orders include report data

**Request**:

```bash
curl -X GET "http://localhost:3000/api/imaging-orders/{completed-order-id}" \
  -H "Cookie: {your-session-cookie}" \
  -H "Content-Type: application/json"
```

**Expected Response**:

- Status: `200 OK`
- Body: Order with findings, impression, and report timestamps

```json
{
  "id": "clx...",
  "status": "completed",
  "findings": "No acute findings...",
  "impression": "Normal chest X-ray",
  "radiologistId": "radiologist-123",
  "reportedAt": "2026-01-25T...",
  "imagingCompletedAt": "2026-01-25T...",
  "reportStartedAt": "2026-01-25T...",
  "imageUrls": ["https://...", "https://..."],
  ...
}
```

**Validation**:

- ✅ Report fields are populated
- ✅ Timestamps are in correct order
- ✅ Image URLs are valid (if present)

---

### Test 8: Performance Test (Response Time)

**Purpose**: Verify acceptable response time

**Request**:

```bash
time curl -X GET "http://localhost:3000/api/imaging-orders/{valid-order-id}" \
  -H "Cookie: {your-session-cookie}" \
  -H "Content-Type: application/json"
```

**Expected Response**:

- Status: `200 OK`
- Response time: < 500ms (typical)

**Validation**:

- ✅ Response time is acceptable
- ✅ No N+1 query issues (check database logs)
- ✅ Proper use of includes for related data

---

## How to Get Test Data

### Get a Valid Order ID:

1. Log into the diagnostic center portal
2. Navigate to Imaging Orders page
3. Click on any order
4. Copy the order ID from the URL or inspect the network requests

### Alternative - Query Database:

```sql
SELECT id, "orderNumber", status, "patientId"
FROM imaging_orders
WHERE "tenantId" = 'your-tenant-id'
LIMIT 5;
```

### Get Session Cookie:

1. Log into the application
2. Open browser DevTools (F12)
3. Go to Application/Storage tab
4. Copy the session cookie value
5. Use in curl commands

---

## Expected Behavior Summary

| Scenario                    | Status Code | Response                             |
| --------------------------- | ----------- | ------------------------------------ |
| Valid order, same tenant    | 200         | Full order object with relations     |
| Non-existent order          | 404         | `{"error": "Order not found"}`       |
| Order from different tenant | 404         | `{"error": "Order not found"}`       |
| No authentication           | 401         | `{"error": "Unauthorized"}`          |
| Server error                | 500         | `{"error": "Internal server error"}` |

---

## Verification Checklist

After completing all tests, verify:

- [ ] GET endpoint returns correct data for valid requests
- [ ] Patient data is included in response
- [ ] Items array is included in response
- [ ] Referring provider is included when present
- [ ] 404 returned for non-existent orders
- [ ] Tenant isolation is enforced (cannot access other tenant's orders)
- [ ] Authentication is required (401 without session)
- [ ] All order statuses work correctly
- [ ] Completed orders include report data
- [ ] Response times are acceptable
- [ ] No raw database queries in API route (verified in code)
- [ ] Service layer method is used (verified in code)
- [ ] Error handling is consistent
- [ ] No sensitive information leaked in errors

---

## Notes

- The PATCH endpoint in the same file still contains raw DB queries and will be refactored in Task 16
- The GET endpoint follows the api-template.ts structure exactly
- All database operations go through ImagingOrderService.getImagingOrderById()
- Tenant isolation is enforced at the service layer

---

## Approval

Once all tests pass and behavior is verified:

- [ ] All test scenarios completed
- [ ] All validations passed
- [ ] No regressions observed
- [ ] Ready to proceed to next task

**Tester Signature**: **\*\*\*\***\_**\*\*\*\***  
**Date**: **\*\*\*\***\_**\*\*\*\***  
**Approval**: ☐ Approved ☐ Changes Requested
