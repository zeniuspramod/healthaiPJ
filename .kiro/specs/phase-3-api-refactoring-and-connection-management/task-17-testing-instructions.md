# Task 17: GET /api/packages - Manual Testing Instructions

## Overview

The GET /api/packages endpoint has been enhanced for template compliance. It now supports query parameters for filtering packages by category, active status, and corporate flag.

## Prerequisites

- Diagnostic center application running locally
- Valid authentication token
- Test data: At least a few test packages in the database with different categories and flags

## Test Scenarios

### Test 1: Get All Packages (No Filters)

**Request:**

```bash
curl -X GET "http://localhost:3000/api/packages" \
  -H "Authorization: Bearer {your_token}" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of all packages for the tenant
- Each package should include:
  - Package details (id, code, name, description, category)
  - Pricing (mrp, individualPrice, discountedPrice, discountPercent, b2bPrice)
  - Flags (isActive, isCorporate)
  - Timestamps (createdAt, updatedAt)
  - Associated tests array with test details

**Example Response:**

```json
[
  {
    "id": "pkg_123",
    "tenantId": "tenant_456",
    "code": "PKG001",
    "name": "Complete Health Checkup",
    "description": "Comprehensive health screening package",
    "category": "Health Checkup",
    "mrp": 2500.0,
    "individualPrice": 3000.0,
    "discountedPrice": 2500.0,
    "discountPercent": 16.67,
    "b2bPrice": 2200.0,
    "isActive": true,
    "isCorporate": false,
    "createdAt": "2024-01-15T10:00:00Z",
    "updatedAt": "2024-01-15T10:00:00Z",
    "tests": [
      {
        "id": "item_1",
        "packageId": "pkg_123",
        "testId": "test_1",
        "test": {
          "id": "test_1",
          "name": "Complete Blood Count",
          "code": "CBC",
          "mrp": 500.0
        }
      }
    ]
  }
]
```

### Test 2: Filter by Category

**Request:**

```bash
curl -X GET "http://localhost:3000/api/packages?category=Diabetes" \
  -H "Authorization: Bearer {your_token}" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of packages filtered by category "Diabetes"
- Only packages with `category: "Diabetes"` should be returned

**Validation:**

- Verify all returned packages have the specified category
- Verify packages with other categories are not included

### Test 3: Filter by Active Status (Active Only)

**Request:**

```bash
curl -X GET "http://localhost:3000/api/packages?isActive=true" \
  -H "Authorization: Bearer {your_token}" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of active packages only
- All packages should have `isActive: true`

**Validation:**

- Verify all returned packages have `isActive: true`
- Verify inactive packages are not included

### Test 4: Filter by Active Status (Inactive Only)

**Request:**

```bash
curl -X GET "http://localhost:3000/api/packages?isActive=false" \
  -H "Authorization: Bearer {your_token}" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of inactive packages only
- All packages should have `isActive: false`

**Validation:**

- Verify all returned packages have `isActive: false`
- Verify active packages are not included

### Test 5: Filter by Corporate Flag (Corporate Packages)

**Request:**

```bash
curl -X GET "http://localhost:3000/api/packages?isCorporate=true" \
  -H "Authorization: Bearer {your_token}" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of corporate packages (B2B)
- All packages should have `isCorporate: true`

**Validation:**

- Verify all returned packages have `isCorporate: true`
- Verify non-corporate packages are not included
- Verify `b2bPrice` field is present for corporate packages

### Test 6: Filter by Corporate Flag (Non-Corporate Packages)

**Request:**

```bash
curl -X GET "http://localhost:3000/api/packages?isCorporate=false" \
  -H "Authorization: Bearer {your_token}" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of non-corporate packages
- All packages should have `isCorporate: false`

### Test 7: Multiple Filters Combined

**Request:**

```bash
curl -X GET "http://localhost:3000/api/packages?category=Health%20Checkup&isActive=true&isCorporate=false" \
  -H "Authorization: Bearer {your_token}" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of packages matching ALL filters
- Packages should have:
  - `category: "Health Checkup"`
  - `isActive: true`
  - `isCorporate: false`

**Validation:**

- Verify all returned packages match all three filter criteria
- Verify packages not matching any criterion are excluded

### Test 8: Empty Result Set

**Request:**

```bash
curl -X GET "http://localhost:3000/api/packages?category=NonExistentCategory" \
  -H "Authorization: Bearer {your_token}" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- Status: 200 OK
- Body: Empty array `[]`

**Validation:**

- Verify response is an empty array, not an error
- Verify status code is 200, not 404

### Test 9: Unauthorized Access (No Token)

**Request:**

```bash
curl -X GET "http://localhost:3000/api/packages" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- Status: 401 Unauthorized
- Body: `{ "error": "Unauthorized" }`

**Validation:**

- Verify authentication is enforced
- Verify appropriate error message

### Test 10: Invalid Token

**Request:**

```bash
curl -X GET "http://localhost:3000/api/packages" \
  -H "Authorization: Bearer invalid_token_here" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- Status: 401 Unauthorized
- Body: `{ "error": "Unauthorized" }`

**Validation:**

- Verify invalid tokens are rejected
- Verify appropriate error message

### Test 11: Ordering Verification

**Request:**

```bash
curl -X GET "http://localhost:3000/api/packages" \
  -H "Authorization: Bearer {your_token}" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of packages ordered by `createdAt` descending (newest first)

**Validation:**

- Verify packages are ordered with newest first
- Compare `createdAt` timestamps to confirm ordering

### Test 12: Tenant Isolation

**Setup:**

- Create packages for two different tenants
- Authenticate as Tenant A

**Request:**

```bash
curl -X GET "http://localhost:3000/api/packages" \
  -H "Authorization: Bearer {tenant_a_token}" \
  -H "Content-Type: application/json"
```

**Expected Response:**

- Status: 200 OK
- Body: Array containing ONLY Tenant A's packages

**Validation:**

- Verify only packages belonging to Tenant A are returned
- Verify Tenant B's packages are not visible
- Check `tenantId` field matches authenticated tenant

## Edge Cases

### Edge Case 1: Package with No Tests

**Scenario:** Package exists but has no associated tests

**Expected Behavior:**

- Package should be returned
- `tests` array should be empty `[]`

### Edge Case 2: Package with Many Tests

**Scenario:** Package has 20+ associated tests

**Expected Behavior:**

- All tests should be included in response
- No pagination or truncation
- Response should include all test details

### Edge Case 3: Special Characters in Category

**Request:**

```bash
curl -X GET "http://localhost:3000/api/packages?category=Health%20%26%20Wellness" \
  -H "Authorization: Bearer {your_token}" \
  -H "Content-Type: application/json"
```

**Expected Behavior:**

- URL encoding should be handled correctly
- Category "Health & Wellness" should be matched

## Performance Testing

### Test: Response Time Under Normal Load

**Request:**

```bash
curl -X GET "http://localhost:3000/api/packages" \
  -H "Authorization: Bearer {your_token}" \
  -H "Content-Type: application/json" \
  -w "\nTime: %{time_total}s\n"
```

**Expected:**

- Response time < 500ms for typical dataset (50-100 packages)
- Response time < 1000ms for large dataset (500+ packages)

## Verification Checklist

After completing all tests, verify:

- [ ] All query parameters work correctly (category, isActive, isCorporate)
- [ ] Multiple filters can be combined
- [ ] Empty results return 200 with empty array (not 404)
- [ ] Authentication is enforced (401 for missing/invalid tokens)
- [ ] Tenant isolation is maintained (users only see their packages)
- [ ] Response includes all expected fields
- [ ] Associated tests are properly included
- [ ] Packages are ordered by creation date (newest first)
- [ ] No raw database queries in API route (verified in code)
- [ ] Rate limiting is applied (check response headers)
- [ ] Error messages are user-friendly
- [ ] No sensitive data leaked in error responses

## Rate Limiting Verification

**Test Rate Limiting:**

```bash
# Send 65 requests rapidly (exceeds 60/min limit)
for i in {1..65}; do
  curl -X GET "http://localhost:3000/api/packages" \
    -H "Authorization: Bearer {your_token}" \
    -H "Content-Type: application/json" \
    -w "\nRequest $i: %{http_code}\n"
done
```

**Expected:**

- First 60 requests: 200 OK
- Requests 61-65: 429 Too Many Requests

## Notes

- Replace `{your_token}` with actual authentication token
- Replace `http://localhost:3000` with actual server URL if different
- Ensure test data exists before running tests
- Document any unexpected behavior or errors
- Compare behavior with previous implementation to ensure no regressions

## Success Criteria

✅ All test scenarios pass
✅ No behavior changes from previous implementation (except added query parameters)
✅ Authentication and authorization work correctly
✅ Tenant isolation is maintained
✅ Response format matches expected schema
✅ Error handling is appropriate
✅ Performance is acceptable
✅ Rate limiting is enforced
