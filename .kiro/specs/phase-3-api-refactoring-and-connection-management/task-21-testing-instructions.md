# Task 21 Testing Instructions: POST /api/referring-providers

## Overview

This document provides manual testing instructions for the refactored POST /api/referring-providers endpoint.

## Changes Made

### Service Layer

- ✅ Created `ReferringProviderService.createReferringProvider()` method
- ✅ Added comprehensive JSDoc comments
- ✅ Follows service-template.ts structure
- ✅ Uses `getDiagnosticTenantContext()` for connection management
- ✅ Applies default values (type='doctor', commissionType='percentage', commissionValue=0)

### API Route

- ✅ Refactored to follow api-template.ts structure exactly
- ✅ Added Zod validation schema for request body
- ✅ Added rate limiting (30 requests/minute)
- ✅ Fixed error response format (consistent use of `NextResponse.json()`)
- ✅ Added proper JSDoc comments
- ✅ Organized all imports at the top
- ✅ Implemented 5-step handler pattern

## Testing Prerequisites

1. **Authentication**: You need a valid authentication token for a tenant user
2. **Base URL**: Use your local development server (e.g., `http://localhost:3000`)
3. **Tool**: Use curl, Postman, or any REST client

## Test Scenarios

### Test 1: Create Doctor Provider with All Fields

**Purpose**: Verify that a doctor provider can be created with all optional fields populated.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/referring-providers" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -d '{
    "type": "doctor",
    "name": "Dr. John Smith",
    "phone": "9876543210",
    "email": "john.smith@example.com",
    "hospitalName": "City Hospital",
    "address": "123 Main Street",
    "city": "Mumbai",
    "state": "Maharashtra",
    "commissionType": "percentage",
    "commissionValue": 10,
    "bankName": "HDFC Bank",
    "accountNumber": "1234567890",
    "ifscCode": "HDFC0001234",
    "panNumber": "ABCDE1234F"
  }'
```

**Expected Response**: 200 OK

```json
{
  "id": "clx...",
  "tenantId": "tenant_id",
  "type": "doctor",
  "name": "Dr. John Smith",
  "phone": "9876543210",
  "email": "john.smith@example.com",
  "hospitalName": "City Hospital",
  "hospitalId": null,
  "address": "123 Main Street",
  "city": "Mumbai",
  "state": "Maharashtra",
  "commissionType": "percentage",
  "commissionValue": 10,
  "bankName": "HDFC Bank",
  "accountNumber": "1234567890",
  "ifscCode": "HDFC0001234",
  "panNumber": "ABCDE1234F",
  "isActive": true,
  "createdAt": "2024-01-26T...",
  "updatedAt": "2024-01-26T..."
}
```

**Verification**:

- ✅ Response status is 200
- ✅ All provided fields are present in response
- ✅ `isActive` is set to `true`
- ✅ `id`, `tenantId`, `createdAt`, `updatedAt` are auto-generated
- ✅ Provider appears in GET /api/referring-providers list

---

### Test 2: Create Provider with Minimal Fields (Defaults Applied)

**Purpose**: Verify that default values are applied when optional fields are omitted.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/referring-providers" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -d '{
    "name": "Dr. Jane Doe",
    "phone": "9876543211"
  }'
```

**Expected Response**: 200 OK

```json
{
  "id": "clx...",
  "tenantId": "tenant_id",
  "type": "doctor",
  "name": "Dr. Jane Doe",
  "phone": "9876543211",
  "email": null,
  "hospitalName": null,
  "hospitalId": null,
  "address": null,
  "city": null,
  "state": null,
  "commissionType": "percentage",
  "commissionValue": 0,
  "bankName": null,
  "accountNumber": null,
  "ifscCode": null,
  "panNumber": null,
  "isActive": true,
  "createdAt": "2024-01-26T...",
  "updatedAt": "2024-01-26T..."
}
```

**Verification**:

- ✅ Response status is 200
- ✅ `type` defaults to "doctor"
- ✅ `commissionType` defaults to "percentage"
- ✅ `commissionValue` defaults to 0
- ✅ Optional fields are null
- ✅ `isActive` is set to `true`

---

### Test 3: Create Hospital Provider

**Purpose**: Verify that a hospital provider can be created with appropriate fields.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/referring-providers" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -d '{
    "type": "hospital",
    "name": "Apollo Hospital",
    "phone": "9876543212",
    "email": "contact@apollo.com",
    "hospitalName": "Apollo Hospital",
    "address": "456 Hospital Road",
    "city": "Delhi",
    "state": "Delhi",
    "commissionType": "fixed",
    "commissionValue": 500
  }'
```

**Expected Response**: 200 OK

```json
{
  "id": "clx...",
  "tenantId": "tenant_id",
  "type": "hospital",
  "name": "Apollo Hospital",
  "phone": "9876543212",
  "email": "contact@apollo.com",
  "hospitalName": "Apollo Hospital",
  "hospitalId": null,
  "address": "456 Hospital Road",
  "city": "Delhi",
  "state": "Delhi",
  "commissionType": "fixed",
  "commissionValue": 500,
  "bankName": null,
  "accountNumber": null,
  "ifscCode": null,
  "panNumber": null,
  "isActive": true,
  "createdAt": "2024-01-26T...",
  "updatedAt": "2024-01-26T..."
}
```

**Verification**:

- ✅ Response status is 200
- ✅ `type` is "hospital"
- ✅ `commissionType` is "fixed"
- ✅ `commissionValue` is 500
- ✅ Hospital-specific fields are populated

---

### Test 4: Create Clinic Provider

**Purpose**: Verify that a clinic provider can be created.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/referring-providers" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -d '{
    "type": "clinic",
    "name": "City Clinic",
    "phone": "9876543213",
    "email": "info@cityclinic.com",
    "address": "789 Clinic Street",
    "city": "Bangalore",
    "state": "Karnataka",
    "commissionType": "percentage",
    "commissionValue": 15
  }'
```

**Expected Response**: 200 OK with clinic provider details

**Verification**:

- ✅ Response status is 200
- ✅ `type` is "clinic"
- ✅ All provided fields are present

---

### Test 5: Validation Error - Missing Required Field (Name)

**Purpose**: Verify that validation catches missing required fields.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/referring-providers" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -d '{
    "phone": "9876543214"
  }'
```

**Expected Response**: 400 Bad Request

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
      "message": "Name is required",
      "path": ["name"]
    }
  ]
}
```

**Verification**:

- ✅ Response status is 400
- ✅ Error message indicates validation failure
- ✅ Details specify which field is missing

---

### Test 6: Validation Error - Missing Required Field (Phone)

**Purpose**: Verify that validation catches missing phone number.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/referring-providers" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -d '{
    "name": "Dr. Test Provider"
  }'
```

**Expected Response**: 400 Bad Request

```json
{
  "error": "Validation error",
  "details": [
    {
      "code": "too_small",
      "minimum": 10,
      "type": "string",
      "inclusive": true,
      "exact": false,
      "message": "Phone number is required",
      "path": ["phone"]
    }
  ]
}
```

**Verification**:

- ✅ Response status is 400
- ✅ Error indicates phone is required

---

### Test 7: Validation Error - Invalid Type

**Purpose**: Verify that validation catches invalid provider type.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/referring-providers" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -d '{
    "type": "invalid_type",
    "name": "Dr. Test Provider",
    "phone": "9876543215"
  }'
```

**Expected Response**: 400 Bad Request

```json
{
  "error": "Validation error",
  "details": [
    {
      "received": "invalid_type",
      "code": "invalid_enum_value",
      "options": ["doctor", "hospital", "clinic"],
      "path": ["type"],
      "message": "Invalid enum value. Expected 'doctor' | 'hospital' | 'clinic', received 'invalid_type'"
    }
  ]
}
```

**Verification**:

- ✅ Response status is 400
- ✅ Error indicates invalid enum value
- ✅ Valid options are listed

---

### Test 8: Validation Error - Invalid Email Format

**Purpose**: Verify that validation catches invalid email format.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/referring-providers" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -d '{
    "name": "Dr. Test Provider",
    "phone": "9876543216",
    "email": "invalid-email"
  }'
```

**Expected Response**: 400 Bad Request

```json
{
  "error": "Validation error",
  "details": [
    {
      "validation": "email",
      "code": "invalid_string",
      "message": "Invalid email",
      "path": ["email"]
    }
  ]
}
```

**Verification**:

- ✅ Response status is 400
- ✅ Error indicates invalid email format

---

### Test 9: Validation Error - Negative Commission Value

**Purpose**: Verify that validation catches negative commission values.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/referring-providers" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -d '{
    "name": "Dr. Test Provider",
    "phone": "9876543217",
    "commissionValue": -10
  }'
```

**Expected Response**: 400 Bad Request

```json
{
  "error": "Validation error",
  "details": [
    {
      "code": "too_small",
      "minimum": 0,
      "type": "number",
      "inclusive": true,
      "exact": false,
      "message": "Number must be greater than or equal to 0",
      "path": ["commissionValue"]
    }
  ]
}
```

**Verification**:

- ✅ Response status is 400
- ✅ Error indicates commission value must be >= 0

---

### Test 10: Unauthorized Access (No Token)

**Purpose**: Verify that authentication is enforced.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/referring-providers" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Dr. Test Provider",
    "phone": "9876543218"
  }'
```

**Expected Response**: 401 Unauthorized

```json
{
  "error": "Unauthorized"
}
```

**Verification**:

- ✅ Response status is 401
- ✅ Error message is "Unauthorized"
- ✅ No provider is created

---

### Test 11: Rate Limiting

**Purpose**: Verify that rate limiting is enforced (30 requests/minute).

**Request**: Send 31 requests rapidly

```bash
for i in {1..31}; do
  curl -X POST "http://localhost:3000/api/referring-providers" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
    -d "{\"name\": \"Provider $i\", \"phone\": \"987654321$i\"}"
done
```

**Expected Response**: First 30 requests succeed (200 OK), 31st request fails with 429 Too Many Requests

**Verification**:

- ✅ First 30 requests return 200 OK
- ✅ 31st request returns 429 Too Many Requests
- ✅ Rate limit resets after 1 minute

---

### Test 12: Empty Email String (Edge Case)

**Purpose**: Verify that empty email string is handled correctly.

**Request**:

```bash
curl -X POST "http://localhost:3000/api/referring-providers" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -d '{
    "name": "Dr. Test Provider",
    "phone": "9876543219",
    "email": ""
  }'
```

**Expected Response**: 200 OK (empty string is allowed by validation schema)

**Verification**:

- ✅ Response status is 200
- ✅ Provider is created with email as empty string or null

---

## Integration Testing

### Verify Provider Appears in List

After creating a provider, verify it appears in the GET endpoint:

```bash
curl -X GET "http://localhost:3000/api/referring-providers" \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN"
```

**Expected**: The newly created provider should appear in the list.

### Verify Provider Can Be Used in Orders

Create a lab order or imaging order with the newly created provider as the referring provider.

**Expected**: The provider should be selectable and the order should be created successfully.

---

## Regression Testing

### Verify Existing Functionality Still Works

1. **GET /api/referring-providers**: Verify list retrieval still works
2. **GET /api/referring-providers?q=search**: Verify search still works
3. **PUT /api/referring-providers/[id]**: Verify update still works (if implemented)

---

## Performance Testing

### Response Time

**Expected**: API should respond within 200ms under normal load.

**Test**:

```bash
time curl -X POST "http://localhost:3000/api/referring-providers" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -d '{
    "name": "Dr. Performance Test",
    "phone": "9876543220"
  }'
```

**Verification**:

- ✅ Response time < 200ms

---

## Error Handling Testing

### Database Connection Error

**Scenario**: Simulate database unavailability (stop database temporarily)

**Expected Response**: 500 Internal Server Error with appropriate error message

**Verification**:

- ✅ Response status is 500
- ✅ Error message indicates server error
- ✅ No partial data is created

---

## Cleanup

After testing, you may want to delete test providers:

```sql
DELETE FROM referring_providers WHERE phone LIKE '987654321%';
```

---

## Summary Checklist

After completing all tests, verify:

- [ ] All required fields are validated
- [ ] Optional fields work correctly
- [ ] Default values are applied
- [ ] All provider types (doctor, hospital, clinic) can be created
- [ ] Validation errors return 400 with details
- [ ] Authentication is enforced (401 for unauthorized)
- [ ] Rate limiting is enforced (429 after 30 requests/minute)
- [ ] Response format matches expected schema
- [ ] Created providers appear in GET list
- [ ] Response time is acceptable (< 200ms)
- [ ] Error handling works correctly
- [ ] No raw database queries in API route
- [ ] Service layer method is used
- [ ] Template compliance verified

---

## Notes

- Replace `YOUR_AUTH_TOKEN` with a valid authentication token
- Replace `http://localhost:3000` with your actual server URL
- Test in a development environment first
- Verify tenant isolation (providers should only be visible to the creating tenant)
- Check logs for any errors or warnings during testing

---

## Approval

Once all tests pass, please approve to proceed to the next task.

**Testing Status**: ⏳ Awaiting user testing and approval
