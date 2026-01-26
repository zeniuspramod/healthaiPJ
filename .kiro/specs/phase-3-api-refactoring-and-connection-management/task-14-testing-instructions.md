# Task 14 Testing Instructions: GET /api/lab-tests/[id]

## Overview

This document provides manual testing instructions for the newly created GET /api/lab-tests/[id] endpoint.

## Prerequisites

1. Diagnostic center application running locally
2. Valid authentication token or active session
3. At least one lab test exists in the database for your tenant
4. You have the ID of an existing lab test

## Test Scenarios

### Test 1: Retrieve Existing Lab Test (Success Case)

**Purpose**: Verify that a valid lab test can be retrieved by ID

**Steps**:

1. Get a valid lab test ID from your database or from the GET /api/lab-tests endpoint
2. Make a GET request to retrieve the specific lab test

**Request**:

```bash
curl -X GET "http://localhost:3000/api/lab-tests/{TEST_ID}" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -H "Content-Type: application/json"
```

Replace:

- `{TEST_ID}` with an actual lab test ID from your tenant
- `{YOUR_TOKEN}` with your authentication token (if using token-based auth)

**Expected Response**: 200 OK

```json
{
  "id": "clx...",
  "tenantId": "tenant_123",
  "code": "CBC_001",
  "name": "Complete Blood Count",
  "category": "Hematology",
  "subCategory": "Blood Tests",
  "mrp": 500.0,
  "b2bPrice": 400.0,
  "homeCollectionCharge": 50.0,
  "sampleType": "Blood",
  "sampleVolume": "5ml",
  "container": "Purple top",
  "turnaroundTime": 24,
  "methodology": "Automated Cell Counter",
  "equipmentId": "eq_123",
  "normalRangeMale": "13.5-17.5 g/dL",
  "normalRangeFemale": "12.0-15.5 g/dL",
  "normalRangeChild": "11.0-16.0 g/dL",
  "unit": "g/dL",
  "criticalValueMin": 7.0,
  "criticalValueMax": 20.0,
  "nablAccredited": true,
  "nablScopeNumber": "TC-1234",
  "capAccredited": false,
  "ayushmanEligible": true,
  "gstRate": 5.0,
  "hsnCode": "9018",
  "requiresFasting": false,
  "fastingHours": null,
  "morningOnly": false,
  "requiresConsent": false,
  "isActive": true,
  "testingDuration": 10,
  "capacityWeight": 1,
  "instructions": "No special preparation required",
  "createdAt": "2024-01-15T10:30:00.000Z",
  "updatedAt": "2024-01-15T10:30:00.000Z",
  "equipment": {
    "id": "eq_123",
    "name": "Sysmex XN-1000",
    "type": "Hematology Analyzer"
  }
}
```

**Validation**:

- ✅ Status code is 200
- ✅ Response contains all lab test fields
- ✅ Equipment relation is included with id, name, and type
- ✅ All field values match the database record
- ✅ tenantId matches your authenticated user's tenant

---

### Test 2: Retrieve Lab Test with No Equipment

**Purpose**: Verify that lab tests without equipment are handled correctly

**Steps**:

1. Find or create a lab test that has no equipment assigned (equipmentId is null)
2. Make a GET request to retrieve that lab test

**Request**:

```bash
curl -X GET "http://localhost:3000/api/lab-tests/{TEST_ID_WITHOUT_EQUIPMENT}" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -H "Content-Type: application/json"
```

**Expected Response**: 200 OK

```json
{
  "id": "clx...",
  "tenantId": "tenant_123",
  "code": "URINE_001",
  "name": "Urine Routine",
  "category": "Clinical Pathology",
  "equipmentId": null,
  "equipment": null,
  ...
}
```

**Validation**:

- ✅ Status code is 200
- ✅ equipmentId is null
- ✅ equipment relation is null
- ✅ All other fields are present

---

### Test 3: Lab Test Not Found (404 Error)

**Purpose**: Verify that requesting a non-existent lab test returns 404

**Steps**:

1. Use a non-existent lab test ID (e.g., "nonexistent_id")
2. Make a GET request

**Request**:

```bash
curl -X GET "http://localhost:3000/api/lab-tests/nonexistent_id" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -H "Content-Type: application/json"
```

**Expected Response**: 404 Not Found

```json
{
  "error": "Lab test not found"
}
```

**Validation**:

- ✅ Status code is 404
- ✅ Error message is "Lab test not found"

---

### Test 4: Unauthorized Access (401 Error)

**Purpose**: Verify that unauthenticated requests are rejected

**Steps**:

1. Make a GET request without authentication token/session

**Request**:

```bash
curl -X GET "http://localhost:3000/api/lab-tests/{TEST_ID}" \
  -H "Content-Type: application/json"
```

**Expected Response**: 401 Unauthorized

```json
{
  "error": "Unauthorized"
}
```

**Validation**:

- ✅ Status code is 401
- ✅ Error message is "Unauthorized"

---

### Test 5: Tenant Isolation (404 for Other Tenant's Test)

**Purpose**: Verify that users cannot access lab tests from other tenants

**Steps**:

1. Get a lab test ID that belongs to a different tenant (if you have access to multiple tenants)
2. Make a GET request with your current tenant's authentication

**Request**:

```bash
curl -X GET "http://localhost:3000/api/lab-tests/{OTHER_TENANT_TEST_ID}" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -H "Content-Type: application/json"
```

**Expected Response**: 404 Not Found

```json
{
  "error": "Lab test not found"
}
```

**Validation**:

- ✅ Status code is 404 (not 403, to avoid information disclosure)
- ✅ Error message is "Lab test not found"
- ✅ No data from other tenant is exposed

---

### Test 6: Integration with Frontend

**Purpose**: Verify that the endpoint works correctly when called from the frontend

**Steps**:

1. Navigate to a page that displays lab test details (e.g., lab test edit page)
2. Open browser developer tools and check the Network tab
3. Observe the API call to GET /api/lab-tests/[id]

**Expected Behavior**:

- ✅ API call is made to the correct endpoint
- ✅ Response is 200 OK
- ✅ Lab test data is displayed correctly on the page
- ✅ Equipment information (if present) is displayed
- ✅ All fields are populated correctly

---

## Quick Test Script

If you have `jq` installed, you can use this script to test all scenarios:

```bash
#!/bin/bash

# Configuration
BASE_URL="http://localhost:3000"
TOKEN="your_auth_token_here"

# Test 1: Get existing lab test
echo "Test 1: Get existing lab test"
TEST_ID="your_test_id_here"
curl -s -X GET "$BASE_URL/api/lab-tests/$TEST_ID" \
  -H "Authorization: Bearer $TOKEN" | jq

# Test 2: Get non-existent lab test (should return 404)
echo -e "\nTest 2: Get non-existent lab test"
curl -s -X GET "$BASE_URL/api/lab-tests/nonexistent_id" \
  -H "Authorization: Bearer $TOKEN" | jq

# Test 3: Unauthorized access (should return 401)
echo -e "\nTest 3: Unauthorized access"
curl -s -X GET "$BASE_URL/api/lab-tests/$TEST_ID" | jq
```

---

## Verification Checklist

After completing all tests, verify:

- [ ] GET /api/lab-tests/[id] returns correct lab test data
- [ ] Equipment relation is included when present
- [ ] Equipment relation is null when not present
- [ ] 404 error returned for non-existent lab tests
- [ ] 401 error returned for unauthenticated requests
- [ ] Tenant isolation is enforced (cannot access other tenant's tests)
- [ ] All fields from Prisma schema are present in response
- [ ] Response format matches expected schema
- [ ] No raw database queries in API route (verified in code)
- [ ] Service layer method is used (verified in code)
- [ ] Frontend integration works correctly

---

## Common Issues and Troubleshooting

### Issue: 401 Unauthorized even with valid token

**Solution**: Check that your authentication token is valid and not expired. Verify that the token includes the tenantId.

### Issue: 404 Not Found for valid test ID

**Solution**: Verify that the test ID belongs to your tenant. Check the database to confirm the test exists and the tenantId matches.

### Issue: Equipment relation is always null

**Solution**: Check that the lab test has a valid equipmentId in the database. Verify that the equipment record exists.

### Issue: Missing fields in response

**Solution**: Check the Prisma schema to ensure all fields are defined. Verify that the service method includes all necessary fields.

---

## Next Steps

After completing manual testing and verifying all scenarios pass:

1. ✅ Mark this task as complete
2. ✅ Proceed to the next API refactoring task (Task 15: POST /api/lab-tests)
3. ✅ Update the checkpoint document for Lab Tests & Packages domain

---

## Notes

- This endpoint was newly created (did not exist before)
- The implementation follows the service layer pattern
- Tenant isolation is enforced at the service layer
- The endpoint includes equipment relation for convenience
- All fields from the Prisma schema are returned
