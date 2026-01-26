# Task 15: POST /api/lab-tests - Manual Testing Instructions

## Overview

This document provides manual testing instructions for the refactored POST /api/lab-tests endpoint.

## Prerequisites

- Authenticated user with valid tenantId
- Authorization token/session
- Access to lab tests management interface

## Test Cases

### Test 1: Create Lab Test with Required Fields Only

**Description:** Create a minimal lab test with only required fields

**Request:**

```bash
curl -X POST "http://localhost:3000/api/lab-tests" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your-token}" \
  -d '{
    "code": "TEST001",
    "name": "Complete Blood Count",
    "category": "Hematology",
    "mrp": 500
  }'
```

**Expected Response:**

- Status: 201 Created
- Body: Created lab test object with:
  - Generated `id`
  - `tenantId` matching authenticated user
  - All provided fields
  - Default values for optional fields (e.g., `homeCollectionCharge: 0`, `turnaroundTime: 24`, `isActive: true`)
  - `createdAt` and `updatedAt` timestamps

**Validation:**

- Lab test appears in lab tests list
- All required fields are present
- Default values are correctly applied

---

### Test 2: Create Lab Test with All Fields

**Description:** Create a comprehensive lab test with all available fields

**Request:**

```bash
curl -X POST "http://localhost:3000/api/lab-tests" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your-token}" \
  -d '{
    "code": "TEST002",
    "name": "Lipid Profile",
    "category": "Biochemistry",
    "subCategory": "Cardiac Markers",
    "mrp": 800,
    "b2bPrice": 600,
    "homeCollectionCharge": 100,
    "sampleType": "Blood",
    "sampleVolume": "5ml",
    "container": "Red top",
    "turnaroundTime": 48,
    "methodology": "Enzymatic",
    "normalRangeMale": "150-200 mg/dL",
    "normalRangeFemale": "150-200 mg/dL",
    "normalRangeChild": "120-180 mg/dL",
    "unit": "mg/dL",
    "criticalValueMin": "50",
    "criticalValueMax": "400",
    "nablAccredited": true,
    "capAccredited": false,
    "ayushmanEligible": true,
    "gstRate": 5,
    "hsnCode": "30021000",
    "requiresFasting": true,
    "fastingHours": 12,
    "morningOnly": true,
    "requiresConsent": false,
    "testingDuration": 15,
    "capacityWeight": 2,
    "instructions": "Patient must fast for 12 hours before test",
    "isActive": true
  }'
```

**Expected Response:**

- Status: 201 Created
- Body: Created lab test object with all provided fields
- All values match the request

**Validation:**

- Lab test appears in lab tests list with all details
- All fields are correctly stored
- No data loss or transformation

---

### Test 3: Create Lab Test with Equipment Relation

**Description:** Create a lab test associated with specific equipment

**Prerequisites:**

- Have an existing equipment ID (e.g., from GET /api/equipment)

**Request:**

```bash
curl -X POST "http://localhost:3000/api/lab-tests" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your-token}" \
  -d '{
    "code": "TEST003",
    "name": "Blood Glucose",
    "category": "Biochemistry",
    "mrp": 150,
    "equipmentId": "{valid-equipment-id}"
  }'
```

**Expected Response:**

- Status: 201 Created
- Body: Created lab test object with `equipmentId` field populated

**Validation:**

- Lab test is associated with the specified equipment
- Equipment relation is correctly established
- Can retrieve lab test with equipment details via GET /api/lab-tests

---

### Test 4: Create Lab Test with Invalid Data (Validation Error)

**Description:** Attempt to create a lab test with missing required fields

**Request:**

```bash
curl -X POST "http://localhost:3000/api/lab-tests" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your-token}" \
  -d '{
    "code": "TEST004",
    "name": "Incomplete Test"
  }'
```

**Expected Response:**

- Status: 400 Bad Request
- Body: Error object with validation message indicating missing required fields (category, mrp)

**Validation:**

- No lab test is created
- Appropriate validation error message is returned

---

### Test 5: Create Lab Test with Duplicate Code

**Description:** Attempt to create a lab test with a code that already exists

**Prerequisites:**

- Have an existing lab test with code "TEST001"

**Request:**

```bash
curl -X POST "http://localhost:3000/api/lab-tests" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your-token}" \
  -d '{
    "code": "TEST001",
    "name": "Duplicate Test",
    "category": "Hematology",
    "mrp": 500
  }'
```

**Expected Response:**

- Status: 500 Internal Server Error (database constraint violation)
- Body: Error object with message about failed creation

**Validation:**

- No duplicate lab test is created
- Original lab test remains unchanged
- Error is properly handled

---

### Test 6: Create Lab Test with Invalid MRP (Negative Value)

**Description:** Attempt to create a lab test with negative MRP

**Request:**

```bash
curl -X POST "http://localhost:3000/api/lab-tests" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your-token}" \
  -d '{
    "code": "TEST005",
    "name": "Invalid Price Test",
    "category": "Hematology",
    "mrp": -100
  }'
```

**Expected Response:**

- Status: 400 Bad Request
- Body: Error object with validation message about MRP being non-negative

**Validation:**

- No lab test is created
- Validation catches negative price

---

### Test 7: Create Lab Test with Invalid Equipment ID

**Description:** Attempt to create a lab test with non-existent equipment ID

**Request:**

```bash
curl -X POST "http://localhost:3000/api/lab-tests" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your-token}" \
  -d '{
    "code": "TEST006",
    "name": "Invalid Equipment Test",
    "category": "Hematology",
    "mrp": 500,
    "equipmentId": "non-existent-id"
  }'
```

**Expected Response:**

- Status: 500 Internal Server Error (foreign key constraint violation)
- Body: Error object with message about failed creation

**Validation:**

- No lab test is created
- Foreign key constraint is enforced

---

### Test 8: Create Lab Test Without Authentication

**Description:** Attempt to create a lab test without authentication

**Request:**

```bash
curl -X POST "http://localhost:3000/api/lab-tests" \
  -H "Content-Type: application/json" \
  -d '{
    "code": "TEST007",
    "name": "Unauthorized Test",
    "category": "Hematology",
    "mrp": 500
  }'
```

**Expected Response:**

- Status: 401 Unauthorized
- Body: `{ "error": "Unauthorized" }`

**Validation:**

- No lab test is created
- Authentication is properly enforced

---

### Test 9: Create Lab Test with Fasting Requirements

**Description:** Create a lab test that requires fasting

**Request:**

```bash
curl -X POST "http://localhost:3000/api/lab-tests" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your-token}" \
  -d '{
    "code": "TEST008",
    "name": "Fasting Blood Sugar",
    "category": "Biochemistry",
    "mrp": 200,
    "requiresFasting": true,
    "fastingHours": 8,
    "morningOnly": true
  }'
```

**Expected Response:**

- Status: 201 Created
- Body: Created lab test with fasting requirements

**Validation:**

- Lab test has `requiresFasting: true`
- `fastingHours` is set to 8
- `morningOnly` is set to true
- These constraints are visible in lab test details

---

### Test 10: Create Lab Test with Scheduling Constraints

**Description:** Create a lab test with specific scheduling constraints

**Request:**

```bash
curl -X POST "http://localhost:3000/api/lab-tests" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your-token}" \
  -d '{
    "code": "TEST009",
    "name": "Complex Imaging Test",
    "category": "Radiology",
    "mrp": 2000,
    "testingDuration": 60,
    "capacityWeight": 5
  }'
```

**Expected Response:**

- Status: 201 Created
- Body: Created lab test with scheduling constraints

**Validation:**

- `testingDuration` is set to 60 minutes
- `capacityWeight` is set to 5
- These values are correctly stored and retrievable

---

## Verification Checklist

After completing all tests, verify:

- [ ] All successful creations return 201 status
- [ ] Created lab tests appear in GET /api/lab-tests list
- [ ] All field values are correctly stored
- [ ] Default values are applied correctly
- [ ] Equipment relations work correctly
- [ ] Validation errors return 400 status
- [ ] Authentication is enforced (401 for unauthenticated)
- [ ] Database constraints are enforced (unique code, foreign keys)
- [ ] Error messages are descriptive and helpful
- [ ] No raw database queries in API route
- [ ] Service layer method is used for all database operations
- [ ] Tenant isolation is maintained (tests only visible to creating tenant)

## Regression Testing

Verify that existing functionality still works:

- [ ] GET /api/lab-tests returns all lab tests including newly created ones
- [ ] GET /api/lab-tests/[id] returns newly created lab tests
- [ ] Lab test creation form in UI works correctly
- [ ] Lab tests appear in relevant dropdowns and selectors
- [ ] No performance degradation

## Notes

- Replace `{your-token}` with actual authentication token
- Replace `{valid-equipment-id}` with actual equipment ID from your system
- Test codes (TEST001, TEST002, etc.) should be unique in your system
- Some tests may need to be run in sequence (e.g., duplicate code test requires existing test)
- Adjust localhost:3000 to your actual server URL if different
