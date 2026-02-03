# Manual Testing Instructions: GET /api/appointments

## Overview

This document provides comprehensive manual testing instructions for the refactored GET /api/appointments endpoint. The API has been updated to follow template compliance while maintaining all existing functionality.

## Prerequisites

1. Authenticated user session with valid tenant ID
2. Test data: Multiple appointments with different statuses, dates, and booking types
3. API testing tool (Postman, curl, or browser DevTools)

## Base URL

```
http://localhost:3000/api/appointments
```

Replace with your actual server URL if different.

## Test Cases

### Test 1: List All Appointments (Default Behavior)

**Description**: Retrieve all scheduled and confirmed appointments (default status filter)

**Request**:

```bash
curl -X GET "http://localhost:3000/api/appointments" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response**:

- Status: 200 OK
- Body: Array of appointments with status "scheduled" or "confirmed"
- Each appointment includes:
  - All appointment fields (id, appointmentNumber, patientId, etc.)
  - Nested patient object with: id, firstName, lastName, phone, email, mrn
- Ordered by: appointmentDate ASC, appointmentTime ASC
- Cache-Control header: "public, s-maxage=60, stale-while-revalidate=120"

**Sample Response**:

```json
[
  {
    "id": "clx123...",
    "tenantId": "tenant123",
    "appointmentNumber": "APT-20260125-123456",
    "patientId": "patient123",
    "patientPhone": "+1234567890",
    "bookingType": "scheduled",
    "appointmentDate": "2026-01-25T00:00:00.000Z",
    "appointmentTime": "09:00 AM",
    "status": "scheduled",
    "serviceType": "lab",
    "patient": {
      "id": "patient123",
      "firstName": "John",
      "lastName": "Doe",
      "phone": "+1234567890",
      "email": "john@example.com",
      "mrn": "MRN001"
    }
  }
]
```

---

### Test 2: Filter by Specific Date

**Description**: Retrieve appointments for a specific date

**Request**:

```bash
curl -X GET "http://localhost:3000/api/appointments?date=2026-01-25" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response**:

- Status: 200 OK
- Body: Array of appointments for January 25, 2026 (00:00:00 to 23:59:59)
- Only appointments on that specific date should be returned

**Validation**:

- Check that all returned appointments have appointmentDate matching 2026-01-25
- Verify appointments from other dates are excluded

---

### Test 3: Filter by Single Status

**Description**: Retrieve appointments with a specific status

**Request**:

```bash
curl -X GET "http://localhost:3000/api/appointments?status=completed" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response**:

- Status: 200 OK
- Body: Array of appointments with status "completed"
- All returned appointments should have status: "completed"

**Valid Status Values**:

- scheduled
- confirmed
- in_progress
- completed
- cancelled
- no_show

---

### Test 4: Filter by Booking Type

**Description**: Retrieve appointments by booking type

**Request (Home Collection)**:

```bash
curl -X GET "http://localhost:3000/api/appointments?bookingType=home_collection" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response**:

- Status: 200 OK
- Body: Array of appointments with bookingType "home_collection"
- All returned appointments should have bookingType: "home_collection"

**Valid Booking Types**:

- scheduled
- walk_in
- home_collection

**Additional Tests**:

```bash
# Walk-in appointments
curl -X GET "http://localhost:3000/api/appointments?bookingType=walk_in" \
  -H "Cookie: {your-session-cookie}"

# Scheduled appointments
curl -X GET "http://localhost:3000/api/appointments?bookingType=scheduled" \
  -H "Cookie: {your-session-cookie}"
```

---

### Test 5: Limit Results

**Description**: Limit the number of returned appointments

**Request**:

```bash
curl -X GET "http://localhost:3000/api/appointments?limit=5" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response**:

- Status: 200 OK
- Body: Array with maximum 5 appointments
- Verify array length ≤ 5

---

### Test 6: Combined Filters

**Description**: Use multiple filters together

**Request**:

```bash
curl -X GET "http://localhost:3000/api/appointments?date=2026-01-25&status=scheduled&bookingType=home_collection&limit=10" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response**:

- Status: 200 OK
- Body: Array of appointments matching ALL criteria:
  - Date: 2026-01-25
  - Status: scheduled
  - BookingType: home_collection
  - Maximum 10 results

**Validation**:

- Verify all filters are applied correctly
- Check that results match all specified criteria

---

### Test 7: Date with Different Status

**Description**: Combine date and status filters

**Request**:

```bash
curl -X GET "http://localhost:3000/api/appointments?date=2026-01-26&status=confirmed" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response**:

- Status: 200 OK
- Body: Array of confirmed appointments on 2026-01-26

---

### Test 8: Empty Results

**Description**: Query with filters that match no appointments

**Request**:

```bash
curl -X GET "http://localhost:3000/api/appointments?date=2030-12-31" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response**:

- Status: 200 OK
- Body: Empty array `[]`

---

### Test 9: Unauthorized Access

**Description**: Attempt to access without authentication

**Request**:

```bash
curl -X GET "http://localhost:3000/api/appointments"
```

**Expected Response**:

- Status: 401 Unauthorized
- Body: `{ "error": "Unauthorized" }`

---

### Test 10: Invalid Date Format

**Description**: Test with malformed date parameter

**Request**:

```bash
curl -X GET "http://localhost:3000/api/appointments?date=invalid-date" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response**:

- Status: 200 OK (date parsing fails gracefully, returns all appointments)
- OR Status: 400 Bad Request (if validation catches it)

**Note**: Current implementation may parse invalid dates as NaN. Verify actual behavior.

---

### Test 11: Invalid Limit Value

**Description**: Test with non-numeric limit

**Request**:

```bash
curl -X GET "http://localhost:3000/api/appointments?limit=abc" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response**:

- Status: 200 OK (parseInt returns NaN, which is ignored)
- Body: All appointments (limit not applied)

---

### Test 12: Verify Response Structure

**Description**: Validate the complete response structure

**Request**:

```bash
curl -X GET "http://localhost:3000/api/appointments?limit=1" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Fields in Each Appointment**:

```
✓ id (string)
✓ tenantId (string)
✓ appointmentNumber (string)
✓ patientId (string)
✓ patientPhone (string or null)
✓ bookingType (string)
✓ appointmentDate (ISO date string)
✓ appointmentTime (string)
✓ status (string)
✓ serviceType (string)
✓ patient (object with: id, firstName, lastName, phone, email, mrn)
```

---

### Test 13: Verify Ordering

**Description**: Confirm appointments are ordered correctly

**Request**:

```bash
curl -X GET "http://localhost:3000/api/appointments" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Behavior**:

- Appointments ordered by appointmentDate (ascending)
- Within same date, ordered by appointmentTime (ascending)
- Earlier dates/times appear first in the array

---

### Test 14: Cache Headers Verification

**Description**: Verify cache control headers are present

**Request**:

```bash
curl -X GET "http://localhost:3000/api/appointments" \
  -H "Cookie: {your-session-cookie}" \
  -v
```

**Expected Headers**:

```
Cache-Control: public, s-maxage=60, stale-while-revalidate=120
```

---

### Test 15: Tenant Isolation

**Description**: Verify tenant isolation (requires multiple tenants)

**Setup**:

1. Create appointments for Tenant A
2. Create appointments for Tenant B
3. Authenticate as Tenant A user

**Request**:

```bash
curl -X GET "http://localhost:3000/api/appointments" \
  -H "Cookie: {tenant-a-session-cookie}"
```

**Expected Response**:

- Status: 200 OK
- Body: Only appointments belonging to Tenant A
- No appointments from Tenant B should be visible

---

## Edge Cases to Test

### Edge Case 1: Future Date

```bash
curl -X GET "http://localhost:3000/api/appointments?date=2027-12-31" \
  -H "Cookie: {your-session-cookie}"
```

Expected: Empty array or future appointments if they exist

### Edge Case 2: Past Date

```bash
curl -X GET "http://localhost:3000/api/appointments?date=2020-01-01" \
  -H "Cookie: {your-session-cookie}"
```

Expected: Empty array or historical appointments if they exist

### Edge Case 3: Today's Date

```bash
# Use current date
curl -X GET "http://localhost:3000/api/appointments?date=$(date +%Y-%m-%d)" \
  -H "Cookie: {your-session-cookie}"
```

Expected: Today's appointments

### Edge Case 4: Limit Zero

```bash
curl -X GET "http://localhost:3000/api/appointments?limit=0" \
  -H "Cookie: {your-session-cookie}"
```

Expected: Empty array (Prisma take: 0)

### Edge Case 5: Negative Limit

```bash
curl -X GET "http://localhost:3000/api/appointments?limit=-5" \
  -H "Cookie: {your-session-cookie}"
```

Expected: May cause error or be ignored (verify behavior)

---

## Testing Checklist

Use this checklist to track your testing progress:

- [ ] Test 1: Default behavior (scheduled + confirmed)
- [ ] Test 2: Date filter
- [ ] Test 3: Single status filter
- [ ] Test 4: Booking type filter (all three types)
- [ ] Test 5: Limit results
- [ ] Test 6: Combined filters
- [ ] Test 7: Date + status combination
- [ ] Test 8: Empty results
- [ ] Test 9: Unauthorized access
- [ ] Test 10: Invalid date format
- [ ] Test 11: Invalid limit value
- [ ] Test 12: Response structure validation
- [ ] Test 13: Ordering verification
- [ ] Test 14: Cache headers
- [ ] Test 15: Tenant isolation
- [ ] Edge Case 1: Future date
- [ ] Edge Case 2: Past date
- [ ] Edge Case 3: Today's date
- [ ] Edge Case 4: Limit zero
- [ ] Edge Case 5: Negative limit

---

## Success Criteria

The refactoring is successful if:

1. ✅ All test cases pass with expected responses
2. ✅ API behavior is identical to pre-refactoring behavior
3. ✅ Response structure matches exactly
4. ✅ Error handling works correctly
5. ✅ Cache headers are present
6. ✅ Tenant isolation is maintained
7. ✅ No raw database queries in API route (verified in code)
8. ✅ Template compliance achieved (verified in code)

---

## Troubleshooting

### Issue: 401 Unauthorized

**Solution**: Ensure you're including valid session cookie in requests

### Issue: Empty Results

**Solution**: Verify test data exists in database for the specified filters

### Issue: Wrong Date Results

**Solution**: Check timezone handling - dates are parsed in local timezone

### Issue: Cache Not Working

**Solution**: Verify Cache-Control headers in response

---

## Notes

- The API uses local timezone for date parsing (not UTC)
- Default status filter is ["scheduled", "confirmed"] when no status parameter provided
- The service method already existed and was working correctly
- This refactoring only updated the API route structure for template compliance
- No business logic changes were made

---

## Approval

After completing all tests, please confirm:

- [ ] All test cases passed
- [ ] API behavior matches pre-refactoring behavior
- [ ] No regressions identified
- [ ] Ready to proceed to next task

**Tester Name**: **\*\***\_\_\_**\*\***
**Date**: **\*\***\_\_\_**\*\***
**Approval**: ☐ Approved ☐ Changes Needed

**Comments**:

---

---

---
