# Lab Orders Domain - Manual Testing Instructions

## Overview

Test all refactored Lab Orders APIs to verify they work correctly after the checkpoint fixes.

---

## Prerequisites

- Authenticated user session with valid tenantId
- Test lab orders in the database
- Authorization token for API requests

---

## Test 1: GET /api/lab-orders (List with Filters)

### Test 1.1: Get All Lab Orders

```bash
curl -X GET "http://localhost:3000/api/lab-orders" \
  -H "Authorization: Bearer {token}" \
  -H "Cookie: {session-cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of lab orders with patient, items, results, samples
- Orders sorted by creation date (newest first)

---

### Test 1.2: Filter by Status

```bash
curl -X GET "http://localhost:3000/api/lab-orders?status=pending,collecting" \
  -H "Authorization: Bearer {token}" \
  -H "Cookie: {session-cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of lab orders with status "pending" or "collecting" only

---

### Test 1.3: Search by Patient Name

```bash
curl -X GET "http://localhost:3000/api/lab-orders?search=John" \
  -H "Authorization: Bearer {token}" \
  -H "Cookie: {session-cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of lab orders where patient name contains "John"

---

### Test 1.4: Filter by Date

```bash
curl -X GET "http://localhost:3000/api/lab-orders?date=2026-01-25" \
  -H "Authorization: Bearer {token}" \
  -H "Cookie: {session-cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of lab orders created on 2026-01-25

---

### Test 1.5: Unauthorized Access

```bash
curl -X GET "http://localhost:3000/api/lab-orders"
```

**Expected Response:**

- Status: 401 Unauthorized
- Body: `{ "error": "Unauthorized" }`

---

## Test 2: GET /api/lab-orders/[id] (Single Order)

### Test 2.1: Get Existing Order

```bash
curl -X GET "http://localhost:3000/api/lab-orders/{valid-order-id}" \
  -H "Authorization: Bearer {token}" \
  -H "Cookie: {session-cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: Single lab order object with patient, items, samples, results

---

### Test 2.2: Get Non-Existent Order

```bash
curl -X GET "http://localhost:3000/api/lab-orders/non-existent-id" \
  -H "Authorization: Bearer {token}" \
  -H "Cookie: {session-cookie}"
```

**Expected Response:**

- Status: 404 Not Found
- Body: `{ "error": "Order not found" }`

---

### Test 2.3: Unauthorized Access

```bash
curl -X GET "http://localhost:3000/api/lab-orders/{valid-order-id}"
```

**Expected Response:**

- Status: 401 Unauthorized
- Body: `{ "error": "Unauthorized" }`

---

## Test 3: POST /api/lab-orders/[id]/cancel (Cancel Order)

### Test 3.1: Cancel Pending Order

```bash
curl -X POST "http://localhost:3000/api/lab-orders/{pending-order-id}/cancel" \
  -H "Authorization: Bearer {token}" \
  -H "Cookie: {session-cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: `{ "success": true, "order": { ...order with status "cancelled"... } }`

---

### Test 3.2: Cancel Collecting Order

```bash
curl -X POST "http://localhost:3000/api/lab-orders/{collecting-order-id}/cancel" \
  -H "Authorization: Bearer {token}" \
  -H "Cookie: {session-cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: `{ "success": true, "order": { ...order with status "cancelled"... } }`

---

### Test 3.3: Cancel Order in Invalid Status

```bash
curl -X POST "http://localhost:3000/api/lab-orders/{completed-order-id}/cancel" \
  -H "Authorization: Bearer {token}" \
  -H "Cookie: {session-cookie}"
```

**Expected Response:**

- Status: 400 Bad Request
- Body: `{ "error": "Cannot cancel order in current status: completed" }`

---

### Test 3.4: Cancel Non-Existent Order

```bash
curl -X POST "http://localhost:3000/api/lab-orders/non-existent-id/cancel" \
  -H "Authorization: Bearer {token}" \
  -H "Cookie: {session-cookie}"
```

**Expected Response:**

- Status: 404 Not Found
- Body: `{ "error": "Lab order not found" }`

---

## Test 4: DELETE /api/lab-orders/[id] (Delete Order)

### Test 4.1: Delete Pending Order

```bash
curl -X DELETE "http://localhost:3000/api/lab-orders/{pending-order-id}/cancel" \
  -H "Authorization: Bearer {token}" \
  -H "Cookie: {session-cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: `{ "success": true, "message": "Lab order deleted successfully" }`
- Verify: Order and all related records (items, samples, results, payments) are deleted

---

### Test 4.2: Delete Collected Order

```bash
curl -X DELETE "http://localhost:3000/api/lab-orders/{collected-order-id}/cancel" \
  -H "Authorization: Bearer {token}" \
  -H "Cookie: {session-cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: `{ "success": true, "message": "Lab order deleted successfully" }`

---

### Test 4.3: Delete Order in Invalid Status

```bash
curl -X DELETE "http://localhost:3000/api/lab-orders/{processing-order-id}/cancel" \
  -H "Authorization: Bearer {token}" \
  -H "Cookie: {session-cookie}"
```

**Expected Response:**

- Status: 400 Bad Request
- Body: `{ "error": "Can only delete pending or collected orders..." }`

---

## Test 5: PATCH /api/lab-orders/[id]/update-tests (Update Tests)

### Test 5.1: Update Tests Successfully

```bash
curl -X PATCH "http://localhost:3000/api/lab-orders/{order-id}/update-tests" \
  -H "Authorization: Bearer {token}" \
  -H "Cookie: {session-cookie}" \
  -H "Content-Type: application/json" \
  -d '{
    "tests": [
      {
        "testId": "test-id-1",
        "name": "Complete Blood Count",
        "price": 500
      },
      {
        "testId": "test-id-2",
        "name": "Lipid Profile",
        "price": 800
      }
    ]
  }'
```

**Expected Response:**

- Status: 200 OK
- Body: Updated lab order with new items
- Verify: totalAmount = 1300, gstAmount calculated correctly, netAmount = totalAmount + gstAmount

---

### Test 5.2: Update Tests with Invalid Data

```bash
curl -X PATCH "http://localhost:3000/api/lab-orders/{order-id}/update-tests" \
  -H "Authorization: Bearer {token}" \
  -H "Cookie: {session-cookie}" \
  -H "Content-Type: application/json" \
  -d '{
    "tests": []
  }'
```

**Expected Response:**

- Status: 400 Bad Request
- Body: `{ "error": "Invalid tests data", "details": [...] }`

---

### Test 5.3: Update Tests for Non-Existent Order

```bash
curl -X PATCH "http://localhost:3000/api/lab-orders/non-existent-id/update-tests" \
  -H "Authorization: Bearer {token}" \
  -H "Cookie: {session-cookie}" \
  -H "Content-Type: application/json" \
  -d '{
    "tests": [
      {
        "testId": "test-id-1",
        "name": "Test",
        "price": 500
      }
    ]
  }'
```

**Expected Response:**

- Status: 404 Not Found
- Body: `{ "error": "Lab order not found" }`

---

## Test 6: Tenant Isolation

### Test 6.1: Access Order from Different Tenant

**Setup:** Use credentials from Tenant A to access an order from Tenant B

```bash
curl -X GET "http://localhost:3000/api/lab-orders/{tenant-b-order-id}" \
  -H "Authorization: Bearer {tenant-a-token}" \
  -H "Cookie: {tenant-a-session-cookie}"
```

**Expected Response:**

- Status: 404 Not Found
- Body: `{ "error": "Order not found" }`
- Verify: Order is not accessible across tenants

---

## Test 7: Rate Limiting

### Test 7.1: Exceed Rate Limit

**Setup:** Make more than 60 requests per minute to any endpoint

```bash
# Run this in a loop
for i in {1..65}; do
  curl -X GET "http://localhost:3000/api/lab-orders" \
    -H "Authorization: Bearer {token}" \
    -H "Cookie: {session-cookie}"
done
```

**Expected Response (after 60 requests):**

- Status: 429 Too Many Requests
- Body: Rate limit error message

---

## Testing Checklist

After completing all tests, verify:

- [ ] All GET requests return correct data
- [ ] All filters work correctly (status, search, date)
- [ ] Cancel endpoint only cancels pending/collecting orders
- [ ] Delete endpoint only deletes pending/collected orders
- [ ] Update tests recalculates amounts correctly
- [ ] Unauthorized requests return 401
- [ ] Non-existent resources return 404
- [ ] Invalid operations return 400
- [ ] Tenant isolation is enforced
- [ ] Rate limiting is working
- [ ] No errors in server logs
- [ ] All related data is included in responses

---

## Success Criteria

✅ All tests pass with expected responses  
✅ No server errors or crashes  
✅ Tenant isolation is maintained  
✅ Rate limiting is enforced  
✅ Error messages are clear and helpful

**Once all tests pass, the Lab Orders domain is ready, and you can proceed to Domain 2 (Patient Management).**

---

**Testing Guide Version:** 1.0  
**Last Updated:** January 25, 2026
