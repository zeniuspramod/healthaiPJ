# Additional Testing Instructions: PUT and DELETE /api/packages/[id]

## Overview

This document provides testing instructions for the refactored PUT and DELETE endpoints for package management. These endpoints complement the POST endpoint tested earlier.

## Prerequisites

- Valid authentication token with tenant access
- At least one existing package in the database (created via POST /api/packages)
- API testing tool (Postman, curl, or similar)
- Base URL: `http://localhost:3000` (or your deployment URL)

---

## PUT /api/packages/[id] Tests

### Test 1: Update Package Name

**Description:** Update only the package name

**Setup:** Create a package first or use existing package ID

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/packages/{package_id}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "name": "Updated Package Name"
  }'
```

**Expected Response:**

- Status: 200 OK
- Body: Updated package object with:
  - `name`: "Updated Package Name"
  - All other fields unchanged
  - `updatedAt`: New timestamp

**Validation:**

- ✅ Only name field updated
- ✅ Other fields preserved
- ✅ updatedAt timestamp changed

---

### Test 2: Update Multiple Fields

**Description:** Update name, category, and description together

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/packages/{package_id}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "name": "Comprehensive Health Panel",
    "category": "Health Checkup",
    "description": "Complete health screening with 10+ tests"
  }'
```

**Expected Response:**

- Status: 200 OK
- Body: Package with all three fields updated

**Validation:**

- ✅ All specified fields updated
- ✅ Unspecified fields preserved
- ✅ Pricing unchanged (no testIds update)

---

### Test 3: Update Discount Percentage

**Description:** Change discount percentage (triggers price recalculation if testIds also provided)

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/packages/{package_id}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "discountPercent": 25
  }'
```

**Expected Response:**

- Status: 200 OK
- Body: Package with:
  - `discountPercent`: 25
  - Note: Pricing may not recalculate unless testIds also provided

**Validation:**

- ✅ Discount percentage updated
- ✅ Check if pricing recalculated based on implementation

---

### Test 4: Update Test Associations

**Description:** Replace all test associations with new tests

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/packages/{package_id}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "testIds": ["new_test_id_1", "new_test_id_2", "new_test_id_3"]
  }'
```

**Expected Response:**

- Status: 200 OK
- Body: Package with:
  - `tests`: Array with 3 new test associations
  - `individualPrice`: Recalculated (sum of new test MRPs)
  - `mrp`: Recalculated with discount
  - `discountedPrice`: Recalculated

**Validation:**

- ✅ Old test associations removed
- ✅ New test associations created
- ✅ Pricing recalculated correctly
- ✅ individualPrice = sum of new test MRPs
- ✅ mrp = individualPrice \* (1 - discountPercent / 100)

---

### Test 5: Update Tests and Discount Together

**Description:** Update both testIds and discountPercent simultaneously

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/packages/{package_id}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "testIds": ["test_id_1", "test_id_2"],
    "discountPercent": 30
  }'
```

**Expected Response:**

- Status: 200 OK
- Body: Package with:
  - New test associations
  - New discount percentage
  - Recalculated pricing with new discount

**Validation:**

- ✅ Tests updated
- ✅ Discount updated
- ✅ Pricing reflects both changes
- ✅ mrp = individualPrice \* 0.70 (30% discount)

---

### Test 6: Deactivate Package

**Description:** Set package to inactive

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/packages/{package_id}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "isActive": false
  }'
```

**Expected Response:**

- Status: 200 OK
- Body: Package with:
  - `isActive`: false

**Validation:**

- ✅ Package marked as inactive
- ✅ Package still exists in database
- ✅ Can be reactivated later

---

### Test 7: Update B2B Price

**Description:** Update corporate B2B pricing

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/packages/{package_id}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "b2bPrice": 3500.00
  }'
```

**Expected Response:**

- Status: 200 OK
- Body: Package with:
  - `b2bPrice`: 3500.00

**Validation:**

- ✅ B2B price updated
- ✅ Regular mrp unchanged

---

### Test 8: Invalid Discount (Negative)

**Description:** Attempt to set negative discount

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/packages/{package_id}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "discountPercent": -10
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
      "minimum": 0,
      "type": "number",
      "message": "Number must be greater than or equal to 0",
      "path": ["discountPercent"]
    }
  ]
}
```

**Validation:**

- ✅ Request rejected
- ✅ Validation error returned
- ✅ Package unchanged

---

### Test 9: Invalid Discount (Over 100)

**Description:** Attempt to set discount > 100%

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/packages/{package_id}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "discountPercent": 150
  }'
```

**Expected Response:**

- Status: 400 Bad Request
- Body: Validation error indicating discount must be <= 100

**Validation:**

- ✅ Request rejected
- ✅ Package unchanged

---

### Test 10: Empty Name

**Description:** Attempt to set empty package name

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/packages/{package_id}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "name": ""
  }'
```

**Expected Response:**

- Status: 400 Bad Request
- Body: Validation error indicating name is required

**Validation:**

- ✅ Request rejected
- ✅ Package name unchanged

---

### Test 11: Empty TestIds Array

**Description:** Attempt to update with empty testIds array

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/packages/{package_id}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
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
      "message": "At least one test is required",
      "path": ["testIds"]
    }
  ]
}
```

**Validation:**

- ✅ Request rejected
- ✅ Test associations unchanged

---

### Test 12: Invalid Test IDs

**Description:** Attempt to update with non-existent test IDs

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/packages/{package_id}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "testIds": ["invalid_test_1", "invalid_test_2"]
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

- ✅ Request rejected
- ✅ Test associations unchanged

---

### Test 13: Non-Existent Package

**Description:** Attempt to update package that doesn't exist

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/packages/non_existent_id" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "name": "Updated Name"
  }'
```

**Expected Response:**

- Status: 404 Not Found
- Body:

```json
{
  "error": "Package not found"
}
```

**Validation:**

- ✅ 404 status returned
- ✅ Clear error message

---

### Test 14: Unauthorized Update

**Description:** Attempt to update without authentication

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/packages/{package_id}" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Unauthorized Update"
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

- ✅ Request rejected
- ✅ Package unchanged

---

## DELETE /api/packages/[id] Tests

### Test 15: Delete Package (Soft Delete)

**Description:** Delete a package (soft delete - sets isActive to false)

**Request:**

```bash
curl -X DELETE "http://localhost:3000/api/packages/{package_id}" \
  -H "Authorization: Bearer {your_token}"
```

**Expected Response:**

- Status: 200 OK
- Body:

```json
{
  "success": true,
  "message": "Package deleted successfully"
}
```

**Validation:**

- ✅ Success response returned
- ✅ Package still exists in database
- ✅ Package `isActive` set to false
- ✅ Package data preserved for historical records

**Verification:**

```bash
# Verify package still exists but is inactive
curl -X GET "http://localhost:3000/api/packages" \
  -H "Authorization: Bearer {your_token}"
```

---

### Test 16: Delete Non-Existent Package

**Description:** Attempt to delete package that doesn't exist

**Request:**

```bash
curl -X DELETE "http://localhost:3000/api/packages/non_existent_id" \
  -H "Authorization: Bearer {your_token}"
```

**Expected Response:**

- Status: 404 Not Found
- Body:

```json
{
  "error": "Package not found"
}
```

**Validation:**

- ✅ 404 status returned
- ✅ Clear error message

---

### Test 17: Delete Already Deleted Package

**Description:** Attempt to delete a package that's already inactive

**Setup:** First delete a package, then try to delete it again

**Request 1 (Setup):**

```bash
curl -X DELETE "http://localhost:3000/api/packages/{package_id}" \
  -H "Authorization: Bearer {your_token}"
```

**Request 2 (Test):**

```bash
curl -X DELETE "http://localhost:3000/api/packages/{package_id}" \
  -H "Authorization: Bearer {your_token}"
```

**Expected Response:**

- Status: 200 OK (idempotent operation)
- Body:

```json
{
  "success": true,
  "message": "Package deleted successfully"
}
```

**Validation:**

- ✅ Operation succeeds (idempotent)
- ✅ Package remains inactive

---

### Test 18: Unauthorized Delete

**Description:** Attempt to delete without authentication

**Request:**

```bash
curl -X DELETE "http://localhost:3000/api/packages/{package_id}"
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

- ✅ Request rejected
- ✅ Package unchanged

---

### Test 19: Reactivate Deleted Package

**Description:** Reactivate a soft-deleted package using PUT

**Setup:** First delete a package

**Request 1 (Delete):**

```bash
curl -X DELETE "http://localhost:3000/api/packages/{package_id}" \
  -H "Authorization: Bearer {your_token}"
```

**Request 2 (Reactivate):**

```bash
curl -X PUT "http://localhost:3000/api/packages/{package_id}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "isActive": true
  }'
```

**Expected Response:**

- Status: 200 OK
- Body: Package with `isActive`: true

**Validation:**

- ✅ Package reactivated successfully
- ✅ All data preserved
- ✅ Package appears in active listings

---

## Integration Test Scenarios

### Scenario 1: Complete Package Lifecycle

**Description:** Test full CRUD operations on a package

**Steps:**

1. **Create** package with POST
2. **Update** name with PUT
3. **Update** tests with PUT
4. **Delete** with DELETE
5. **Reactivate** with PUT
6. **Delete** again with DELETE

**Validation:**

- ✅ All operations succeed
- ✅ Data consistency maintained
- ✅ Soft delete preserves data

---

### Scenario 2: Pricing Recalculation Flow

**Description:** Verify pricing updates correctly

**Steps:**

1. Create package with 2 tests, 10% discount
2. Note initial pricing
3. Update to 3 tests, keep discount
4. Verify pricing recalculated
5. Update discount to 20%, keep tests
6. Verify pricing recalculated again

**Validation:**

- ✅ Pricing correct at each step
- ✅ individualPrice = sum of test MRPs
- ✅ mrp reflects current discount

---

## Verification Checklist

### PUT Endpoint

- [ ] All valid updates succeed
- [ ] Partial updates work (only specified fields change)
- [ ] Test association updates work correctly
- [ ] Pricing recalculates when testIds updated
- [ ] Validation errors returned for invalid data
- [ ] 404 for non-existent packages
- [ ] 401 for unauthorized requests
- [ ] Zod validation working correctly

### DELETE Endpoint

- [ ] Soft delete works (sets isActive to false)
- [ ] Package data preserved after delete
- [ ] Success response returned
- [ ] 404 for non-existent packages
- [ ] 401 for unauthorized requests
- [ ] Idempotent (can delete already deleted)
- [ ] Can reactivate deleted packages

### Template Compliance

- [ ] All imports at top of file
- [ ] No code between imports
- [ ] Proper JSDoc comments
- [ ] 5-step handler structure
- [ ] Zod validation schemas
- [ ] Specific error handling
- [ ] Rate limiting applied

## Success Criteria

All tests should pass with expected responses. The refactoring is successful if:

- ✅ All existing functionality preserved
- ✅ Validation working correctly
- ✅ Error handling improved
- ✅ Template compliance achieved
- ✅ No breaking changes
- ✅ Soft delete working properly
- ✅ Pricing recalculation correct

## Notes

1. **Soft Delete**: DELETE performs soft delete (sets isActive to false), preserving data for historical records
2. **Pricing Recalculation**: Only happens when testIds are updated in PUT request
3. **Idempotency**: DELETE is idempotent - can be called multiple times safely
4. **Reactivation**: Deleted packages can be reactivated using PUT with isActive: true
5. **Test IDs**: Use valid test IDs from your database for testing

## Reporting Issues

If any test fails, please report:

1. Test number and description
2. Request sent (method, URL, headers, body)
3. Expected response
4. Actual response received
5. Any error messages or stack traces
