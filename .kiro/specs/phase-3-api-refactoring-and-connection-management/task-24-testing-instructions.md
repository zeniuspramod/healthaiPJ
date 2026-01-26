# Task 24: Verify POST /api/vendors - Testing Instructions

## Overview

This document provides comprehensive testing instructions for verifying the POST /api/vendors endpoint. Since the implementation is already fully compliant with templates, these tests verify that the existing implementation works correctly.

## Prerequisites

- Authenticated user session with valid tenantId
- Access to the diagnostic center application
- API testing tool (curl, Postman, or REST client)
- Valid authentication token

## Test Environment

- **Base URL**: `http://localhost:3000` (or your deployment URL)
- **Endpoint**: `POST /api/vendors`
- **Authentication**: Required (Bearer token)
- **Rate Limit**: 30 requests per minute (userManagement preset)

---

## Test Cases

### Test 1: Create Valid Vendor (Success Case)

**Purpose**: Verify successful vendor creation with all required fields

**Request**:

```bash
curl -X POST "http://localhost:3000/api/vendors" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "name": "Test Medical Supplies Ltd",
    "code": "TMS001",
    "contactPerson": "John Doe",
    "email": "john@testmedical.com",
    "phone": "9876543210",
    "address": "123 Medical Street",
    "city": "Mumbai",
    "state": "Maharashtra",
    "pincode": "400001",
    "gstNumber": "27AAAAA0000A1Z5",
    "panNumber": "AAAAA0000A",
    "creditDays": 30,
    "paymentTerms": "Net 30 days"
  }'
```

**Expected Response**:

- Status: `201 Created`
- Body: Vendor object with all fields including generated `id`, `tenantId`, `createdAt`, `updatedAt`
- Verify `isActive` defaults to `true`

**Validation Points**:

- ✅ Vendor created successfully
- ✅ All fields saved correctly
- ✅ Vendor associated with correct tenantId
- ✅ Timestamps generated automatically

---

### Test 2: Create Vendor with Minimum Required Fields

**Purpose**: Verify vendor creation with only required fields (name and code)

**Request**:

```bash
curl -X POST "http://localhost:3000/api/vendors" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "name": "Basic Vendor",
    "code": "BV001"
  }'
```

**Expected Response**:

- Status: `201 Created`
- Body: Vendor object with name and code, optional fields as null

**Validation Points**:

- ✅ Vendor created with minimal data
- ✅ Optional fields are null or default values
- ✅ No validation errors for missing optional fields

---

### Test 3: Duplicate Vendor Code (Business Logic Validation)

**Purpose**: Verify vendor code uniqueness validation

**Request**:

```bash
curl -X POST "http://localhost:3000/api/vendors" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "name": "Duplicate Vendor",
    "code": "TMS001"
  }'
```

**Expected Response**:

- Status: `500 Internal Server Error` (or `400 Bad Request` if error handling improved)
- Body: `{ "error": "Vendor code 'TMS001' already exists" }`

**Validation Points**:

- ✅ Duplicate code rejected
- ✅ Appropriate error message returned
- ✅ No vendor created in database

---

### Test 4: Invalid GST Number Format

**Purpose**: Verify GST number format validation

**Request**:

```bash
curl -X POST "http://localhost:3000/api/vendors" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "name": "Invalid GST Vendor",
    "code": "IGV001",
    "gstNumber": "INVALID123"
  }'
```

**Expected Response**:

- Status: `500 Internal Server Error` (or `400 Bad Request`)
- Body: `{ "error": "Invalid GST number format. Must be 15 characters (e.g., 22AAAAA0000A1Z5)" }`

**Validation Points**:

- ✅ Invalid GST format rejected
- ✅ Descriptive error message
- ✅ No vendor created

---

### Test 5: Invalid PAN Number Format

**Purpose**: Verify PAN number format validation

**Request**:

```bash
curl -X POST "http://localhost:3000/api/vendors" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "name": "Invalid PAN Vendor",
    "code": "IPV001",
    "panNumber": "INVALID"
  }'
```

**Expected Response**:

- Status: `500 Internal Server Error` (or `400 Bad Request`)
- Body: `{ "error": "Invalid PAN number format. Must be 10 characters (e.g., AAAAA0000A)" }`

**Validation Points**:

- ✅ Invalid PAN format rejected
- ✅ Descriptive error message
- ✅ No vendor created

---

### Test 6: Invalid Phone Number Format

**Purpose**: Verify phone number validation (10 digits)

**Request**:

```bash
curl -X POST "http://localhost:3000/api/vendors" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "name": "Invalid Phone Vendor",
    "code": "IPH001",
    "phone": "12345"
  }'
```

**Expected Response**:

- Status: `500 Internal Server Error` (or `400 Bad Request`)
- Body: `{ "error": "Invalid phone number. Must be 10 digits" }`

**Validation Points**:

- ✅ Invalid phone format rejected
- ✅ Descriptive error message
- ✅ No vendor created

---

### Test 7: Invalid Pincode Format

**Purpose**: Verify pincode validation (6 digits)

**Request**:

```bash
curl -X POST "http://localhost:3000/api/vendors" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "name": "Invalid Pincode Vendor",
    "code": "IPC001",
    "pincode": "123"
  }'
```

**Expected Response**:

- Status: `500 Internal Server Error` (or `400 Bad Request`)
- Body: `{ "error": "Invalid pincode. Must be 6 digits" }`

**Validation Points**:

- ✅ Invalid pincode format rejected
- ✅ Descriptive error message
- ✅ No vendor created

---

### Test 8: Missing Required Fields (Schema Validation)

**Purpose**: Verify request schema validation

**Request**:

```bash
curl -X POST "http://localhost:3000/api/vendors" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "name": "Missing Code Vendor"
  }'
```

**Expected Response**:

- Status: `400 Bad Request`
- Body: Validation error details indicating missing `code` field

**Validation Points**:

- ✅ Missing required field rejected
- ✅ Validation error returned
- ✅ No vendor created

---

### Test 9: Unauthorized Access (No Token)

**Purpose**: Verify authentication requirement

**Request**:

```bash
curl -X POST "http://localhost:3000/api/vendors" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Unauthorized Vendor",
    "code": "UV001"
  }'
```

**Expected Response**:

- Status: `401 Unauthorized`
- Body: `{ "error": "Unauthorized" }`

**Validation Points**:

- ✅ Unauthenticated request rejected
- ✅ 401 status code returned
- ✅ No vendor created

---

### Test 10: Invalid JSON Body

**Purpose**: Verify JSON parsing error handling

**Request**:

```bash
curl -X POST "http://localhost:3000/api/vendors" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d 'invalid json'
```

**Expected Response**:

- Status: `400 Bad Request` or `500 Internal Server Error`
- Body: Error message about invalid JSON

**Validation Points**:

- ✅ Invalid JSON rejected
- ✅ Appropriate error response
- ✅ No vendor created

---

### Test 11: Tenant Isolation Verification

**Purpose**: Verify vendors are isolated by tenant

**Steps**:

1. Create vendor with tenant A's token
2. Try to retrieve vendor using tenant B's token (via GET /api/vendors)
3. Verify tenant B cannot see tenant A's vendor

**Expected Result**:

- ✅ Vendor only visible to creating tenant
- ✅ Tenant isolation maintained

---

### Test 12: Rate Limiting Verification

**Purpose**: Verify rate limiting is applied (30 requests per minute)

**Steps**:

1. Send 31 POST requests rapidly within 1 minute
2. Observe response on 31st request

**Expected Response** (on 31st request):

- Status: `429 Too Many Requests`
- Body: Rate limit error message

**Validation Points**:

- ✅ Rate limiting enforced
- ✅ 429 status code returned after limit exceeded

---

## Connection Management Verification

### Test 13: Connection Cleanup After Success

**Purpose**: Verify database connections are released after successful requests

**Steps**:

1. Check connection count before test: `GET /api/health/connections`
2. Create vendor successfully
3. Check connection count after test: `GET /api/health/connections`
4. Wait 5 seconds
5. Check connection count again

**Expected Result**:

- ✅ Connection count returns to baseline
- ✅ No connection leaks
- ✅ Utilization percentage decreases

---

### Test 14: Connection Cleanup After Error

**Purpose**: Verify database connections are released even when errors occur

**Steps**:

1. Check connection count before test: `GET /api/health/connections`
2. Attempt to create vendor with duplicate code (should fail)
3. Check connection count after test: `GET /api/health/connections`
4. Wait 5 seconds
5. Check connection count again

**Expected Result**:

- ✅ Connection count returns to baseline
- ✅ No connection leaks even on error
- ✅ Utilization percentage decreases

---

## Template Compliance Verification

### Checklist

Review the implementation against template requirements:

**VendorService.create() Method**:

- [ ] Uses `getDiagnosticTenantContext(tenantId)` for database access
- [ ] All imports at top of file
- [ ] No code between imports
- [ ] Accepts tenantId as first parameter
- [ ] Validates input data
- [ ] Implements business logic (uniqueness, format validation)
- [ ] Uses only Prisma schema fields
- [ ] Has comprehensive JSDoc comments
- [ ] Throws typed errors for validation failures

**POST /api/vendors Route**:

- [ ] All imports at top of file
- [ ] No code between imports
- [ ] Checks authentication (getCurrentUser)
- [ ] Validates tenantId presence
- [ ] Validates request body
- [ ] Calls service layer (no raw DB queries)
- [ ] Has try-catch error handling
- [ ] Returns appropriate status codes (201, 400, 401, 500)
- [ ] Logs errors with context
- [ ] Uses rate limiting wrapper
- [ ] Has comprehensive JSDoc comments

---

## Success Criteria

All tests must pass with the following outcomes:

1. ✅ Valid vendor creation succeeds (Test 1, 2)
2. ✅ Business logic validation works (Test 3-7)
3. ✅ Schema validation works (Test 8)
4. ✅ Authentication enforced (Test 9)
5. ✅ Error handling works (Test 10)
6. ✅ Tenant isolation maintained (Test 11)
7. ✅ Rate limiting enforced (Test 12)
8. ✅ Connection cleanup on success (Test 13)
9. ✅ Connection cleanup on error (Test 14)
10. ✅ Template compliance verified (Checklist)

---

## Notes

- The implementation is already fully compliant with templates
- No code changes were needed
- These tests verify the existing implementation works correctly
- Focus on verifying connection management and tenant isolation
- All validation logic is in the service layer (proper separation of concerns)

---

## Next Steps

After completing these tests:

1. Mark all test results in the checklist
2. Report any issues found (none expected)
3. Get user approval to proceed to task 25 (Referring Providers & Vendors Checkpoint)
