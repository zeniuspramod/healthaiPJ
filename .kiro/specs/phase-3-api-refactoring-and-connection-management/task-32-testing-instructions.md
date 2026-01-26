# Task 32 Testing Instructions: GET /api/queue/active

## Overview

This document provides manual testing instructions for the refactored GET /api/queue/active endpoint.

## Prerequisites

1. Ensure the diagnostic center application is running
2. Have valid authentication credentials (user with tenantId)
3. Have access to the queue management dashboard
4. Optionally have some lab orders in the system for testing

## Test Cases

### Test 1: Retrieve Active Queue (Success)

**Purpose**: Verify the endpoint returns active queue items and statistics

**Steps**:

1. Ensure you have at least one lab order with status "pending", "collected", or "processing"
2. Make a GET request to the endpoint

**Request**:

```bash
curl -X GET "http://localhost:3000/api/queue/active" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response**: 200 OK

```json
{
  "queue": [
    {
      "token": "A001",
      "patientId": "patient_id_here",
      "patientName": "John Doe",
      "type": "walk-in",
      "status": "waiting",
      "tests": ["Complete Blood Count", "Lipid Profile"],
      "paymentStatus": "paid",
      "priority": "normal",
      "timestamp": "2024-01-26T10:30:00.000Z"
    }
  ],
  "stats": {
    "total": 1,
    "waiting": 1,
    "sampling": 0,
    "processing": 0,
    "urgent": 0
  }
}
```

**Verification**:

- Response status is 200
- `queue` is an array
- `stats` object contains all required fields (total, waiting, sampling, processing, urgent)
- Queue items have all required fields
- Token format is correct (e.g., "A001", "A002")
- Patient names are properly formatted
- Test names are extracted correctly

---

### Test 2: Empty Queue

**Purpose**: Verify the endpoint handles empty queue correctly

**Steps**:

1. Ensure all lab orders are either completed or cancelled
2. Make a GET request to the endpoint

**Request**:

```bash
curl -X GET "http://localhost:3000/api/queue/active" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response**: 200 OK

```json
{
  "queue": [],
  "stats": {
    "total": 0,
    "waiting": 0,
    "sampling": 0,
    "processing": 0,
    "urgent": 0
  }
}
```

**Verification**:

- Response status is 200
- `queue` is an empty array
- All stats are 0

---

### Test 3: Multiple Queue Items with Different Statuses

**Purpose**: Verify the endpoint correctly handles multiple queue items and calculates statistics

**Steps**:

1. Create multiple lab orders with different statuses:
   - At least one with status "pending" (should show as "waiting")
   - At least one with status "collected" (should show as "sampling")
   - At least one with status "processing" (should show as "processing")
2. Make a GET request to the endpoint

**Request**:

```bash
curl -X GET "http://localhost:3000/api/queue/active" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response**: 200 OK with multiple items

```json
{
  "queue": [
    {
      "token": "A001",
      "status": "waiting",
      ...
    },
    {
      "token": "A002",
      "status": "sampling",
      ...
    },
    {
      "token": "A003",
      "status": "processing",
      ...
    }
  ],
  "stats": {
    "total": 3,
    "waiting": 1,
    "sampling": 1,
    "processing": 1,
    "urgent": 0
  }
}
```

**Verification**:

- All active orders are included
- Status mapping is correct (pending→waiting, collected→sampling, processing→processing)
- Statistics match the actual counts
- Queue is ordered by creation time (oldest first)

---

### Test 4: Urgent Priority Orders

**Purpose**: Verify urgent priority orders are correctly identified

**Steps**:

1. Create a lab order with priority "stat" or "urgent"
2. Make a GET request to the endpoint

**Request**:

```bash
curl -X GET "http://localhost:3000/api/queue/active" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response**: 200 OK

```json
{
  "queue": [
    {
      "token": "A001",
      "priority": "urgent",
      ...
    }
  ],
  "stats": {
    "total": 1,
    "waiting": 1,
    "sampling": 0,
    "processing": 0,
    "urgent": 1
  }
}
```

**Verification**:

- Priority is correctly set to "urgent"
- Stats show correct urgent count

---

### Test 5: Different Queue Types

**Purpose**: Verify different source types are correctly mapped

**Steps**:

1. Create lab orders with different sourceType values:
   - "walk_in"
   - "home_collection"
   - "hospital_referral"
2. Make a GET request to the endpoint

**Request**:

```bash
curl -X GET "http://localhost:3000/api/queue/active" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response**: 200 OK

```json
{
  "queue": [
    {
      "token": "A001",
      "type": "walk-in",
      ...
    },
    {
      "token": "A002",
      "type": "home-collection",
      ...
    }
  ],
  "stats": { ... }
}
```

**Verification**:

- Type field correctly reflects sourceType
- All queue types are properly handled

---

### Test 6: Unauthorized Access

**Purpose**: Verify authentication is required

**Steps**:

1. Make a GET request without authentication

**Request**:

```bash
curl -X GET "http://localhost:3000/api/queue/active"
```

**Expected Response**: 401 Unauthorized

```json
{
  "error": "Unauthorized",
  "details": "No tenant ID found"
}
```

**Verification**:

- Response status is 401
- Error message is clear

---

### Test 7: Tenant Isolation

**Purpose**: Verify users only see their tenant's queue

**Steps**:

1. Create lab orders for two different tenants
2. Authenticate as user from tenant A
3. Make a GET request to the endpoint

**Request**:

```bash
curl -X GET "http://localhost:3000/api/queue/active" \
  -H "Authorization: Bearer {tenant_a_token}" \
  -H "Cookie: {tenant_a_session}"
```

**Expected Response**: 200 OK with only tenant A's orders

**Verification**:

- Only orders from tenant A are returned
- No orders from other tenants are visible
- Statistics only reflect tenant A's queue

---

### Test 8: Rate Limiting

**Purpose**: Verify rate limiting is applied

**Steps**:

1. Make more than 60 requests within 1 minute

**Request**:

```bash
for i in {1..65}; do
  curl -X GET "http://localhost:3000/api/queue/active" \
    -H "Authorization: Bearer {your_auth_token}" \
    -H "Cookie: {your_session_cookie}"
done
```

**Expected Response**:

- First 60 requests: 200 OK
- Requests 61+: 429 Too Many Requests

**Verification**:

- Rate limiting is enforced
- Error message indicates rate limit exceeded

---

### Test 9: Queue Ordering

**Purpose**: Verify queue is ordered by creation time (FIFO)

**Steps**:

1. Create multiple lab orders at different times
2. Make a GET request to the endpoint

**Request**:

```bash
curl -X GET "http://localhost:3000/api/queue/active" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response**: 200 OK with ordered queue

**Verification**:

- Queue items are ordered by timestamp (oldest first)
- First item in queue has the earliest timestamp
- Last item in queue has the most recent timestamp

---

### Test 10: Payment Status Variations

**Purpose**: Verify different payment statuses are correctly displayed

**Steps**:

1. Create lab orders with different payment statuses:
   - "paid"
   - "pending"
   - "partial"
2. Make a GET request to the endpoint

**Request**:

```bash
curl -X GET "http://localhost:3000/api/queue/active" \
  -H "Authorization: Bearer {your_auth_token}" \
  -H "Cookie: {your_session_cookie}"
```

**Expected Response**: 200 OK

```json
{
  "queue": [
    {
      "token": "A001",
      "paymentStatus": "paid",
      ...
    },
    {
      "token": "A002",
      "paymentStatus": "pending",
      ...
    },
    {
      "token": "A003",
      "paymentStatus": "partial",
      ...
    }
  ],
  "stats": { ... }
}
```

**Verification**:

- Payment status is correctly displayed for each order
- All payment status values are handled

---

## Edge Cases

### Edge Case 1: Order Without Queue Token

**Purpose**: Verify orders without queue tokens are handled

**Steps**:

1. Create a lab order without assigning a queue token
2. Make a GET request to the endpoint

**Expected Behavior**:

- Order appears in queue with token "N/A" or is excluded
- No errors occur

---

### Edge Case 2: Order Without Test Items

**Purpose**: Verify orders without test items are handled

**Steps**:

1. Create a lab order without any test items
2. Make a GET request to the endpoint

**Expected Behavior**:

- Order appears in queue
- Tests array is empty or shows "Unknown Item"
- No errors occur

---

### Edge Case 3: Completed Orders Not in Queue

**Purpose**: Verify completed orders are excluded from active queue

**Steps**:

1. Create a lab order with status "completed"
2. Make a GET request to the endpoint

**Expected Behavior**:

- Completed order is NOT in the queue
- Statistics do not include completed order

---

### Edge Case 4: Cancelled Orders Not in Queue

**Purpose**: Verify cancelled orders are excluded from active queue

**Steps**:

1. Create a lab order with status "cancelled"
2. Make a GET request to the endpoint

**Expected Behavior**:

- Cancelled order is NOT in the queue
- Statistics do not include cancelled order

---

## UI Testing

### Test in Queue Management Dashboard

**Steps**:

1. Navigate to the queue management dashboard
2. Verify the queue displays correctly
3. Check that statistics match the API response
4. Verify real-time updates (if applicable)

**Verification**:

- Queue items display correctly
- Statistics are accurate
- UI matches API response data
- No console errors

---

## Performance Testing

### Test Response Time

**Purpose**: Verify the endpoint responds quickly

**Steps**:

1. Make a request and measure response time

**Expected Behavior**:

- Response time < 200ms under normal load
- Response time < 500ms under high load

---

## Regression Testing

### Verify No Breaking Changes

**Purpose**: Ensure existing functionality still works

**Checklist**:

- [ ] Queue management dashboard loads without errors
- [ ] Queue items display correctly
- [ ] Statistics are accurate
- [ ] Real-time updates work (if applicable)
- [ ] No console errors in browser
- [ ] No server errors in logs
- [ ] All existing queue features work as before

---

## Test Summary Checklist

After completing all tests, verify:

- [ ] All test cases pass
- [ ] Edge cases are handled correctly
- [ ] Authentication works properly
- [ ] Tenant isolation is enforced
- [ ] Rate limiting is applied
- [ ] Response format matches specification
- [ ] No breaking changes to existing functionality
- [ ] Performance is acceptable
- [ ] UI displays data correctly
- [ ] No errors in server logs

---

## Reporting Issues

If any test fails, document:

1. Test case number and name
2. Steps to reproduce
3. Expected behavior
4. Actual behavior
5. Error messages (if any)
6. Screenshots (if applicable)

Report issues to the development team for resolution before proceeding to the next task.
