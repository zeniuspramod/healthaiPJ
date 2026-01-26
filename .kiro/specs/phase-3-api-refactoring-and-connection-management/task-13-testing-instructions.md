# Task 13: Manual Testing Instructions for GET /api/lab-tests

## Overview

This document provides manual testing instructions for the refactored GET /api/lab-tests endpoint.

## Prerequisites

- Diagnostic center application running locally or in test environment
- Valid authentication token for a diagnostic center user
- At least one lab test record in the database for testing

## Test Cases

### Test 1: Successful Retrieval of Lab Tests

**Description:** Verify that authenticated users can retrieve all lab tests for their tenant

**Request:**

```bash
curl -X GET "http://localhost:3000/api/lab-tests" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- Status Code: 200 OK
- Response Body: Array of lab test objects

**Sample Response Structure:**

```json
[
  {
    "id": "clx123abc...",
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
    "methodology": "Automated Analyzer",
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
    "hsnCode": "9021",
    "requiresFasting": true,
    "fastingHours": 12,
    "morningOnly": true,
    "requiresConsent": false,
    "isActive": true,
    "testingDuration": 10,
    "capacityWeight": 1,
    "equipmentId": "eq_123",
    "instructions": "Patient should fast for 12 hours before test",
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T10:30:00.000Z",
    "equipment": {
      "id": "eq_123",
      "name": "Hematology Analyzer",
      "type": "Automated"
    }
  }
]
```

**Validation Points:**

- ✅ Response is an array
- ✅ Each test object contains all expected fields
- ✅ Equipment relation is included with id, name, and type fields
- ✅ Tests are ordered by createdAt in descending order (newest first)
- ✅ Only tests belonging to the authenticated user's tenant are returned

---

### Test 2: Unauthorized Access (No Token)

**Description:** Verify that requests without authentication are rejected

**Request:**

```bash
curl -X GET "http://localhost:3000/api/lab-tests" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- Status Code: 401 Unauthorized
- Response Body:

```json
{
  "error": "Unauthorized"
}
```

**Validation Points:**

- ✅ Status code is 401
- ✅ Error message is "Unauthorized"
- ✅ No lab test data is returned

---

### Test 3: Unauthorized Access (Invalid Token)

**Description:** Verify that requests with invalid authentication tokens are rejected

**Request:**

```bash
curl -X GET "http://localhost:3000/api/lab-tests" \
  -H "Authorization: Bearer invalid_token_12345" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- Status Code: 401 Unauthorized
- Response Body:

```json
{
  "error": "Unauthorized"
}
```

**Validation Points:**

- ✅ Status code is 401
- ✅ Error message is "Unauthorized"
- ✅ No lab test data is returned

---

### Test 4: Empty Result Set

**Description:** Verify behavior when tenant has no lab tests

**Setup:** Use a tenant that has no lab tests in the database

**Request:**

```bash
curl -X GET "http://localhost:3000/api/lab-tests" \
  -H "Authorization: Bearer {auth_token_for_empty_tenant}" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- Status Code: 200 OK
- Response Body: Empty array

```json
[]
```

**Validation Points:**

- ✅ Status code is 200 (not 404)
- ✅ Response is an empty array
- ✅ No error is thrown

---

### Test 5: Lab Tests with No Equipment

**Description:** Verify that tests without equipment relation are handled correctly

**Setup:** Ensure at least one lab test in the database has equipmentId = null

**Request:**

```bash
curl -X GET "http://localhost:3000/api/lab-tests" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- Status Code: 200 OK
- Response Body: Array including test with null equipment

**Sample Response for Test Without Equipment:**

```json
[
  {
    "id": "clx456def...",
    "tenantId": "tenant_123",
    "code": "URINE_001",
    "name": "Urine Routine",
    "category": "Clinical Pathology",
    "equipmentId": null,
    "equipment": null,
    ...other fields...
  }
]
```

**Validation Points:**

- ✅ Tests without equipment are included in results
- ✅ equipment field is null (not missing)
- ✅ No errors are thrown

---

### Test 6: Tenant Isolation

**Description:** Verify that users only see tests from their own tenant

**Setup:**

- Create lab tests for Tenant A
- Create lab tests for Tenant B
- Authenticate as user from Tenant A

**Request:**

```bash
curl -X GET "http://localhost:3000/api/lab-tests" \
  -H "Authorization: Bearer {tenant_a_auth_token}" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- Status Code: 200 OK
- Response Body: Array containing ONLY Tenant A's lab tests

**Validation Points:**

- ✅ All returned tests have tenantId matching the authenticated user's tenant
- ✅ No tests from other tenants are included
- ✅ Tenant isolation is enforced

---

### Test 7: Ordering Verification

**Description:** Verify that tests are ordered by creation date (newest first)

**Setup:** Ensure multiple lab tests exist with different creation dates

**Request:**

```bash
curl -X GET "http://localhost:3000/api/lab-tests" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- Status Code: 200 OK
- Response Body: Array of tests ordered by createdAt descending

**Validation Points:**

- ✅ First test in array has the most recent createdAt timestamp
- ✅ Last test in array has the oldest createdAt timestamp
- ✅ Tests are in descending order by createdAt

---

### Test 8: Active and Inactive Tests

**Description:** Verify that both active and inactive tests are returned

**Setup:** Ensure database has both active (isActive: true) and inactive (isActive: false) tests

**Request:**

```bash
curl -X GET "http://localhost:3000/api/lab-tests" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- Status Code: 200 OK
- Response Body: Array including both active and inactive tests

**Validation Points:**

- ✅ Tests with isActive: true are included
- ✅ Tests with isActive: false are included
- ✅ No filtering by isActive status

---

### Test 9: Rate Limiting

**Description:** Verify that rate limiting is enforced (60 requests per minute)

**Request:** Send 61 requests within 1 minute

```bash
for i in {1..61}; do
  curl -X GET "http://localhost:3000/api/lab-tests" \
    -H "Authorization: Bearer {your_auth_token}" \
    -H "Content-Type: application/json"
  echo "Request $i"
done
```

**Expected Response:**

- First 60 requests: Status Code 200 OK
- 61st request: Status Code 429 Too Many Requests

**Validation Points:**

- ✅ Rate limiting is enforced at 60 requests per minute
- ✅ Excess requests return 429 status code
- ✅ Rate limit resets after 1 minute

---

### Test 10: Server Error Handling

**Description:** Verify graceful error handling when database is unavailable

**Setup:** Temporarily stop the database or use invalid database credentials

**Request:**

```bash
curl -X GET "http://localhost:3000/api/lab-tests" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- Status Code: 500 Internal Server Error
- Response Body:

```json
{
  "error": "Failed to fetch lab tests"
}
```

**Validation Points:**

- ✅ Status code is 500
- ✅ Error message is user-friendly
- ✅ No sensitive error details are exposed
- ✅ Error is logged to console

---

## Edge Cases to Test

### Edge Case 1: Large Dataset

- Test with 1000+ lab tests to verify performance
- Ensure response time is acceptable
- Verify all tests are returned

### Edge Case 2: Special Characters in Test Names

- Test with lab tests containing special characters (é, ñ, 中文, etc.)
- Verify proper encoding and display

### Edge Case 3: Null/Empty Fields

- Test with lab tests having null or empty optional fields
- Verify no errors are thrown

---

## Regression Testing Checklist

After completing manual testing, verify:

- [ ] All test cases pass
- [ ] Response structure matches pre-refactoring behavior
- [ ] Status codes are identical to pre-refactoring
- [ ] Error messages are identical to pre-refactoring
- [ ] Tenant isolation is maintained
- [ ] Rate limiting works correctly
- [ ] Equipment relation is properly included
- [ ] Ordering by createdAt is correct
- [ ] Both active and inactive tests are returned
- [ ] No performance degradation

---

## Testing Tools

You can use any of the following tools for testing:

1. **cURL** (command line)
2. **Postman** (GUI)
3. **Insomnia** (GUI)
4. **Thunder Client** (VS Code extension)
5. **REST Client** (VS Code extension)

---

## Notes

- Replace `{your_auth_token}` with a valid authentication token
- Replace `http://localhost:3000` with your actual API base URL
- Ensure the diagnostic center application is running before testing
- Check server logs for any errors during testing
- Test in both development and staging environments before production deployment

---

## Success Criteria

The refactoring is successful if:

1. ✅ All test cases pass
2. ✅ API behavior is identical to pre-refactoring
3. ✅ No raw database queries remain in the API route
4. ✅ Service layer is properly used
5. ✅ Tenant isolation is maintained
6. ✅ Error handling is preserved
7. ✅ Rate limiting is functional
8. ✅ No performance degradation
