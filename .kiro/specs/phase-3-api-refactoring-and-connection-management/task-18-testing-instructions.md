# Task 18: Manual Testing Instructions for POST /api/packages

## Overview

This document provides comprehensive testing instructions for the refactored POST /api/packages endpoint. The refactoring focused on template compliance improvements while preserving all existing functionality.

## Prerequisites

- Valid authentication token with tenant access
- At least 2-3 existing lab tests in the database for the tenant
- API testing tool (Postman, curl, or similar)
- Base URL: `http://localhost:3000` (or your deployment URL)

## Test Scenarios

### Test 1: Create Basic Package (Happy Path)

**Description:** Create a simple package with required fields only

**Request:**

```bash
curl -X POST "http://localhost:3000/api/packages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "code": "PKG001",
    "name": "Basic Health Checkup",
    "testIds": ["test_id_1", "test_id_2"]
  }'
```

**Expected Response:**

- Status: 201 Created
- Body: Package object with:
  - `id`: Generated package ID
  - `code`: "PKG001"
  - `name`: "Basic Health Checkup"
  - `category`: "General" (default)
  - `discountPercent`: 0 (default)
  - `isCorporate`: false (default)
  - `isActive`: true (default)
  - `mrp`: Calculated package price
  - `individualPrice`: Sum of test MRPs
  - `discountedPrice`: Same as mrp (no discount)
  - `tests`: Array with 2 test associations including full test details
  - `createdAt`: Timestamp
  - `updatedAt`: Timestamp

**Validation:**

- ✅ Package created successfully
- ✅ Default values applied correctly
- ✅ Pricing calculated correctly (individualPrice = sum of test MRPs)
- ✅ Test associations created
- ✅ All test details included in response

---

### Test 2: Create Package with All Optional Fields

**Description:** Create a package with all optional fields specified

**Request:**

```bash
curl -X POST "http://localhost:3000/api/packages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "code": "PKG002",
    "name": "Comprehensive Diabetes Panel",
    "category": "Diabetes",
    "description": "Complete diabetes screening package including HbA1c, fasting glucose, and lipid profile",
    "discountPercent": 15,
    "testIds": ["test_id_1", "test_id_2", "test_id_3"],
    "isActive": true,
    "isCorporate": true,
    "b2bPrice": 1200.00
  }'
```

**Expected Response:**

- Status: 201 Created
- Body: Package object with:
  - All specified fields present
  - `category`: "Diabetes"
  - `description`: As provided
  - `discountPercent`: 15
  - `isCorporate`: true
  - `b2bPrice`: 1200.00
  - `mrp`: individualPrice \* 0.85 (15% discount applied)
  - `discountedPrice`: Same as mrp
  - `tests`: Array with 3 test associations

**Validation:**

- ✅ All optional fields saved correctly
- ✅ Discount applied correctly (packagePrice = individualPrice \* 0.85)
- ✅ Corporate flag set correctly
- ✅ B2B price saved correctly

---

### Test 3: Create Package with High Discount

**Description:** Test discount calculation with 50% discount

**Request:**

```bash
curl -X POST "http://localhost:3000/api/packages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "code": "PKG003",
    "name": "50% Off Special Package",
    "category": "Health Checkup",
    "discountPercent": 50,
    "testIds": ["test_id_1", "test_id_2"]
  }'
```

**Expected Response:**

- Status: 201 Created
- Body: Package with:
  - `discountPercent`: 50
  - `mrp`: individualPrice \* 0.50 (50% discount)
  - Verify: mrp = individualPrice / 2

**Validation:**

- ✅ High discount applied correctly
- ✅ Package price is exactly half of individual price

---

### Test 4: Missing Required Field - Code

**Description:** Attempt to create package without code

**Request:**

```bash
curl -X POST "http://localhost:3000/api/packages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "name": "Package Without Code",
    "testIds": ["test_id_1"]
  }'
```

**Expected Response:**

- Status: 400 Bad Request
- Body:

```json
{
  "error": "Validation error",
  "details": [
    {
      "code": "too_small",
      "minimum": 1,
      "type": "string",
      "inclusive": true,
      "exact": false,
      "message": "Package code is required",
      "path": ["code"]
    }
  ]
}
```

**Validation:**

- ✅ Request rejected with 400 status
- ✅ Validation error message clear and specific
- ✅ No package created in database

---

### Test 5: Missing Required Field - Name

**Description:** Attempt to create package without name

**Request:**

```bash
curl -X POST "http://localhost:3000/api/packages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "code": "PKG005",
    "testIds": ["test_id_1"]
  }'
```

**Expected Response:**

- Status: 400 Bad Request
- Body: Validation error indicating name is required

**Validation:**

- ✅ Request rejected with 400 status
- ✅ Error message indicates missing name field

---

### Test 6: Missing Required Field - TestIds

**Description:** Attempt to create package without testIds

**Request:**

```bash
curl -X POST "http://localhost:3000/api/packages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "code": "PKG006",
    "name": "Package Without Tests"
  }'
```

**Expected Response:**

- Status: 400 Bad Request
- Body: Validation error indicating testIds is required

**Validation:**

- ✅ Request rejected with 400 status
- ✅ Error message indicates missing testIds field

---

### Test 7: Empty TestIds Array

**Description:** Attempt to create package with empty testIds array

**Request:**

```bash
curl -X POST "http://localhost:3000/api/packages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "code": "PKG007",
    "name": "Package With Empty Tests",
    "testIds": []
  }'
```

**Expected Response:**

- Status: 400 Bad Request
- Body:

```json
{
  "error": "Validation error",
  "details": [
    {
      "code": "too_small",
      "minimum": 1,
      "type": "array",
      "inclusive": true,
      "exact": false,
      "message": "At least one test is required",
      "path": ["testIds"]
    }
  ]
}
```

**Validation:**

- ✅ Request rejected with 400 status
- ✅ Error message indicates at least one test required

---

### Test 8: Invalid Test IDs

**Description:** Attempt to create package with non-existent test IDs

**Request:**

```bash
curl -X POST "http://localhost:3000/api/packages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "code": "PKG008",
    "name": "Package With Invalid Tests",
    "testIds": ["invalid_test_id_1", "invalid_test_id_2"]
  }'
```

**Expected Response:**

- Status: 400 Bad Request
- Body:

```json
{
  "error": "Some tests not found or do not belong to this tenant"
}
```

**Validation:**

- ✅ Request rejected with 400 status
- ✅ Error message indicates tests not found
- ✅ No package created in database

---

### Test 9: Duplicate Package Code

**Description:** Attempt to create package with existing code

**Setup:** First create a package with code "PKG009"

**Request 1 (Setup):**

```bash
curl -X POST "http://localhost:3000/api/packages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "code": "PKG009",
    "name": "First Package",
    "testIds": ["test_id_1"]
  }'
```

**Request 2 (Test):**

```bash
curl -X POST "http://localhost:3000/api/packages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "code": "PKG009",
    "name": "Duplicate Package",
    "testIds": ["test_id_2"]
  }'
```

**Expected Response:**

- Status: 400 Bad Request
- Body:

```json
{
  "error": "Package code already exists"
}
```

**Validation:**

- ✅ First package created successfully
- ✅ Second request rejected with 400 status
- ✅ Error message indicates duplicate code
- ✅ Only one package with code "PKG009" exists

---

### Test 10: Invalid Discount Percentage (Negative)

**Description:** Attempt to create package with negative discount

**Request:**

```bash
curl -X POST "http://localhost:3000/api/packages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "code": "PKG010",
    "name": "Invalid Discount Package",
    "discountPercent": -10,
    "testIds": ["test_id_1"]
  }'
```

**Expected Response:**

- Status: 400 Bad Request
- Body: Validation error indicating discount must be >= 0

**Validation:**

- ✅ Request rejected with 400 status
- ✅ Error message indicates invalid discount value

---

### Test 11: Invalid Discount Percentage (Over 100)

**Description:** Attempt to create package with discount > 100%

**Request:**

```bash
curl -X POST "http://localhost:3000/api/packages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "code": "PKG011",
    "name": "Invalid Discount Package",
    "discountPercent": 150,
    "testIds": ["test_id_1"]
  }'
```

**Expected Response:**

- Status: 400 Bad Request
- Body: Validation error indicating discount must be <= 100

**Validation:**

- ✅ Request rejected with 400 status
- ✅ Error message indicates invalid discount value

---

### Test 12: Unauthorized Access

**Description:** Attempt to create package without authentication

**Request:**

```bash
curl -X POST "http://localhost:3000/api/packages" \
  -H "Content-Type: application/json" \
  -d '{
    "code": "PKG012",
    "name": "Unauthorized Package",
    "testIds": ["test_id_1"]
  }'
```

**Expected Response:**

- Status: 401 Unauthorized
- Body:

```json
{
  "error": "Unauthorized"
}
```

**Validation:**

- ✅ Request rejected with 401 status
- ✅ No package created

---

### Test 13: Package with Single Test

**Description:** Create package with only one test

**Request:**

```bash
curl -X POST "http://localhost:3000/api/packages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "code": "PKG013",
    "name": "Single Test Package",
    "testIds": ["test_id_1"]
  }'
```

**Expected Response:**

- Status: 201 Created
- Body: Package with:
  - `tests`: Array with 1 test association
  - `individualPrice`: MRP of single test
  - `mrp`: Same as individualPrice (no discount)

**Validation:**

- ✅ Package created successfully with single test
- ✅ Pricing calculated correctly

---

### Test 14: Package with Many Tests

**Description:** Create package with 5+ tests

**Request:**

```bash
curl -X POST "http://localhost:3000/api/packages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "code": "PKG014",
    "name": "Comprehensive Package",
    "testIds": ["test_id_1", "test_id_2", "test_id_3", "test_id_4", "test_id_5"]
  }'
```

**Expected Response:**

- Status: 201 Created
- Body: Package with:
  - `tests`: Array with 5 test associations
  - `individualPrice`: Sum of all 5 test MRPs
  - All test details included

**Validation:**

- ✅ Package created successfully with multiple tests
- ✅ All test associations created
- ✅ Pricing calculated correctly

---

### Test 15: Corporate Package with B2B Price

**Description:** Create corporate package with B2B pricing

**Request:**

```bash
curl -X POST "http://localhost:3000/api/packages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "code": "PKG015",
    "name": "Corporate Health Screening",
    "category": "Corporate",
    "discountPercent": 20,
    "isCorporate": true,
    "b2bPrice": 2500.00,
    "testIds": ["test_id_1", "test_id_2", "test_id_3"]
  }'
```

**Expected Response:**

- Status: 201 Created
- Body: Package with:
  - `isCorporate`: true
  - `b2bPrice`: 2500.00
  - `category`: "Corporate"
  - `discountPercent`: 20
  - `mrp`: individualPrice \* 0.80

**Validation:**

- ✅ Corporate flag set correctly
- ✅ B2B price saved correctly
- ✅ Regular discount still applied to mrp

---

## Verification Checklist

After running all tests, verify:

### Functionality

- [ ] All valid packages created successfully
- [ ] All invalid requests rejected appropriately
- [ ] Pricing calculations correct in all scenarios
- [ ] Test associations created correctly
- [ ] Default values applied correctly

### Validation

- [ ] Required field validation working
- [ ] Discount range validation working (0-100)
- [ ] Empty testIds array rejected
- [ ] Invalid test IDs rejected
- [ ] Duplicate package codes rejected

### Error Handling

- [ ] 400 errors for validation failures
- [ ] 401 errors for unauthorized access
- [ ] 500 errors for server issues (if any)
- [ ] Error messages clear and specific
- [ ] Zod validation errors properly formatted

### Data Integrity

- [ ] No partial package creation on errors
- [ ] Test associations atomic with package creation
- [ ] Tenant isolation maintained
- [ ] Package codes remain unique

### Response Format

- [ ] 201 status for successful creation
- [ ] Complete package object returned
- [ ] All test details included
- [ ] Timestamps present (createdAt, updatedAt)

### Template Compliance

- [ ] API route follows api-template.ts structure
- [ ] Service method follows service-template.ts structure
- [ ] All imports at top of files
- [ ] No code between imports
- [ ] Proper JSDoc comments present

## Notes

1. **Test Data Setup**: Before running tests, ensure you have valid test IDs from your database. You can get these by calling `GET /api/lab-tests`.

2. **Authentication**: Replace `{your_token}` with a valid JWT token for your tenant.

3. **Pricing Verification**: When testing pricing calculations, manually verify:
   - individualPrice = sum of all test MRPs
   - mrp = individualPrice \* (1 - discountPercent / 100)
   - discountedPrice = mrp

4. **Database State**: Some tests (like duplicate code test) require specific database state. Run setup requests first.

5. **Cleanup**: After testing, you may want to delete test packages to keep your database clean.

## Success Criteria

All tests should pass with expected responses. The refactoring is successful if:

- ✅ All existing functionality preserved
- ✅ All validation rules working correctly
- ✅ Error handling improved and specific
- ✅ Template compliance achieved
- ✅ No breaking changes to API contract
- ✅ Zod validation working correctly
- ✅ Service layer properly used (no raw DB queries in API route)

## Reporting Issues

If any test fails or produces unexpected results, please report:

1. Test number and description
2. Request sent (including headers and body)
3. Expected response
4. Actual response received
5. Any error messages or stack traces
