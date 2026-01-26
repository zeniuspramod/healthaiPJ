# Task 10: Manual Testing Instructions for POST /api/imaging

## Overview

This document provides manual testing instructions for the refactored POST /api/imaging endpoint. The endpoint creates new imaging services in the catalog.

## Prerequisites

- Authenticated user with valid tenantId
- Authorization token/session
- Access to imaging services management page

## Test Cases

### Test 1: Create Basic Imaging Service (X-Ray)

**Request:**

```bash
curl -X POST "http://localhost:3000/api/imaging" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "code": "XRAY_CHEST_001",
    "name": "Chest X-Ray PA View",
    "category": "xray",
    "subCategory": "chest_xray",
    "mrp": 500,
    "b2bPrice": 400,
    "testingDuration": 15,
    "turnaroundTime": 2,
    "equipmentId": null,
    "requiresFasting": false,
    "morningOnly": false,
    "requiresContrast": false,
    "requiresConsent": false,
    "capacityWeight": 1,
    "radiationExposure": "Low",
    "preparation": null,
    "gstRate": 5,
    "hsnCode": "9018",
    "isActive": true
  }'
```

**Expected Response:**

- Status: 201 Created
- Body: Created imaging service object with all fields including:
  - `id` (generated)
  - `tenantId` (from authenticated user)
  - All input fields
  - `createdAt` and `updatedAt` timestamps

**Example Response:**

```json
{
  "id": "clx123abc456",
  "tenantId": "tenant_123",
  "code": "XRAY_CHEST_001",
  "name": "Chest X-Ray PA View",
  "category": "xray",
  "subCategory": "chest_xray",
  "mrp": 500,
  "b2bPrice": 400,
  "testingDuration": 15,
  "requiresAppointment": true,
  "requiresContrast": false,
  "requiresFasting": false,
  "morningOnly": false,
  "preparation": null,
  "requiresConsent": false,
  "radiationExposure": "Low",
  "equipmentId": null,
  "turnaroundTime": 2,
  "capacityWeight": 1,
  "gstRate": 5,
  "hsnCode": "9018",
  "isActive": true,
  "createdAt": "2024-01-15T10:30:00.000Z",
  "updatedAt": "2024-01-15T10:30:00.000Z"
}
```

---

### Test 2: Create CT Scan with Equipment

**Request:**

```bash
curl -X POST "http://localhost:3000/api/imaging" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "code": "CT_BRAIN_001",
    "name": "CT Brain Plain",
    "category": "ct",
    "subCategory": "brain",
    "mrp": 3500,
    "b2bPrice": 3000,
    "testingDuration": 30,
    "turnaroundTime": 24,
    "equipmentId": "equipment_ct_001",
    "requiresFasting": false,
    "morningOnly": false,
    "requiresContrast": false,
    "requiresConsent": true,
    "capacityWeight": 3,
    "radiationExposure": "Medium",
    "preparation": "Remove all metal objects",
    "gstRate": 5,
    "hsnCode": "9018",
    "isActive": true
  }'
```

**Expected Response:**

- Status: 201 Created
- Body: Created imaging service with equipmentId populated

---

### Test 3: Create MRI with Contrast

**Request:**

```bash
curl -X POST "http://localhost:3000/api/imaging" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "code": "MRI_BRAIN_CONTRAST",
    "name": "MRI Brain with Contrast",
    "category": "mri",
    "subCategory": "brain",
    "mrp": 8000,
    "b2bPrice": 7000,
    "testingDuration": 60,
    "turnaroundTime": 48,
    "equipmentId": "equipment_mri_001",
    "requiresFasting": true,
    "morningOnly": true,
    "requiresContrast": true,
    "requiresConsent": true,
    "capacityWeight": 5,
    "radiationExposure": "None",
    "preparation": "Fasting for 6 hours. Remove all metal objects. Inform if you have any implants.",
    "gstRate": 5,
    "hsnCode": "9018",
    "isActive": true
  }'
```

**Expected Response:**

- Status: 201 Created
- Body: Created imaging service with all constraint flags set correctly

---

### Test 4: Create Ultrasound Service

**Request:**

```bash
curl -X POST "http://localhost:3000/api/imaging" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "code": "USG_ABDOMEN_001",
    "name": "Ultrasound Abdomen Complete",
    "category": "sonography",
    "subCategory": "abdominal",
    "mrp": 1200,
    "b2bPrice": 1000,
    "testingDuration": 20,
    "turnaroundTime": 2,
    "equipmentId": null,
    "requiresFasting": true,
    "morningOnly": true,
    "requiresContrast": false,
    "requiresConsent": false,
    "capacityWeight": 2,
    "radiationExposure": "None",
    "preparation": "Fasting for 6 hours. Drink 4-5 glasses of water 1 hour before test.",
    "gstRate": 5,
    "hsnCode": "9018",
    "isActive": true
  }'
```

**Expected Response:**

- Status: 201 Created
- Body: Created imaging service with fasting and morning-only requirements

---

### Test 5: Validation Error - Missing Required Field

**Request:**

```bash
curl -X POST "http://localhost:3000/api/imaging" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "name": "Test Service",
    "category": "xray",
    "mrp": 500
  }'
```

**Expected Response:**

- Status: 400 Bad Request
- Body: Validation error message indicating missing required field (code)

**Example Response:**

```json
{
  "error": "Validation error: code is required"
}
```

---

### Test 6: Validation Error - Invalid MRP (Negative)

**Request:**

```bash
curl -X POST "http://localhost:3000/api/imaging" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "code": "TEST_001",
    "name": "Test Service",
    "category": "xray",
    "mrp": -100,
    "testingDuration": 30,
    "turnaroundTime": 24,
    "requiresFasting": false,
    "morningOnly": false,
    "requiresContrast": false,
    "requiresConsent": false,
    "capacityWeight": 2,
    "gstRate": 5,
    "isActive": true
  }'
```

**Expected Response:**

- Status: 400 Bad Request
- Body: Validation error message indicating MRP must be non-negative

---

### Test 7: Validation Error - Invalid Testing Duration

**Request:**

```bash
curl -X POST "http://localhost:3000/api/imaging" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "code": "TEST_002",
    "name": "Test Service",
    "category": "xray",
    "mrp": 500,
    "testingDuration": 300,
    "turnaroundTime": 24,
    "requiresFasting": false,
    "morningOnly": false,
    "requiresContrast": false,
    "requiresConsent": false,
    "capacityWeight": 2,
    "gstRate": 5,
    "isActive": true
  }'
```

**Expected Response:**

- Status: 400 Bad Request
- Body: Validation error message indicating testingDuration must be max 240 minutes

---

### Test 8: Validation Error - Invalid Capacity Weight

**Request:**

```bash
curl -X POST "http://localhost:3000/api/imaging" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "code": "TEST_003",
    "name": "Test Service",
    "category": "xray",
    "mrp": 500,
    "testingDuration": 30,
    "turnaroundTime": 24,
    "requiresFasting": false,
    "morningOnly": false,
    "requiresContrast": false,
    "requiresConsent": false,
    "capacityWeight": 15,
    "gstRate": 5,
    "isActive": true
  }'
```

**Expected Response:**

- Status: 400 Bad Request
- Body: Validation error message indicating capacityWeight must be max 10

---

### Test 9: Unauthorized Access

**Request:**

```bash
curl -X POST "http://localhost:3000/api/imaging" \
  -H "Content-Type: application/json" \
  -d '{
    "code": "TEST_004",
    "name": "Test Service",
    "category": "xray",
    "mrp": 500,
    "testingDuration": 30,
    "turnaroundTime": 24,
    "requiresFasting": false,
    "morningOnly": false,
    "requiresContrast": false,
    "requiresConsent": false,
    "capacityWeight": 2,
    "gstRate": 5,
    "isActive": true
  }'
```

**Expected Response:**

- Status: 401 Unauthorized
- Body: Error message

**Example Response:**

```json
{
  "error": "Unauthorized"
}
```

---

### Test 10: Duplicate Code Error

**Request:**

```bash
# First, create a service with code "DUPLICATE_001"
curl -X POST "http://localhost:3000/api/imaging" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "code": "DUPLICATE_001",
    "name": "First Service",
    "category": "xray",
    "mrp": 500,
    "testingDuration": 30,
    "turnaroundTime": 24,
    "requiresFasting": false,
    "morningOnly": false,
    "requiresContrast": false,
    "requiresConsent": false,
    "capacityWeight": 2,
    "gstRate": 5,
    "isActive": true
  }'

# Then, try to create another service with the same code
curl -X POST "http://localhost:3000/api/imaging" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "code": "DUPLICATE_001",
    "name": "Second Service",
    "category": "xray",
    "mrp": 600,
    "testingDuration": 30,
    "turnaroundTime": 24,
    "requiresFasting": false,
    "morningOnly": false,
    "requiresContrast": false,
    "requiresConsent": false,
    "capacityWeight": 2,
    "gstRate": 5,
    "isActive": true
  }'
```

**Expected Response:**

- Status: 500 Internal Server Error (database constraint violation)
- Body: Error message about duplicate code

---

## Verification Checklist

After running all tests, verify:

- [ ] Test 1: Basic X-Ray service created successfully
- [ ] Test 2: CT scan with equipment created successfully
- [ ] Test 3: MRI with contrast and constraints created successfully
- [ ] Test 4: Ultrasound with fasting requirement created successfully
- [ ] Test 5: Missing required field returns 400 error
- [ ] Test 6: Negative MRP returns 400 error
- [ ] Test 7: Invalid testing duration returns 400 error
- [ ] Test 8: Invalid capacity weight returns 400 error
- [ ] Test 9: Unauthorized request returns 401 error
- [ ] Test 10: Duplicate code returns 500 error
- [ ] All created services appear in GET /api/imaging list
- [ ] All created services have correct tenantId
- [ ] All created services have generated id and timestamps
- [ ] Response schemas match exactly with previous implementation
- [ ] No raw database queries remain in API route
- [ ] Service method properly uses getDiagnosticTenantContext

## Additional Verification

### Database Verification

After creating services, verify in the database:

```sql
SELECT * FROM imaging_services WHERE tenant_id = 'your_tenant_id' ORDER BY created_at DESC;
```

Verify:

- All fields are populated correctly
- tenantId matches authenticated user
- Timestamps are set
- Unique constraint on code is enforced

### UI Verification

1. Navigate to Imaging Services Settings page
2. Verify newly created services appear in the list
3. Verify all fields display correctly
4. Verify services can be used in imaging orders

## Notes

- Replace `{your_token}` with actual authentication token
- Replace `equipment_ct_001` and `equipment_mri_001` with actual equipment IDs from your database
- All tests should maintain exact same behavior as before refactoring
- Response times should be similar or better than before refactoring
