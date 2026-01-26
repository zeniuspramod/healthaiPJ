# Task 16 Testing Instructions: PUT /api/lab-tests/[id] and DELETE /api/lab-tests/[id]

## Overview

This document provides manual testing instructions for the refactored PUT and DELETE endpoints for lab tests.

**Refactored Endpoints**:

- PUT /api/lab-tests/[id] - Update a lab test
- DELETE /api/lab-tests/[id] - Delete a lab test

**Changes Made**:

- Moved database operations from API routes to `LabTestService.updateLabTest()` and `LabTestService.deleteLabTest()`
- Removed raw Prisma client calls from API routes
- Maintained exact request/response schemas and behavior
- Added proper error handling for not found cases

## Prerequisites

1. Ensure you have a valid authentication token
2. Have at least one lab test created in the system
3. Note the ID of a test lab test for testing
4. Have access to the diagnostic center application

## Test Cases

### Test 1: Update Lab Test - Full Update

**Purpose**: Verify that updating all fields of a lab test works correctly

**Request**:

```bash
curl -X PUT "http://localhost:3000/api/lab-tests/{test-id}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your-token}" \
  -d '{
    "code": "CBC_UPDATED",
    "name": "Complete Blood Count - Updated",
    "category": "Hematology",
    "subCategory": "Blood Tests",
    "mrp": 450.00,
    "b2bPrice": 350.00,
    "homeCollectionCharge": 75.00,
    "sampleType": "Blood",
    "sampleVolume": "5ml",
    "container": "Purple top EDTA tube",
    "turnaroundTime": 24,
    "methodology": "Automated Cell Counter",
    "equipmentId": null,
    "normalRangeMale": "4.5-5.5 million cells/mcL",
    "normalRangeFemale": "4.0-5.0 million cells/mcL",
    "normalRangeChild": "3.8-5.5 million cells/mcL",
    "unit": "million cells/mcL",
    "criticalValueMin": 2.5,
    "criticalValueMax": 7.0,
    "nablAccredited": true,
    "capAccredited": false,
    "ayushmanEligible": true,
    "gstRate": 5.0,
    "hsnCode": "30021000",
    "requiresFasting": false,
    "requiresConsent": false,
    "instructions": "No special preparation required. Updated instructions.",
    "isActive": true
  }'
```

**Expected Response**: 200 OK

```json
{
  "id": "{test-id}",
  "tenantId": "{tenant-id}",
  "code": "CBC_UPDATED",
  "name": "Complete Blood Count - Updated",
  "category": "Hematology",
  "subCategory": "Blood Tests",
  "mrp": 450.0,
  "b2bPrice": 350.0,
  "homeCollectionCharge": 75.0,
  "sampleType": "Blood",
  "sampleVolume": "5ml",
  "container": "Purple top EDTA tube",
  "turnaroundTime": 24,
  "methodology": "Automated Cell Counter",
  "equipmentId": null,
  "normalRangeMale": "4.5-5.5 million cells/mcL",
  "normalRangeFemale": "4.0-5.0 million cells/mcL",
  "normalRangeChild": "3.8-5.5 million cells/mcL",
  "unit": "million cells/mcL",
  "criticalValueMin": 2.5,
  "criticalValueMax": 7.0,
  "nablAccredited": true,
  "capAccredited": false,
  "ayushmanEligible": true,
  "gstRate": 5.0,
  "hsnCode": "30021000",
  "requiresFasting": false,
  "requiresConsent": false,
  "instructions": "No special preparation required. Updated instructions.",
  "isActive": true,
  "createdAt": "2024-01-15T10:00:00.000Z",
  "updatedAt": "2024-01-15T11:30:00.000Z"
}
```

**Verification**:

- ✅ All fields are updated correctly
- ✅ Response includes all lab test fields
- ✅ updatedAt timestamp is updated
- ✅ Status code is 200

---

### Test 2: Update Lab Test - Partial Update

**Purpose**: Verify that updating only some fields works correctly and defaults are applied

**Request**:

```bash
curl -X PUT "http://localhost:3000/api/lab-tests/{test-id}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your-token}" \
  -d '{
    "code": "CBC_001",
    "name": "Complete Blood Count - Partial Update",
    "category": "Hematology",
    "mrp": 500.00,
    "sampleType": "Blood"
  }'
```

**Expected Response**: 200 OK

```json
{
  "id": "{test-id}",
  "tenantId": "{tenant-id}",
  "code": "CBC_001",
  "name": "Complete Blood Count - Partial Update",
  "category": "Hematology",
  "subCategory": null,
  "mrp": 500.0,
  "b2bPrice": null,
  "homeCollectionCharge": 0,
  "sampleType": "Blood",
  "sampleVolume": null,
  "container": null,
  "turnaroundTime": 24,
  "methodology": null,
  "equipmentId": null,
  "normalRangeMale": null,
  "normalRangeFemale": null,
  "normalRangeChild": null,
  "unit": null,
  "criticalValueMin": null,
  "criticalValueMax": null,
  "nablAccredited": false,
  "capAccredited": false,
  "ayushmanEligible": false,
  "gstRate": 5,
  "hsnCode": null,
  "requiresFasting": false,
  "requiresConsent": false,
  "instructions": null,
  "isActive": true,
  "createdAt": "2024-01-15T10:00:00.000Z",
  "updatedAt": "2024-01-15T11:35:00.000Z"
}
```

**Verification**:

- ✅ Specified fields are updated
- ✅ Default values are applied to unspecified fields:
  - homeCollectionCharge: 0
  - turnaroundTime: 24
  - nablAccredited: false
  - capAccredited: false
  - ayushmanEligible: false
  - gstRate: 5
  - requiresFasting: false
  - requiresConsent: false
  - isActive: true
- ✅ Null values are applied to optional fields
- ✅ Status code is 200

---

### Test 3: Update Lab Test - Not Found

**Purpose**: Verify proper error handling when lab test doesn't exist

**Request**:

```bash
curl -X PUT "http://localhost:3000/api/lab-tests/non-existent-id" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your-token}" \
  -d '{
    "code": "TEST_001",
    "name": "Test",
    "category": "Test",
    "mrp": 100,
    "sampleType": "Blood"
  }'
```

**Expected Response**: 404 Not Found

```json
{
  "error": "Lab test not found"
}
```

**Verification**:

- ✅ Status code is 404
- ✅ Error message is "Lab test not found"

---

### Test 4: Update Lab Test - Unauthorized

**Purpose**: Verify authentication is required

**Request**:

```bash
curl -X PUT "http://localhost:3000/api/lab-tests/{test-id}" \
  -H "Content-Type: application/json" \
  -d '{
    "code": "TEST_001",
    "name": "Test",
    "category": "Test",
    "mrp": 100,
    "sampleType": "Blood"
  }'
```

**Expected Response**: 401 Unauthorized

```json
{
  "error": "Unauthorized"
}
```

**Verification**:

- ✅ Status code is 401
- ✅ Error message is "Unauthorized"

---

### Test 5: Update Lab Test - Tenant Isolation

**Purpose**: Verify that users can only update lab tests belonging to their tenant

**Setup**:

1. Create a lab test with tenant A
2. Try to update it using credentials from tenant B

**Request** (using tenant B credentials):

```bash
curl -X PUT "http://localhost:3000/api/lab-tests/{tenant-a-test-id}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {tenant-b-token}" \
  -d '{
    "code": "TEST_001",
    "name": "Test",
    "category": "Test",
    "mrp": 100,
    "sampleType": "Blood"
  }'
```

**Expected Response**: 404 Not Found

```json
{
  "error": "Lab test not found"
}
```

**Verification**:

- ✅ Status code is 404 (test not found for this tenant)
- ✅ Tenant B cannot update tenant A's lab test

---

### Test 6: Update Lab Test - isActive Flag

**Purpose**: Verify that the isActive flag can be toggled

**Request** (deactivate):

```bash
curl -X PUT "http://localhost:3000/api/lab-tests/{test-id}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your-token}" \
  -d '{
    "code": "CBC_001",
    "name": "Complete Blood Count",
    "category": "Hematology",
    "mrp": 400,
    "sampleType": "Blood",
    "isActive": false
  }'
```

**Expected Response**: 200 OK with isActive: false

**Request** (reactivate):

```bash
curl -X PUT "http://localhost:3000/api/lab-tests/{test-id}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your-token}" \
  -d '{
    "code": "CBC_001",
    "name": "Complete Blood Count",
    "category": "Hematology",
    "mrp": 400,
    "sampleType": "Blood",
    "isActive": true
  }'
```

**Expected Response**: 200 OK with isActive: true

**Verification**:

- ✅ isActive flag can be set to false
- ✅ isActive flag can be set to true
- ✅ Default value is true when not specified

---

### Test 7: Delete Lab Test - Success

**Purpose**: Verify that deleting a lab test works correctly

**Request**:

```bash
curl -X DELETE "http://localhost:3000/api/lab-tests/{test-id}" \
  -H "Authorization: Bearer {your-token}"
```

**Expected Response**: 200 OK

```json
{
  "success": true
}
```

**Verification**:

- ✅ Status code is 200
- ✅ Response contains success: true
- ✅ Lab test is deleted from database
- ✅ Subsequent GET request returns 404

---

### Test 8: Delete Lab Test - Not Found

**Purpose**: Verify proper error handling when lab test doesn't exist

**Request**:

```bash
curl -X DELETE "http://localhost:3000/api/lab-tests/non-existent-id" \
  -H "Authorization: Bearer {your-token}"
```

**Expected Response**: 404 Not Found

```json
{
  "error": "Lab test not found"
}
```

**Verification**:

- ✅ Status code is 404
- ✅ Error message is "Lab test not found"

---

### Test 9: Delete Lab Test - Unauthorized

**Purpose**: Verify authentication is required

**Request**:

```bash
curl -X DELETE "http://localhost:3000/api/lab-tests/{test-id}"
```

**Expected Response**: 401 Unauthorized

```json
{
  "error": "Unauthorized"
}
```

**Verification**:

- ✅ Status code is 401
- ✅ Error message is "Unauthorized"

---

### Test 10: Delete Lab Test - Tenant Isolation

**Purpose**: Verify that users can only delete lab tests belonging to their tenant

**Setup**:

1. Create a lab test with tenant A
2. Try to delete it using credentials from tenant B

**Request** (using tenant B credentials):

```bash
curl -X DELETE "http://localhost:3000/api/lab-tests/{tenant-a-test-id}" \
  -H "Authorization: Bearer {tenant-b-token}"
```

**Expected Response**: 404 Not Found

```json
{
  "error": "Lab test not found"
}
```

**Verification**:

- ✅ Status code is 404 (test not found for this tenant)
- ✅ Tenant B cannot delete tenant A's lab test
- ✅ Tenant A's lab test remains in database

---

## Edge Cases to Test

### Edge Case 1: Update with Empty Strings

**Request**:

```bash
curl -X PUT "http://localhost:3000/api/lab-tests/{test-id}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your-token}" \
  -d '{
    "code": "CBC_001",
    "name": "Complete Blood Count",
    "category": "Hematology",
    "mrp": 400,
    "sampleType": "Blood",
    "subCategory": "",
    "methodology": "",
    "instructions": ""
  }'
```

**Expected Behavior**: Empty strings should be treated as null (due to || null logic)

---

### Edge Case 2: Update with Zero Values

**Request**:

```bash
curl -X PUT "http://localhost:3000/api/lab-tests/{test-id}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your-token}" \
  -d '{
    "code": "FREE_TEST",
    "name": "Free Test",
    "category": "Promotional",
    "mrp": 0,
    "b2bPrice": 0,
    "homeCollectionCharge": 0,
    "sampleType": "Blood"
  }'
```

**Expected Behavior**: Zero values should be preserved (not converted to defaults)

---

### Edge Case 3: Update with Negative Values

**Request**:

```bash
curl -X PUT "http://localhost:3000/api/lab-tests/{test-id}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your-token}" \
  -d '{
    "code": "TEST_001",
    "name": "Test",
    "category": "Test",
    "mrp": -100,
    "sampleType": "Blood"
  }'
```

**Expected Behavior**: Should accept negative values (validation can be added later if needed)

---

## Testing Checklist

Before marking this task as complete, verify:

- [ ] PUT endpoint updates all fields correctly
- [ ] PUT endpoint applies default values correctly
- [ ] PUT endpoint returns 404 for non-existent tests
- [ ] PUT endpoint returns 401 for unauthorized requests
- [ ] PUT endpoint enforces tenant isolation
- [ ] PUT endpoint handles isActive flag correctly
- [ ] DELETE endpoint deletes tests successfully
- [ ] DELETE endpoint returns 404 for non-existent tests
- [ ] DELETE endpoint returns 401 for unauthorized requests
- [ ] DELETE endpoint enforces tenant isolation
- [ ] No raw database queries in API route
- [ ] All database operations in service layer
- [ ] Error messages match previous behavior
- [ ] Response schemas match previous behavior
- [ ] Status codes match previous behavior

## Notes

- The refactored endpoints maintain exact API contract compatibility
- All database operations are now in the service layer
- Tenant isolation is enforced at the service level
- Error handling includes specific 404 responses for not found cases
- Default values are applied consistently with previous behavior
