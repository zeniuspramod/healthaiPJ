# Manual Testing Instructions: GET /api/patients

## Overview

This document provides manual testing instructions for the refactored GET /api/patients API endpoint.

## Prerequisites

- Diagnostic center application running locally or in test environment
- Valid authentication token/session
- Test patient data in the database

## API Endpoint

**GET** `/api/patients`

## Test Cases

### Test 1: List All Patients (Default Pagination)

**Purpose:** Verify basic patient listing with default pagination

**Request:**

```bash
curl -X GET "http://localhost:3000/api/patients" \
  -H "Cookie: {your-session-cookie}" \
  -H "Accept: application/json"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of up to 10 patient objects (default pagination)
- Each patient object should contain:
  - id, tenantId, mrn
  - firstName, lastName, phone, email
  - dateOfBirth, age, gender
  - address fields (addressLine1, addressLine2, city, state, pincode)
  - aadharNumber, abhaId, abhaAddress
  - bloodGroup, allergies
  - guardian fields (guardianName, guardianPhone, guardianRelation)
  - whatsappConsent, whatsappConsentDate
  - isActive (should be true for all)
  - createdAt, updatedAt

**Validation:**

- ✅ Returns maximum 10 patients (changed from 50)
- ✅ All patients have isActive: true
- ✅ Patients ordered by createdAt descending (newest first)
- ✅ All expected fields present in response

---

### Test 2: Search by First Name

**Purpose:** Verify case-insensitive search on firstName

**Request:**

```bash
curl -X GET "http://localhost:3000/api/patients?search=john" \
  -H "Cookie: {your-session-cookie}" \
  -H "Accept: application/json"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of patients where firstName contains "john" (case-insensitive)
- Should match "John", "JOHN", "johnny", "Johnathan", etc.

**Validation:**

- ✅ Returns only patients matching search term in firstName
- ✅ Search is case-insensitive
- ✅ Maximum 10 results returned

---

### Test 3: Search by Last Name

**Purpose:** Verify case-insensitive search on lastName

**Request:**

```bash
curl -X GET "http://localhost:3000/api/patients?search=smith" \
  -H "Cookie: {your-session-cookie}" \
  -H "Accept: application/json"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of patients where lastName contains "smith" (case-insensitive)
- Should match "Smith", "SMITH", "Smithson", etc.

**Validation:**

- ✅ Returns only patients matching search term in lastName
- ✅ Search is case-insensitive
- ✅ Maximum 10 results returned

---

### Test 4: Search by Phone Number

**Purpose:** Verify case-sensitive search on phone

**Request:**

```bash
curl -X GET "http://localhost:3000/api/patients?search=9876543210" \
  -H "Cookie: {your-session-cookie}" \
  -H "Accept: application/json"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of patients where phone contains "9876543210"
- Should match exact digits

**Validation:**

- ✅ Returns only patients matching phone number
- ✅ Partial phone number matches work (e.g., "987" matches "9876543210")
- ✅ Maximum 10 results returned

---

### Test 5: Search with No Results

**Purpose:** Verify behavior when search returns no matches

**Request:**

```bash
curl -X GET "http://localhost:3000/api/patients?search=nonexistentpatient12345" \
  -H "Cookie: {your-session-cookie}" \
  -H "Accept: application/json"
```

**Expected Response:**

- Status: 200 OK
- Body: Empty array `[]`

**Validation:**

- ✅ Returns empty array (not error)
- ✅ Status is 200 OK

---

### Test 6: Pagination with Skip Parameter

**Purpose:** Verify lazy loading with skip parameter

**Request:**

```bash
curl -X GET "http://localhost:3000/api/patients?skip=10" \
  -H "Cookie: {your-session-cookie}" \
  -H "Accept: application/json"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of next 10 patients (records 11-20)

**Validation:**

- ✅ Returns different patients than first page
- ✅ Returns up to 10 patients
- ✅ Patients still ordered by createdAt descending

---

### Test 7: Pagination with Custom Take Parameter

**Purpose:** Verify custom page size

**Request:**

```bash
curl -X GET "http://localhost:3000/api/patients?take=5" \
  -H "Cookie: {your-session-cookie}" \
  -H "Accept: application/json"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of exactly 5 patients (or fewer if less available)

**Validation:**

- ✅ Returns exactly 5 patients (or fewer)
- ✅ Respects custom take parameter

---

### Test 8: Pagination with Skip and Take

**Purpose:** Verify combined pagination parameters

**Request:**

```bash
curl -X GET "http://localhost:3000/api/patients?skip=5&take=3" \
  -H "Cookie: {your-session-cookie}" \
  -H "Accept: application/json"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of 3 patients starting from record 6

**Validation:**

- ✅ Returns exactly 3 patients
- ✅ Skips first 5 patients
- ✅ Correct pagination behavior

---

### Test 9: Search with Pagination

**Purpose:** Verify search works with pagination

**Request:**

```bash
curl -X GET "http://localhost:3000/api/patients?search=test&skip=0&take=5" \
  -H "Cookie: {your-session-cookie}" \
  -H "Accept: application/json"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of up to 5 patients matching "test" search

**Validation:**

- ✅ Search and pagination work together
- ✅ Returns maximum 5 results
- ✅ All results match search criteria

---

### Test 10: Invalid Skip Parameter

**Purpose:** Verify validation of skip parameter

**Request:**

```bash
curl -X GET "http://localhost:3000/api/patients?skip=-5" \
  -H "Cookie: {your-session-cookie}" \
  -H "Accept: application/json"
```

**Expected Response:**

- Status: 400 Bad Request
- Body: `{ "error": "Invalid skip parameter" }`

**Validation:**

- ✅ Returns 400 status
- ✅ Returns appropriate error message

---

### Test 11: Invalid Take Parameter (Too Large)

**Purpose:** Verify validation of take parameter upper limit

**Request:**

```bash
curl -X GET "http://localhost:3000/api/patients?take=150" \
  -H "Cookie: {your-session-cookie}" \
  -H "Accept: application/json"
```

**Expected Response:**

- Status: 400 Bad Request
- Body: `{ "error": "Invalid take parameter (must be between 1 and 100)" }`

**Validation:**

- ✅ Returns 400 status
- ✅ Enforces maximum limit of 100

---

### Test 12: Invalid Take Parameter (Zero)

**Purpose:** Verify validation of take parameter lower limit

**Request:**

```bash
curl -X GET "http://localhost:3000/api/patients?take=0" \
  -H "Cookie: {your-session-cookie}" \
  -H "Accept: application/json"
```

**Expected Response:**

- Status: 400 Bad Request
- Body: `{ "error": "Invalid take parameter (must be between 1 and 100)" }`

**Validation:**

- ✅ Returns 400 status
- ✅ Enforces minimum limit of 1

---

### Test 13: Unauthorized Access (No Session)

**Purpose:** Verify authentication requirement

**Request:**

```bash
curl -X GET "http://localhost:3000/api/patients" \
  -H "Accept: application/json"
```

**Expected Response:**

- Status: 401 Unauthorized
- Body: `{ "error": "Unauthorized" }`

**Validation:**

- ✅ Returns 401 status
- ✅ Returns appropriate error message
- ✅ Does not expose patient data

---

### Test 14: Tenant Isolation

**Purpose:** Verify patients are filtered by tenant

**Setup:**

- Login as user from Tenant A
- Note some patient IDs
- Login as user from Tenant B

**Request (as Tenant B user):**

```bash
curl -X GET "http://localhost:3000/api/patients" \
  -H "Cookie: {tenant-b-session-cookie}" \
  -H "Accept: application/json"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of patients belonging only to Tenant B
- Should NOT include any patients from Tenant A

**Validation:**

- ✅ Returns only patients for authenticated user's tenant
- ✅ No cross-tenant data leakage
- ✅ Tenant isolation enforced

---

### Test 15: Only Active Patients Returned

**Purpose:** Verify isActive filter

**Setup:**

- Ensure database has some patients with isActive: false

**Request:**

```bash
curl -X GET "http://localhost:3000/api/patients" \
  -H "Cookie: {your-session-cookie}" \
  -H "Accept: application/json"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of patients where ALL have isActive: true

**Validation:**

- ✅ All returned patients have isActive: true
- ✅ Inactive patients are not returned

---

## Frontend Testing (Lazy Loading)

### Test 16: Lazy Loading in Patient List Page

**Purpose:** Verify lazy loading works in the UI

**Steps:**

1. Navigate to the patient list page
2. Scroll to the bottom of the list
3. Observe that more patients load automatically
4. Continue scrolling to load more pages

**Expected Behavior:**

- ✅ Initial load shows 10 patients
- ✅ Scrolling triggers loading of next 10 patients
- ✅ Loading indicator appears during fetch
- ✅ New patients append to existing list
- ✅ No duplicate patients appear
- ✅ Smooth scrolling experience

---

### Test 17: Search with Lazy Loading

**Purpose:** Verify search works with lazy loading

**Steps:**

1. Navigate to the patient list page
2. Enter search term (e.g., "john")
3. Observe initial results (up to 10)
4. Scroll to bottom
5. Observe more matching results load

**Expected Behavior:**

- ✅ Search filters results correctly
- ✅ Lazy loading works with search active
- ✅ Only matching patients load on scroll
- ✅ Clearing search resets to full list

---

## Error Scenarios

### Test 18: Database Connection Error

**Purpose:** Verify graceful error handling

**Setup:**

- Temporarily stop database or break connection

**Request:**

```bash
curl -X GET "http://localhost:3000/api/patients" \
  -H "Cookie: {your-session-cookie}" \
  -H "Accept: application/json"
```

**Expected Response:**

- Status: 500 Internal Server Error
- Body: `{ "error": "Internal server error" }` or specific error message

**Validation:**

- ✅ Returns 500 status
- ✅ Returns error message
- ✅ Does not expose sensitive information

---

## Performance Testing

### Test 19: Response Time

**Purpose:** Verify acceptable response times

**Request:**

```bash
time curl -X GET "http://localhost:3000/api/patients" \
  -H "Cookie: {your-session-cookie}" \
  -H "Accept: application/json"
```

**Expected:**

- Response time < 500ms for typical dataset
- Response time < 1000ms for large dataset

**Validation:**

- ✅ Response time is acceptable
- ✅ No significant performance degradation from previous implementation

---

## Checklist

After completing all tests, verify:

- [ ] All test cases pass
- [ ] Default pagination is 10 (changed from 50)
- [ ] Lazy loading works with skip parameter
- [ ] Search functionality works correctly
- [ ] Tenant isolation is enforced
- [ ] Only active patients are returned
- [ ] Authentication is required
- [ ] Error handling is appropriate
- [ ] Response schema matches expectations
- [ ] Frontend lazy loading works smoothly
- [ ] No raw database queries in API route
- [ ] Service layer is used correctly
- [ ] Template compliance verified

## Notes

**Key Changes from Previous Implementation:**

1. ✅ Pagination changed from 50 to 10 default
2. ✅ Added skip parameter for lazy loading
3. ✅ Added take parameter for custom page size
4. ✅ Added validation for pagination parameters
5. ✅ Moved all database logic to PatientService
6. ✅ Follows api-template.ts structure

**No Breaking Changes:**

- Search parameter behavior unchanged
- Response schema unchanged (all fields returned)
- Tenant isolation unchanged
- Authentication unchanged
- Error handling unchanged

## Approval

After completing manual testing:

- [ ] All tests pass
- [ ] Frontend lazy loading works correctly
- [ ] No regressions identified
- [ ] Ready for production deployment

**Tester Signature:** **\*\*\*\***\_\_\_**\*\*\*\***  
**Date:** **\*\*\*\***\_\_\_**\*\*\*\***  
**Approval:** ☐ Approved ☐ Needs Changes
