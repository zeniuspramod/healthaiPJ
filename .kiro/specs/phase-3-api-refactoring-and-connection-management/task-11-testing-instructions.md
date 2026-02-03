# Task 11 Testing Instructions: PUT /api/imaging/[id] and DELETE /api/imaging/[id]

## Overview

This document provides manual testing instructions for the refactored PUT and DELETE endpoints for imaging services.

## Prerequisites

1. Ensure the application is running
2. Have valid authentication credentials
3. Have at least one imaging service created for testing
4. Note the ID of an existing imaging service for testing

## Test Cases

### Test 1: Update Imaging Service - Full Update

**Purpose:** Verify that all fields can be updated successfully

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/imaging/{service-id}" \
  -H "Authorization: Bearer {your-token}" \
  -H "Content-Type: application/json" \
  -d '{
    "code": "XRAY_CHEST_UPDATED",
    "name": "Chest X-Ray (Updated)",
    "category": "xray",
    "subCategory": "chest_xray",
    "mrp": 1200,
    "b2bPrice": 900,
    "duration": 20,
    "turnaroundTime": 12,
    "equipmentId": "{equipment-id}",
    "requiresFasting": false,
    "requiresContrast": false,
    "requiresConsent": true,
    "radiationExposure": "Low",
    "preparation": "Remove metal objects",
    "gstRate": 5,
    "hsnCode": "9018",
    "isActive": true
  }'
```

**Expected Response:** 200 OK

```json
{
  "id": "{service-id}",
  "tenantId": "{tenant-id}",
  "code": "XRAY_CHEST_UPDATED",
  "name": "Chest X-Ray (Updated)",
  "category": "xray",
  "subCategory": "chest_xray",
  "mrp": 1200,
  "b2bPrice": 900,
  "testingDuration": 20,
  "turnaroundTime": 12,
  "equipmentId": "{equipment-id}",
  "requiresFasting": false,
  "requiresContrast": false,
  "requiresConsent": true,
  "radiationExposure": "Low",
  "preparation": "Remove metal objects",
  "gstRate": 5,
  "hsnCode": "9018",
  "isActive": true,
  "requiresAppointment": true,
  "morningOnly": false,
  "capacityWeight": 2,
  "createdAt": "...",
  "updatedAt": "..."
}
```

**Verification:**

- Response status is 200
- All updated fields reflect the new values
- `testingDuration` field contains the value from `duration` in request
- `updatedAt` timestamp is updated

---

### Test 2: Update Imaging Service - Partial Update

**Purpose:** Verify that partial updates work correctly

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/imaging/{service-id}" \
  -H "Authorization: Bearer {your-token}" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Updated Name Only",
    "mrp": 1500
  }'
```

**Expected Response:** 200 OK with only specified fields updated

**Verification:**

- Response status is 200
- Only `name` and `mrp` are updated
- Other fields remain unchanged from previous state

---

### Test 3: Update Imaging Service - Disconnect Equipment

**Purpose:** Verify that equipment can be disconnected

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/imaging/{service-id}" \
  -H "Authorization: Bearer {your-token}" \
  -H "Content-Type: application/json" \
  -d '{
    "equipmentId": null
  }'
```

**Expected Response:** 200 OK

```json
{
  "id": "{service-id}",
  "equipmentId": null,
  ...
}
```

**Verification:**

- Response status is 200
- `equipmentId` is null
- Equipment relation is disconnected

---

### Test 4: Update Imaging Service - Connect Equipment

**Purpose:** Verify that equipment can be connected

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/imaging/{service-id}" \
  -H "Authorization: Bearer {your-token}" \
  -H "Content-Type: application/json" \
  -d '{
    "equipmentId": "{valid-equipment-id}"
  }'
```

**Expected Response:** 200 OK with equipment connected

**Verification:**

- Response status is 200
- `equipmentId` matches the provided ID
- Equipment relation is established

---

### Test 5: Update Imaging Service - Default Values

**Purpose:** Verify that default values are applied correctly

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/imaging/{service-id}" \
  -H "Authorization: Bearer {your-token}" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Service",
    "duration": null,
    "turnaroundTime": null,
    "gstRate": null
  }'
```

**Expected Response:** 200 OK

```json
{
  "testingDuration": 30,
  "turnaroundTime": 24,
  "gstRate": 5,
  ...
}
```

**Verification:**

- Default values are applied: duration=30, turnaroundTime=24, gstRate=5

---

### Test 6: Update Imaging Service - Not Found

**Purpose:** Verify proper error handling for non-existent service

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/imaging/non-existent-id" \
  -H "Authorization: Bearer {your-token}" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test"
  }'
```

**Expected Response:** 404 Not Found

```json
{
  "error": "Imaging service not found"
}
```

**Verification:**

- Response status is 404
- Error message indicates service not found

---

### Test 7: Update Imaging Service - Unauthorized

**Purpose:** Verify authentication is required

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/imaging/{service-id}" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test"
  }'
```

**Expected Response:** 401 Unauthorized

```json
{
  "error": "Unauthorized"
}
```

**Verification:**

- Response status is 401
- Error message indicates unauthorized access

---

### Test 8: Update Imaging Service - Tenant Isolation

**Purpose:** Verify that users cannot update services from other tenants

**Setup:** Use credentials from Tenant A, try to update a service from Tenant B

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/imaging/{tenant-b-service-id}" \
  -H "Authorization: Bearer {tenant-a-token}" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Hacked"
  }'
```

**Expected Response:** 404 Not Found

```json
{
  "error": "Imaging service not found"
}
```

**Verification:**

- Response status is 404 (service not found for this tenant)
- Service from Tenant B remains unchanged
- **CRITICAL SECURITY TEST** - This verifies tenant isolation

---

### Test 9: Delete Imaging Service - Success

**Purpose:** Verify that imaging service can be deleted successfully

**Request:**

```bash
curl -X DELETE "http://localhost:3000/api/imaging/{service-id}" \
  -H "Authorization: Bearer {your-token}"
```

**Expected Response:** 200 OK

```json
{
  "success": true
}
```

**Verification:**

- Response status is 200
- Success confirmation returned
- Service is no longer retrievable via GET

---

### Test 10: Delete Imaging Service - Not Found

**Purpose:** Verify proper error handling for non-existent service

**Request:**

```bash
curl -X DELETE "http://localhost:3000/api/imaging/non-existent-id" \
  -H "Authorization: Bearer {your-token}"
```

**Expected Response:** 404 Not Found

```json
{
  "error": "Imaging service not found"
}
```

**Verification:**

- Response status is 404
- Error message indicates service not found

---

### Test 11: Delete Imaging Service - Unauthorized

**Purpose:** Verify authentication is required

**Request:**

```bash
curl -X DELETE "http://localhost:3000/api/imaging/{service-id}"
```

**Expected Response:** 401 Unauthorized

```json
{
  "error": "Unauthorized"
}
```

**Verification:**

- Response status is 401
- Error message indicates unauthorized access

---

### Test 12: Delete Imaging Service - Tenant Isolation

**Purpose:** Verify that users cannot delete services from other tenants

**Setup:** Use credentials from Tenant A, try to delete a service from Tenant B

**Request:**

```bash
curl -X DELETE "http://localhost:3000/api/imaging/{tenant-b-service-id}" \
  -H "Authorization: Bearer {tenant-a-token}"
```

**Expected Response:** 404 Not Found

```json
{
  "error": "Imaging service not found"
}
```

**Verification:**

- Response status is 404 (service not found for this tenant)
- Service from Tenant B remains intact
- **CRITICAL SECURITY TEST** - This verifies tenant isolation

---

### Test 13: Delete Imaging Service - With Related Orders (Edge Case)

**Purpose:** Verify behavior when deleting a service with related orders

**Setup:** Create an imaging order that references the service

**Request:**

```bash
curl -X DELETE "http://localhost:3000/api/imaging/{service-id-with-orders}" \
  -H "Authorization: Bearer {your-token}"
```

**Expected Response:** 500 Internal Server Error

```json
{
  "error": "Failed to delete imaging service"
}
```

**Verification:**

- Response status is 500
- Service is not deleted (database constraint prevents deletion)
- Error message indicates failure

---

## Integration Testing

### Test 14: Full Lifecycle Test

**Purpose:** Verify complete CRUD operations work together

**Steps:**

1. Create a new imaging service (POST /api/imaging)
2. Retrieve the service (GET /api/imaging/[id])
3. Update the service (PUT /api/imaging/[id])
4. Retrieve again to verify update (GET /api/imaging/[id])
5. Delete the service (DELETE /api/imaging/[id])
6. Verify deletion (GET /api/imaging/[id] should return 404)

**Verification:**

- All operations complete successfully
- Data consistency maintained throughout
- Final GET returns 404 after deletion

---

## Regression Testing

### Test 15: Verify Existing Functionality

**Purpose:** Ensure refactoring didn't break existing behavior

**Steps:**

1. Test GET /api/imaging (list all services)
2. Test POST /api/imaging (create new service)
3. Test GET /api/imaging/[id] (get single service)
4. Verify all responses match expected schemas

**Verification:**

- All existing endpoints still work
- Response schemas unchanged
- No new errors introduced

---

## Performance Testing

### Test 16: Response Time

**Purpose:** Verify refactoring didn't degrade performance

**Steps:**

1. Measure response time for PUT operation
2. Measure response time for DELETE operation
3. Compare with baseline (if available)

**Expected:**

- PUT response time < 200ms under normal load
- DELETE response time < 200ms under normal load

---

## Summary Checklist

After completing all tests, verify:

- [ ] All update operations work correctly
- [ ] All delete operations work correctly
- [ ] Partial updates work as expected
- [ ] Equipment relations can be connected/disconnected
- [ ] Default values are applied correctly
- [ ] 404 errors returned for non-existent services
- [ ] 401 errors returned for unauthorized requests
- [ ] Tenant isolation is enforced (critical security test)
- [ ] Database constraints are respected
- [ ] No raw DB queries remain in API route
- [ ] Service methods handle all business logic
- [ ] Response schemas match documentation
- [ ] Error handling is consistent
- [ ] Performance is acceptable

---

## Notes

- Replace `{service-id}`, `{your-token}`, `{equipment-id}`, etc. with actual values
- Test with multiple tenants to verify isolation
- Test with various field combinations
- Verify database state after each operation
- Check application logs for any errors
- The `duration` field in requests maps to `testingDuration` in responses

## Approval

After completing all tests, please confirm:

- All tests passed as expected
- No unexpected behavior observed
- Ready to proceed to next task

**User Approval:** **\*\***\_\_\_**\*\***
