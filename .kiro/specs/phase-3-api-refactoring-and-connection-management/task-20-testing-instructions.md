# Task 20: Manual Testing Instructions for GET /api/referring-providers

## Overview

This document provides comprehensive manual testing instructions for the refactored GET /api/referring-providers endpoint.

## Prerequisites

1. Ensure the diagnostic center application is running
2. Have valid authentication credentials (user with tenantId)
3. Have at least a few referring providers in the database for testing
4. Use a REST client (curl, Postman, Insomnia, or browser dev tools)

## Test Scenarios

### Test 1: List All Providers (No Query Parameter)

**Purpose**: Verify that the endpoint returns all providers with full details when no search query is provided.

**Request**:

```bash
curl -X GET "http://localhost:3000/api/referring-providers" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response**:

- Status: 200 OK
- Body: Array of provider objects with full details

```json
[
  {
    "id": "clx...",
    "tenantId": "tenant_123",
    "type": "doctor",
    "name": "Dr. John Smith",
    "phone": "+1234567890",
    "email": "john.smith@example.com",
    "hospitalName": "City Hospital",
    "hospitalId": null,
    "address": "123 Main St",
    "city": "New York",
    "state": "NY",
    "commissionType": "percentage",
    "commissionValue": 10,
    "bankName": "Bank of America",
    "accountNumber": "1234567890",
    "ifscCode": "BOFA0001234",
    "panNumber": "ABCDE1234F",
    "isActive": true,
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T10:30:00.000Z",
    "_count": {
      "orders": 5,
      "imagingOrders": 3
    },
    "totalReferrals": 8
  }
]
```

**Validation**:

- ✅ Response is an array
- ✅ Each provider has all fields (id, tenantId, type, name, phone, etc.)
- ✅ Each provider has `_count` object with orders and imagingOrders
- ✅ Each provider has `totalReferrals` calculated field
- ✅ Providers are sorted by name (ascending)

---

### Test 2: Search with Query < 3 Characters

**Purpose**: Verify that queries with less than 3 characters return the full list (not search mode).

**Request**:

```bash
curl -X GET "http://localhost:3000/api/referring-providers?q=Jo" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response**:

- Status: 200 OK
- Body: Array of ALL providers with full details (same as Test 1)
- Should NOT filter by the query

**Validation**:

- ✅ Response includes all providers, not just those matching "Jo"
- ✅ Full details returned (not limited fields)

---

### Test 3: Search with Query >= 3 Characters

**Purpose**: Verify that queries with 3 or more characters activate search mode and return limited fields.

**Request**:

```bash
curl -X GET "http://localhost:3000/api/referring-providers?q=John" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response**:

- Status: 200 OK
- Body: Array of providers matching "John" with LIMITED fields

```json
[
  {
    "id": "clx...",
    "name": "Dr. John Smith",
    "type": "doctor",
    "phone": "+1234567890",
    "hospitalName": "City Hospital"
  }
]
```

**Validation**:

- ✅ Response only includes providers with "John" in their name (case-insensitive)
- ✅ Only 5 fields returned: id, name, type, phone, hospitalName
- ✅ No \_count or totalReferrals fields
- ✅ Maximum 10 results returned
- ✅ Only active providers returned (isActive: true)
- ✅ Results sorted by name (ascending)

---

### Test 4: Search with No Matches

**Purpose**: Verify that search with no matches returns an empty array.

**Request**:

```bash
curl -X GET "http://localhost:3000/api/referring-providers?q=XYZ123NonExistent" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response**:

- Status: 200 OK
- Body: Empty array

```json
[]
```

**Validation**:

- ✅ Response is an empty array (not null or error)
- ✅ Status is 200, not 404

---

### Test 5: Search Case Insensitivity

**Purpose**: Verify that search is case-insensitive.

**Request 1** (lowercase):

```bash
curl -X GET "http://localhost:3000/api/referring-providers?q=smith" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Request 2** (uppercase):

```bash
curl -X GET "http://localhost:3000/api/referring-providers?q=SMITH" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Request 3** (mixed case):

```bash
curl -X GET "http://localhost:3000/api/referring-providers?q=SmItH" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response**:

- All three requests should return the same results
- Should match providers with "Smith" in any case

**Validation**:

- ✅ All three requests return identical results
- ✅ Case doesn't affect search results

---

### Test 6: Unauthorized Access (No Auth Token)

**Purpose**: Verify that unauthorized requests are rejected.

**Request**:

```bash
curl -X GET "http://localhost:3000/api/referring-providers"
```

**Expected Response**:

- Status: 401 Unauthorized
- Body:

```json
{
  "error": "Unauthorized"
}
```

**Validation**:

- ✅ Status is 401
- ✅ Error message is "Unauthorized"

---

### Test 7: Search with Special Characters

**Purpose**: Verify that search handles special characters correctly.

**Request**:

```bash
curl -X GET "http://localhost:3000/api/referring-providers?q=Dr.%20Smith" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response**:

- Status: 200 OK
- Body: Array of providers matching "Dr. Smith"

**Validation**:

- ✅ Special characters (dot, space) are handled correctly
- ✅ URL encoding is properly decoded

---

### Test 8: Search with Partial Match

**Purpose**: Verify that search performs partial matching (contains, not exact match).

**Request**:

```bash
curl -X GET "http://localhost:3000/api/referring-providers?q=mit" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response**:

- Status: 200 OK
- Body: Array of providers with "mit" anywhere in their name (e.g., "Smith", "Mitra", "Dmitri")

**Validation**:

- ✅ Partial matches are returned
- ✅ Not limited to exact matches or prefix matches

---

### Test 9: Empty Query Parameter

**Purpose**: Verify that an empty query parameter behaves like no query parameter.

**Request**:

```bash
curl -X GET "http://localhost:3000/api/referring-providers?q=" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response**:

- Status: 200 OK
- Body: Array of ALL providers with full details (same as Test 1)

**Validation**:

- ✅ Empty query returns full list
- ✅ Full details returned (not limited fields)

---

### Test 10: Tenant Isolation

**Purpose**: Verify that providers from other tenants are not returned.

**Setup**:

1. Create providers for Tenant A
2. Create providers for Tenant B
3. Authenticate as Tenant A user

**Request**:

```bash
curl -X GET "http://localhost:3000/api/referring-providers" \
  -H "Authorization: Bearer {tenant_a_auth_token}" \
  -H "Cookie: {tenant_a_session_cookie}"
```

**Expected Response**:

- Status: 200 OK
- Body: Array of providers ONLY from Tenant A

**Validation**:

- ✅ Only Tenant A's providers are returned
- ✅ No providers from Tenant B appear in results
- ✅ All returned providers have tenantId matching Tenant A

---

## Edge Cases

### Edge Case 1: Provider with Null Optional Fields

**Purpose**: Verify that providers with null optional fields are handled correctly.

**Setup**: Create a provider with minimal required fields (many optional fields null)

**Request**:

```bash
curl -X GET "http://localhost:3000/api/referring-providers" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response**:

- Provider with null fields should be included
- Null fields should be returned as null (not omitted)

**Validation**:

- ✅ Provider with null fields is included
- ✅ Null fields are present in response (not undefined or omitted)

---

### Edge Case 2: Inactive Providers in List Mode

**Purpose**: Verify that inactive providers are included in list mode.

**Setup**: Create some providers with isActive: false

**Request** (list mode):

```bash
curl -X GET "http://localhost:3000/api/referring-providers" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response**:

- Both active and inactive providers should be returned

**Validation**:

- ✅ Inactive providers (isActive: false) are included in list mode

---

### Edge Case 3: Inactive Providers in Search Mode

**Purpose**: Verify that inactive providers are excluded in search mode.

**Setup**: Create an inactive provider with a searchable name

**Request** (search mode):

```bash
curl -X GET "http://localhost:3000/api/referring-providers?q=InactiveProvider" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response**:

- Inactive provider should NOT be returned

**Validation**:

- ✅ Only active providers (isActive: true) are returned in search mode

---

### Edge Case 4: Provider with Zero Referrals

**Purpose**: Verify that providers with no orders are handled correctly.

**Setup**: Create a provider with no associated orders or imaging orders

**Request**:

```bash
curl -X GET "http://localhost:3000/api/referring-providers" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response**:

- Provider should be included with totalReferrals: 0

**Validation**:

- ✅ Provider with no orders is included
- ✅ \_count.orders is 0
- ✅ \_count.imagingOrders is 0
- ✅ totalReferrals is 0

---

## Performance Testing

### Performance Test 1: Large Result Set

**Purpose**: Verify performance with many providers.

**Setup**: Create 100+ providers in the database

**Request**:

```bash
curl -X GET "http://localhost:3000/api/referring-providers" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response**:

- Status: 200 OK
- Response time: < 500ms

**Validation**:

- ✅ All providers returned
- ✅ Response time is acceptable
- ✅ No timeout errors

---

### Performance Test 2: Search Result Limit

**Purpose**: Verify that search mode limits results to 10.

**Setup**: Create 20+ providers with similar names (e.g., "Dr. Smith 1", "Dr. Smith 2", etc.)

**Request**:

```bash
curl -X GET "http://localhost:3000/api/referring-providers?q=Smith" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response**:

- Status: 200 OK
- Body: Array with maximum 10 providers

**Validation**:

- ✅ Maximum 10 results returned (even if more match)
- ✅ Results are the first 10 alphabetically

---

## Error Scenarios

### Error Test 1: Database Connection Error

**Purpose**: Verify graceful error handling when database is unavailable.

**Setup**: Temporarily stop the database or use invalid connection

**Request**:

```bash
curl -X GET "http://localhost:3000/api/referring-providers" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response**:

- Status: 500 Internal Server Error
- Body:

```json
{
  "error": "Internal Server Error",
  "details": "Database connection error message"
}
```

**Validation**:

- ✅ Status is 500
- ✅ Error message is descriptive
- ✅ No stack trace exposed to client

---

## Regression Testing

### Regression Test 1: Existing Pages Still Work

**Purpose**: Verify that existing pages using this API still function correctly.

**Pages to Test**:

1. Referring providers list page
2. Provider search/autocomplete in order creation forms
3. Settings pages where providers are managed

**Steps**:

1. Navigate to each page
2. Verify data loads correctly
3. Verify search/autocomplete works
4. Verify no console errors

**Validation**:

- ✅ All pages load without errors
- ✅ Data displays correctly
- ✅ Search/autocomplete functions as before
- ✅ No breaking changes in UI

---

## Summary Checklist

After completing all tests, verify:

- [ ] All test scenarios pass
- [ ] All edge cases handled correctly
- [ ] Performance is acceptable
- [ ] Error handling is graceful
- [ ] Tenant isolation is maintained
- [ ] Existing pages still work
- [ ] No console errors
- [ ] No breaking changes in behavior
- [ ] Response schemas match expectations
- [ ] Authentication/authorization works correctly

---

## Notes

- Replace `{your_auth_token}` and `{your_session_cookie}` with actual values
- Adjust `localhost:3000` to your actual server URL
- Some tests may require database setup (creating test data)
- Document any deviations from expected behavior
- Report any issues found during testing
