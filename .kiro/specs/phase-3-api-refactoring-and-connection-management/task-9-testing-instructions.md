# Manual Testing Instructions: GET /api/imaging/[id]

## Overview

This document provides comprehensive manual testing instructions for the **newly created** GET /api/imaging/[id] endpoint. This endpoint retrieves a single imaging service by ID using the `ImagingServiceService.getImagingServiceById()` service method.

**Note:** This is a NEW endpoint that didn't exist before. It follows REST best practices for resource retrieval.

## Prerequisites

1. **Authentication:** You must be logged in with a valid user account
2. **Test Data:** Your tenant should have at least one imaging service configured
3. **Service ID:** You'll need a valid imaging service ID for testing
4. **Test Environment:** Ensure the development server is running

## Getting a Test Service ID

Before testing, you need to get a valid imaging service ID:

```bash
# First, get the list of imaging services
curl -X GET "http://localhost:3000/api/imaging" \
  -H "Cookie: your-session-cookie-here" \
  -H "Content-Type: application/json"

# Copy an ID from the response, e.g., "clx123abc..."
```

## Test Cases

### Test 1: Retrieve Single Imaging Service (Happy Path)

**Purpose:** Verify that the endpoint returns a specific imaging service by ID

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging/clx123abc..." \
  -H "Cookie: your-session-cookie-here" \
  -H "Content-Type: application/json"
```

**Alternative (using browser):**

1. Log in to the diagnostic center portal
2. Open browser DevTools > Console
3. Run:

```javascript
fetch("/api/imaging/clx123abc...", {
  method: "GET",
  credentials: "include",
})
  .then((r) => r.json())
  .then(console.log);
```

**Expected Response:**

- **Status Code:** 200 OK
- **Response Body:** Single imaging service object

```json
{
  "id": "clx123abc...",
  "tenantId": "tenant_123",
  "code": "XRAY_CHEST_001",
  "name": "Chest X-Ray",
  "category": "xray",
  "subCategory": "chest_xray",
  "mrp": 500.0,
  "b2bPrice": 400.0,
  "gstRate": 5.0,
  "hsnCode": "9018",
  "testingDuration": 15,
  "requiresAppointment": true,
  "requiresContrast": false,
  "requiresFasting": false,
  "morningOnly": false,
  "preparation": null,
  "requiresConsent": false,
  "radiationExposure": "Low",
  "equipmentId": "eq_123",
  "turnaroundTime": 2,
  "capacityWeight": 2,
  "isActive": true,
  "createdAt": "2024-01-15T10:00:00.000Z",
  "updatedAt": "2024-01-15T10:00:00.000Z",
  "equipment": {
    "id": "eq_123",
    "name": "X-Ray Machine 1",
    "type": "xray"
  }
}
```

**Validation Points:**

- ✅ Response is a single object (not an array)
- ✅ Object contains all expected fields
- ✅ Equipment relation is included with id, name, and type
- ✅ ID matches the requested ID
- ✅ tenantId matches your tenant
- ✅ All field types match the schema

---

### Test 2: Service Not Found (Invalid ID)

**Purpose:** Verify 404 response when service doesn't exist

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging/invalid_id_12345" \
  -H "Cookie: your-session-cookie-here" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- **Status Code:** 404 Not Found
- **Response Body:**

```json
{
  "error": "Imaging service not found"
}
```

**Validation Points:**

- ✅ Returns 404 status code
- ✅ Returns appropriate error message
- ✅ No data is leaked

---

### Test 3: Unauthorized Access (No Authentication)

**Purpose:** Verify that unauthenticated requests are rejected

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging/clx123abc..." \
  -H "Content-Type: application/json"
```

**Expected Response:**

- **Status Code:** 401 Unauthorized
- **Response Body:**

```json
{
  "error": "Unauthorized"
}
```

**Validation Points:**

- ✅ Returns 401 status code
- ✅ Returns error message
- ✅ No data is leaked

---

### Test 4: Tenant Isolation (Cross-Tenant Access)

**Purpose:** Verify that users cannot access imaging services from other tenants

**Setup:**

1. Get an imaging service ID from Tenant A
2. Log in as a user from Tenant B
3. Try to access Tenant A's service

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging/tenant_a_service_id" \
  -H "Cookie: tenant-b-session-cookie" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- **Status Code:** 404 Not Found
- **Response Body:**

```json
{
  "error": "Imaging service not found"
}
```

**Validation Points:**

- ✅ Returns 404 (not 403) to avoid information disclosure
- ✅ Service from another tenant is not accessible
- ✅ No tenant information is leaked

---

### Test 5: Equipment Relation - Service Without Equipment

**Purpose:** Verify handling of imaging services without equipment

**Setup:**

- Get ID of an imaging service that has equipmentId = null

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging/service_without_equipment_id" \
  -H "Cookie: your-session-cookie-here" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- **Status Code:** 200 OK
- **Response Body:** Service with null equipment

```json
{
  "id": "clx456def...",
  "code": "SONO_ABD_001",
  "name": "Abdominal Sonography",
  "equipmentId": null,
  "equipment": null,
  ...
}
```

**Validation Points:**

- ✅ Service is returned successfully
- ✅ equipment field is null (not missing)
- ✅ No errors occur due to missing equipment relation

---

### Test 6: Equipment Relation - Service With Equipment

**Purpose:** Verify equipment relation is properly included

**Setup:**

- Get ID of an imaging service that has equipment assigned

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging/service_with_equipment_id" \
  -H "Cookie: your-session-cookie-here" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- **Status Code:** 200 OK
- **Response Body:** Service with equipment details

```json
{
  "id": "clx789ghi...",
  "equipmentId": "eq_456",
  "equipment": {
    "id": "eq_456",
    "name": "CT Scanner 1",
    "type": "ct"
  },
  ...
}
```

**Validation Points:**

- ✅ Equipment object is included
- ✅ Equipment has id, name, and type fields
- ✅ Equipment ID matches equipmentId field

---

### Test 7: Response Time Performance

**Purpose:** Verify acceptable response time for single service retrieval

**Request:**

```bash
time curl -X GET "http://localhost:3000/api/imaging/clx123abc..." \
  -H "Cookie: your-session-cookie-here" \
  -H "Content-Type: application/json"
```

**Expected:**

- **Response Time:** < 200ms
- **Status Code:** 200 OK

**Validation Points:**

- ✅ Response is fast (< 200ms)
- ✅ No timeout errors
- ✅ Data is returned correctly

---

### Test 8: Database Connection Management

**Purpose:** Verify proper connection handling for single service retrieval

**Request:**
Make multiple rapid requests for different services:

```bash
for id in service_id_1 service_id_2 service_id_3; do
  curl -X GET "http://localhost:3000/api/imaging/$id" \
    -H "Cookie: your-session-cookie-here" \
    -H "Content-Type: application/json" &
done
wait
```

**Expected Behavior:**

- All requests complete successfully
- No "too many connections" errors
- Check connection health:

```bash
curl -X GET "http://localhost:3000/api/health/connections"
```

**Validation Points:**

- ✅ All requests return 200 OK or 404 (if ID invalid)
- ✅ No connection pool exhaustion
- ✅ Connection count returns to baseline
- ✅ No connection leak warnings in logs

---

### Test 9: Error Handling - Database Unavailable

**Purpose:** Verify graceful error handling when database is unavailable

**Setup:**

- Temporarily stop the database or break the connection

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging/clx123abc..." \
  -H "Cookie: your-session-cookie-here" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- **Status Code:** 500 Internal Server Error
- **Response Body:**

```json
{
  "error": "Failed to fetch imaging service"
}
```

**Validation Points:**

- ✅ Returns 500 status code
- ✅ Returns user-friendly error message
- ✅ Error is logged to console
- ✅ No sensitive information leaked

---

## Edge Cases to Test

### Edge Case 1: Very Long ID String

**Purpose:** Verify handling of unusually long ID strings

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging/very_long_id_string_that_goes_on_and_on..." \
  -H "Cookie: your-session-cookie-here"
```

**Expected:** 404 Not Found (ID doesn't exist)

---

### Edge Case 2: Special Characters in ID

**Purpose:** Verify handling of special characters

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging/id-with-special-chars-!@#" \
  -H "Cookie: your-session-cookie-here"
```

**Expected:** 404 Not Found (ID doesn't exist)

---

### Edge Case 3: Empty ID

**Purpose:** Verify handling of empty ID parameter

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging/" \
  -H "Cookie: your-session-cookie-here"
```

**Expected:** This should route to the list endpoint (GET /api/imaging) and return all services

---

## Integration Testing

### Test: GET by ID Returns Same Data as List

**Purpose:** Verify consistency between list and single retrieval

**Steps:**

1. Get all imaging services:

```bash
curl -X GET "http://localhost:3000/api/imaging" \
  -H "Cookie: your-session-cookie-here" > all-services.json
```

2. Extract an ID from the list and get that specific service:

```bash
curl -X GET "http://localhost:3000/api/imaging/clx123abc..." \
  -H "Cookie: your-session-cookie-here" > single-service.json
```

3. Compare the data:

```bash
# The single service should match the corresponding object in the list
```

**Validation Points:**

- ✅ All fields match between list and single retrieval
- ✅ Equipment relation is identical
- ✅ No data discrepancies

---

## Success Criteria

The implementation is successful if:

- ✅ Test 1 passes (happy path retrieval)
- ✅ Test 2 passes (404 for invalid ID)
- ✅ Test 3 passes (401 for unauthorized)
- ✅ Test 4 passes (tenant isolation)
- ✅ Test 5 & 6 pass (equipment relation handling)
- ✅ Test 7 passes (performance < 200ms)
- ✅ Test 8 passes (connection management)
- ✅ Test 9 passes (error handling)
- ✅ All edge cases handled correctly
- ✅ Integration test shows data consistency
- ✅ No TypeScript errors
- ✅ No console errors
- ✅ No connection leaks

---

## Troubleshooting

### Issue: 404 for Valid ID

**Possible Causes:**

- ID belongs to different tenant
- Service was deleted
- Wrong ID copied

**Solution:**

- Verify ID exists in database
- Check tenantId matches
- Get fresh ID from list endpoint

---

### Issue: Equipment is null when it should exist

**Possible Causes:**

- Equipment was deleted
- equipmentId is null in database
- Equipment doesn't belong to tenant

**Solution:**

- Check equipment table
- Verify equipmentId field
- Verify equipment tenant ownership

---

### Issue: 500 Internal Server Error

**Possible Causes:**

- Database connection issue
- Service method error
- Invalid ID format causing database error

**Solution:**

- Check server logs for detailed error
- Verify database is running
- Check ID format is valid

---

## Notes for Tester

1. **New Endpoint:** This is a newly created endpoint, so there's no "before" behavior to compare
2. **REST Pattern:** This follows standard REST conventions for GET by ID
3. **Tenant Isolation:** Critical to verify - users should never see other tenants' services
4. **Equipment Relation:** Test both with and without equipment
5. **Performance:** Single service retrieval should be very fast
6. **Connection Health:** Monitor during testing to ensure no leaks

---

## Reporting Issues

If you encounter any issues during testing, please report:

1. **Test Case:** Which test case failed
2. **Request:** Exact request made (curl command or browser request)
3. **Expected:** What you expected to happen
4. **Actual:** What actually happened
5. **Service ID:** The ID you were testing with
6. **Logs:** Any relevant server logs or console errors
7. **Environment:** Browser, OS, Node version, etc.
