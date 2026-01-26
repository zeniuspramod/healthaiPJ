# Manual Testing Instructions: GET /api/imaging

## Overview

This document provides comprehensive manual testing instructions for the refactored GET /api/imaging endpoint. The endpoint has been refactored to use the `ImagingServiceService.getImagingServices()` service method instead of raw database queries.

## Prerequisites

1. **Authentication:** You must be logged in with a valid user account
2. **Tenant Data:** Your tenant should have imaging services configured
3. **Test Environment:** Ensure the development server is running

## Test Cases

### Test 1: Retrieve All Imaging Services (Happy Path)

**Purpose:** Verify that the endpoint returns all imaging services for the authenticated tenant

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging" \
  -H "Cookie: your-session-cookie-here" \
  -H "Content-Type: application/json"
```

**Alternative (using browser):**

1. Log in to the diagnostic center portal
2. Navigate to Settings > Imaging Services (or any page that lists imaging services)
3. Open browser DevTools > Network tab
4. Look for the request to `/api/imaging`

**Expected Response:**

- **Status Code:** 200 OK
- **Response Body:** Array of imaging service objects

```json
[
  {
    "id": "clx...",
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
  },
  {
    "id": "clx...",
    "tenantId": "tenant_123",
    "code": "CT_HEAD_001",
    "name": "CT Scan - Head",
    "category": "ct",
    "subCategory": null,
    "mrp": 3500.0,
    "b2bPrice": 3000.0,
    "gstRate": 5.0,
    "hsnCode": "9018",
    "testingDuration": 30,
    "requiresAppointment": true,
    "requiresContrast": true,
    "requiresFasting": false,
    "morningOnly": false,
    "preparation": "Remove all metal objects",
    "requiresConsent": true,
    "radiationExposure": "Medium",
    "equipmentId": "eq_456",
    "turnaroundTime": 4,
    "capacityWeight": 3,
    "isActive": true,
    "createdAt": "2024-01-15T11:00:00.000Z",
    "updatedAt": "2024-01-15T11:00:00.000Z",
    "equipment": {
      "id": "eq_456",
      "name": "CT Scanner 1",
      "type": "ct"
    }
  }
]
```

**Validation Points:**

- ✅ Response is an array
- ✅ Each object contains all expected fields
- ✅ Equipment relation is included with id, name, and type
- ✅ Results are ordered by createdAt descending (newest first)
- ✅ Only services belonging to your tenant are returned
- ✅ All field types match the schema (strings, numbers, booleans, dates)

---

### Test 2: Empty Result Set

**Purpose:** Verify behavior when tenant has no imaging services

**Setup:**

- Use a tenant account that has no imaging services configured
- Or temporarily delete all imaging services for testing

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging" \
  -H "Cookie: your-session-cookie-here" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- **Status Code:** 200 OK
- **Response Body:** Empty array

```json
[]
```

**Validation Points:**

- ✅ Returns 200 status (not 404)
- ✅ Returns empty array (not null or error)

---

### Test 3: Unauthorized Access (No Authentication)

**Purpose:** Verify that unauthenticated requests are rejected

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging" \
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

### Test 4: Tenant Isolation

**Purpose:** Verify that users can only see their own tenant's imaging services

**Setup:**

1. Create imaging services for Tenant A
2. Create imaging services for Tenant B
3. Log in as a user from Tenant A

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging" \
  -H "Cookie: tenant-a-session-cookie" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- **Status Code:** 200 OK
- **Response Body:** Array containing ONLY Tenant A's imaging services

**Validation Points:**

- ✅ Only services with matching tenantId are returned
- ✅ No services from other tenants are visible
- ✅ Equipment relations also respect tenant boundaries

---

### Test 5: Equipment Relation Handling

**Purpose:** Verify that imaging services without equipment are handled correctly

**Setup:**

- Ensure some imaging services have equipmentId = null

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging" \
  -H "Cookie: your-session-cookie-here" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- **Status Code:** 200 OK
- **Response Body:** Array including services with null equipment

```json
[
  {
    "id": "clx...",
    "code": "SONO_ABD_001",
    "name": "Abdominal Sonography",
    "equipmentId": null,
    "equipment": null,
    ...
  }
]
```

**Validation Points:**

- ✅ Services without equipment are included
- ✅ equipment field is null (not missing)
- ✅ No errors occur due to missing equipment relation

---

### Test 6: Large Dataset Performance

**Purpose:** Verify performance with many imaging services

**Setup:**

- Ensure tenant has 50+ imaging services configured

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging" \
  -H "Cookie: your-session-cookie-here" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- **Status Code:** 200 OK
- **Response Time:** < 500ms
- **Response Body:** Array with all imaging services

**Validation Points:**

- ✅ All services are returned
- ✅ Response time is acceptable
- ✅ No timeout errors
- ✅ Proper ordering maintained

---

### Test 7: Database Connection Management

**Purpose:** Verify that database connections are properly managed

**Request:**
Make multiple rapid requests:

```bash
for i in {1..10}; do
  curl -X GET "http://localhost:3000/api/imaging" \
    -H "Cookie: your-session-cookie-here" \
    -H "Content-Type: application/json" &
done
wait
```

**Expected Behavior:**

- All requests complete successfully
- No "too many connections" errors
- Check connection health endpoint:

```bash
curl -X GET "http://localhost:3000/api/health/connections"
```

**Validation Points:**

- ✅ All requests return 200 OK
- ✅ No connection pool exhaustion
- ✅ Connection count returns to baseline after requests complete
- ✅ No connection leak warnings in logs

---

### Test 8: Error Handling - Database Unavailable

**Purpose:** Verify graceful error handling when database is unavailable

**Setup:**

- Temporarily stop the database or break the connection

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging" \
  -H "Cookie: your-session-cookie-here" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- **Status Code:** 500 Internal Server Error
- **Response Body:**

```json
{
  "error": "Failed to fetch imaging services"
}
```

**Validation Points:**

- ✅ Returns 500 status code
- ✅ Returns user-friendly error message
- ✅ Error is logged to console
- ✅ No sensitive information leaked

---

## Edge Cases to Test

### Edge Case 1: Special Characters in Service Names

**Purpose:** Verify handling of special characters

**Setup:**

- Create imaging service with name containing special characters: "CT Scan - Head & Neck (Contrast)"

**Expected:** Service is returned correctly with all special characters preserved

---

### Edge Case 2: Very Long Preparation Instructions

**Purpose:** Verify handling of large text fields

**Setup:**

- Create imaging service with very long preparation text (1000+ characters)

**Expected:** Full text is returned without truncation

---

### Edge Case 3: Decimal Precision in Pricing

**Purpose:** Verify decimal handling

**Setup:**

- Create imaging service with prices like 1234.56

**Expected:** Prices are returned with correct decimal precision

---

## Comparison Testing (Before vs After Refactoring)

To ensure the refactoring maintains exact behavior:

1. **Record Original Response:**
   - Before refactoring, capture the exact response from the API
   - Save to a file: `original-response.json`

2. **Record Refactored Response:**
   - After refactoring, capture the response again
   - Save to a file: `refactored-response.json`

3. **Compare:**
   ```bash
   diff original-response.json refactored-response.json
   ```

**Expected:** No differences (except possibly timestamp fields)

---

## Success Criteria

The refactoring is successful if:

- ✅ All test cases pass
- ✅ Response schema is identical to before refactoring
- ✅ Response data is identical to before refactoring
- ✅ Error handling behavior is unchanged
- ✅ Performance is equivalent or better
- ✅ No connection leaks occur
- ✅ Tenant isolation is maintained
- ✅ No TypeScript errors
- ✅ No console errors in browser
- ✅ All edge cases handled correctly

---

## Troubleshooting

### Issue: 401 Unauthorized

**Possible Causes:**

- Session cookie expired
- Not logged in
- Invalid authentication token

**Solution:**

- Log in again
- Check cookie is being sent with request
- Verify user has valid tenantId

---

### Issue: Empty Array When Data Expected

**Possible Causes:**

- Wrong tenant context
- No imaging services configured
- Database connection issue

**Solution:**

- Verify you're logged in with correct tenant
- Check database has imaging services for your tenant
- Verify tenantId matches in database

---

### Issue: 500 Internal Server Error

**Possible Causes:**

- Database connection issue
- Service method error
- Missing environment variables

**Solution:**

- Check server logs for detailed error
- Verify database is running
- Check connection pool configuration
- Verify getDiagnosticTenantContext is working

---

## Notes for Tester

1. **Session Management:** Make sure to use a valid session cookie in all requests
2. **Tenant Context:** Be aware of which tenant you're testing with
3. **Data Setup:** Ensure test data exists before running tests
4. **Logs:** Monitor server console for any errors or warnings
5. **Connection Health:** Periodically check `/api/health/connections` during testing
6. **Browser Testing:** Use browser DevTools Network tab to inspect actual requests from the UI

---

## Reporting Issues

If you encounter any issues during testing, please report:

1. **Test Case:** Which test case failed
2. **Request:** Exact request made (curl command or browser request)
3. **Expected:** What you expected to happen
4. **Actual:** What actually happened
5. **Logs:** Any relevant server logs or console errors
6. **Environment:** Browser, OS, Node version, etc.
