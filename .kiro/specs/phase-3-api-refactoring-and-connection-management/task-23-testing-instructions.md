# Task 23: GET /api/vendors - Testing Instructions

## Overview

This document provides manual testing instructions for verifying the GET /api/vendors endpoint after template compliance enhancements.

## Changes Made

### VendorService Enhancements

- ✅ Added section comments (READ OPERATIONS, CREATE OPERATIONS, UPDATE OPERATIONS, DELETE OPERATIONS, BUSINESS LOGIC METHODS, HELPER METHODS)
- ✅ Enhanced JSDoc comments with Business Logic sections
- ✅ Maintained all existing functionality
- ✅ Proper connection management using `getDiagnosticTenantContext()`
- ✅ All imports at the top with no code between them

### API Route Enhancements

- ✅ Enhanced JSDoc comments to match api-template.ts format
- ✅ Added 5-step structure comments (Authentication, Extract/Validate Input, Call Service Layer, Return Response, Error Handling)
- ✅ Improved error handling to avoid double `getCurrentUser()` calls
- ✅ Maintained all existing functionality
- ✅ Proper rate limiting applied

## Testing Instructions

### Prerequisites

1. Ensure you have valid authentication credentials
2. Have access to the diagnostic center application
3. Know your tenant ID

### Test 1: Fetch All Vendors (No Filter)

**Request:**

```bash
curl -X GET "http://localhost:3000/api/vendors" \
  -H "Authorization: Bearer {your_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of all vendors (both active and inactive)

```json
[
  {
    "id": "vendor-id-1",
    "tenantId": "tenant-id",
    "name": "Vendor Name",
    "code": "VEN001",
    "contactPerson": "Contact Name",
    "email": "vendor@example.com",
    "phone": "1234567890",
    "address": "Address",
    "city": "City",
    "state": "State",
    "pincode": "123456",
    "gstNumber": "22AAAAA0000A1Z5",
    "panNumber": "AAAAA0000A",
    "creditDays": 30,
    "paymentTerms": "Net 30",
    "isActive": true,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
]
```

### Test 2: Fetch Active Vendors Only

**Request:**

```bash
curl -X GET "http://localhost:3000/api/vendors?activeOnly=true" \
  -H "Authorization: Bearer {your_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of vendors where `isActive: true`
- All returned vendors should have `"isActive": true`

### Test 3: Fetch Inactive Vendors Only

**Request:**

```bash
curl -X GET "http://localhost:3000/api/vendors?activeOnly=false" \
  -H "Authorization: Bearer {your_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of vendors where `isActive: false`
- All returned vendors should have `"isActive": false`

### Test 4: Unauthorized Access (No Authentication)

**Request:**

```bash
curl -X GET "http://localhost:3000/api/vendors"
```

**Expected Response:**

- Status: 401 Unauthorized
- Body:

```json
{
  "error": "Unauthorized"
}
```

### Test 5: Verify Tenant Isolation

**Request:**

```bash
# Login as User A (Tenant A)
curl -X GET "http://localhost:3000/api/vendors" \
  -H "Authorization: Bearer {tenant_a_token}" \
  -H "Cookie: {tenant_a_session}"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of vendors belonging to Tenant A only

**Then:**

```bash
# Login as User B (Tenant B)
curl -X GET "http://localhost:3000/api/vendors" \
  -H "Authorization: Bearer {tenant_b_token}" \
  -H "Cookie: {tenant_b_session}"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of vendors belonging to Tenant B only
- Should NOT include any vendors from Tenant A

### Test 6: Verify Alphabetical Ordering

**Request:**

```bash
curl -X GET "http://localhost:3000/api/vendors" \
  -H "Authorization: Bearer {your_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of vendors sorted alphabetically by `name` (ascending order)
- Verify: First vendor's name should come before second vendor's name alphabetically

### Test 7: Empty Result Set

**Request:**

```bash
# For a tenant with no vendors
curl -X GET "http://localhost:3000/api/vendors" \
  -H "Authorization: Bearer {your_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: Empty array `[]`

### Test 8: Verify Connection Management

**Objective:** Ensure proper connection management (single client per request)

**Steps:**

1. Monitor database connections before test
2. Make 10 concurrent requests to GET /api/vendors
3. Monitor database connections during and after requests

**Expected Behavior:**

- Connection count should increase during requests
- Connection count should return to baseline after requests complete
- No connection leaks (connections should be released)
- No "too many connections" errors

### Test 9: Rate Limiting

**Request:**

```bash
# Make 61 requests in quick succession (exceeds 60 req/min limit)
for i in {1..61}; do
  curl -X GET "http://localhost:3000/api/vendors" \
    -H "Authorization: Bearer {your_token}" \
    -H "Cookie: {your_session_cookie}"
done
```

**Expected Response:**

- First 60 requests: 200 OK
- 61st request: 429 Too Many Requests (rate limit exceeded)

## Verification Checklist

After testing, verify:

- [ ] All vendors are returned when no filter is applied
- [ ] Only active vendors are returned when `activeOnly=true`
- [ ] Only inactive vendors are returned when `activeOnly=false`
- [ ] Unauthorized requests return 401
- [ ] Tenant isolation is enforced (users only see their tenant's vendors)
- [ ] Results are sorted alphabetically by name
- [ ] Empty result sets return empty array (not error)
- [ ] No connection leaks occur during concurrent requests
- [ ] Rate limiting is enforced (60 req/min)
- [ ] Error messages are descriptive and helpful
- [ ] Response times are acceptable (< 200ms under normal load)

## Template Compliance Verification

- [ ] VendorService has section comments (READ, CREATE, UPDATE, DELETE, BUSINESS LOGIC, HELPER METHODS)
- [ ] VendorService methods have enhanced JSDoc with Business Logic sections
- [ ] API route has 5-step structure comments
- [ ] API route has detailed JSDoc header
- [ ] All imports are at the top of files
- [ ] No code between import statements
- [ ] Connection management uses `getDiagnosticTenantContext()`
- [ ] No raw database queries in API route
- [ ] Service layer is used for all database operations

## Notes

- The enhancements are cosmetic/structural improvements for template compliance
- No functional changes were made to the business logic
- All existing behavior is preserved
- Connection management patterns remain correct
- Tenant isolation is maintained

## Approval

Once you have completed the testing and verified all items in the checklist, please approve to proceed to the next task.
