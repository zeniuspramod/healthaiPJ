# Manual Testing Instructions: Task 5 - DELETE /api/lab-orders/[id]

## Overview

This document provides manual testing instructions for the refactored DELETE /api/lab-orders/[id]/cancel endpoint.

## Prerequisites

- Authenticated user session with valid tenantId
- Access to the diagnostic center application
- At least one lab order in the database with status "pending" or "collected"
- Optional: Lab order with associated payment records

## API Endpoint

**DELETE** `/api/lab-orders/[id]/cancel`

## Test Scenarios

### Test 1: Successful Deletion of Pending Order

**Purpose**: Verify that a pending lab order can be successfully deleted

**Request**:

```bash
curl -X DELETE "http://localhost:3000/api/lab-orders/{order-id}/cancel" \
  -H "Authorization: Bearer {your-auth-token}" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response** (200 OK):

```json
{
  "success": true,
  "message": "Lab order deleted successfully"
}
```

**Verification Steps**:

1. Confirm the response status is 200
2. Confirm the response contains `success: true`
3. Verify the lab order no longer exists in the database
4. Verify all related records are deleted:
   - LabOrderItem records
   - SampleTracking records
   - LabResult records
   - Payment records (if any existed)

---

### Test 2: Successful Deletion of Collected Order

**Purpose**: Verify that a collected lab order can be successfully deleted

**Request**:

```bash
curl -X DELETE "http://localhost:3000/api/lab-orders/{collected-order-id}/cancel" \
  -H "Authorization: Bearer {your-auth-token}" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response** (200 OK):

```json
{
  "success": true,
  "message": "Lab order deleted successfully"
}
```

**Verification Steps**:

1. Confirm the response status is 200
2. Verify the order and all related records are deleted

---

### Test 3: Deletion with Associated Payment Records

**Purpose**: Verify that payment records are properly deleted when a lab order is deleted

**Setup**:

1. Create a lab order with status "pending"
2. Create a payment record associated with this order

**Request**:

```bash
curl -X DELETE "http://localhost:3000/api/lab-orders/{order-with-payment-id}/cancel" \
  -H "Authorization: Bearer {your-auth-token}" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response** (200 OK):

```json
{
  "success": true,
  "message": "Lab order deleted successfully"
}
```

**Verification Steps**:

1. Confirm the response status is 200
2. **CRITICAL**: Verify the payment record is deleted from the database
3. Verify no orphaned payment records remain

---

### Test 4: Attempt to Delete Order with Invalid Status

**Purpose**: Verify that orders with status other than "pending" or "collected" cannot be deleted

**Setup**: Use a lab order with status "processing", "completed", or "cancelled"

**Request**:

```bash
curl -X DELETE "http://localhost:3000/api/lab-orders/{processing-order-id}/cancel" \
  -H "Authorization: Bearer {your-auth-token}" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response** (400 Bad Request):

```json
{
  "error": "Can only delete pending or collected orders. Use cancel for other statuses. Current status: processing"
}
```

**Verification Steps**:

1. Confirm the response status is 400
2. Confirm the error message indicates the status restriction
3. Verify the order still exists in the database (not deleted)

---

### Test 5: Attempt to Delete Non-Existent Order

**Purpose**: Verify proper error handling for non-existent orders

**Request**:

```bash
curl -X DELETE "http://localhost:3000/api/lab-orders/non-existent-id/cancel" \
  -H "Authorization: Bearer {your-auth-token}" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response** (404 Not Found):

```json
{
  "error": "Lab order not found"
}
```

**Verification Steps**:

1. Confirm the response status is 404
2. Confirm the error message is "Lab order not found"

---

### Test 6: Unauthorized Access

**Purpose**: Verify authentication is required

**Request**:

```bash
curl -X DELETE "http://localhost:3000/api/lab-orders/{order-id}/cancel"
```

**Expected Response** (401 Unauthorized):

```json
{
  "error": "Unauthorized"
}
```

**Verification Steps**:

1. Confirm the response status is 401
2. Confirm the error message is "Unauthorized"

---

### Test 7: Attempt to Delete Order from Different Tenant

**Purpose**: Verify tenant isolation is enforced

**Setup**:

1. Authenticate as User A (tenant 1)
2. Get a lab order ID from Tenant 2

**Request**:

```bash
curl -X DELETE "http://localhost:3000/api/lab-orders/{tenant-2-order-id}/cancel" \
  -H "Authorization: Bearer {tenant-1-auth-token}" \
  -H "Cookie: {tenant-1-session-cookie}"
```

**Expected Response** (404 Not Found):

```json
{
  "error": "Lab order not found"
}
```

**Verification Steps**:

1. Confirm the response status is 404
2. Verify the order from Tenant 2 still exists (not deleted)
3. Confirm tenant isolation is working correctly

---

### Test 8: Transaction Atomicity Test

**Purpose**: Verify that if any deletion step fails, all changes are rolled back

**Note**: This test requires simulating a database error, which may need to be done through database manipulation or code modification for testing purposes.

**Expected Behavior**:

- If any deletion step fails (e.g., deleting LabOrderItem fails)
- The entire transaction should roll back
- No partial deletions should occur
- The lab order and all related records should remain intact

---

## Edge Cases to Test

### Edge Case 1: Order with Multiple Related Records

**Setup**: Create a lab order with:

- Multiple LabOrderItem records (3-5 tests)
- Multiple SampleTracking records
- Multiple LabResult records
- Multiple Payment records

**Expected**: All related records should be deleted successfully

---

### Edge Case 2: Order with No Related Records

**Setup**: Create a minimal lab order with no items, samples, results, or payments

**Expected**: Order should be deleted successfully without errors

---

### Edge Case 3: Concurrent Deletion Attempts

**Setup**: Attempt to delete the same order simultaneously from two different sessions

**Expected**:

- One request should succeed (200)
- The other should fail with 404 (order not found)
- No database inconsistencies should occur

---

## Database Verification Queries

After each successful deletion, verify using these SQL queries:

```sql
-- Verify lab order is deleted
SELECT * FROM lab_orders WHERE id = '{order-id}';
-- Expected: 0 rows

-- Verify lab order items are deleted
SELECT * FROM lab_order_items WHERE "orderId" = '{order-id}';
-- Expected: 0 rows

-- Verify sample tracking records are deleted
SELECT * FROM sample_tracking WHERE "orderId" = '{order-id}';
-- Expected: 0 rows

-- Verify lab results are deleted
SELECT * FROM lab_results WHERE "orderId" = '{order-id}';
-- Expected: 0 rows

-- Verify payment records are deleted
SELECT * FROM payments WHERE "orderId" = '{order-id}';
-- Expected: 0 rows
```

---

## Success Criteria

All tests must pass with the following criteria:

- ✅ Pending orders can be deleted successfully
- ✅ Collected orders can be deleted successfully
- ✅ **Payment records are deleted along with the order**
- ✅ Orders with other statuses cannot be deleted (400 error)
- ✅ Non-existent orders return 404 error
- ✅ Unauthorized requests return 401 error
- ✅ Tenant isolation is enforced (cannot delete other tenant's orders)
- ✅ All related records are deleted (no orphaned records)
- ✅ Transaction atomicity is maintained (all-or-nothing)
- ✅ Error responses are in JSON format (not plain text)

---

## Regression Testing

Verify that the refactoring did not break existing functionality:

1. POST /api/lab-orders/[id]/cancel (soft delete) still works correctly
2. Other lab order endpoints are not affected
3. Payment-related functionality still works correctly

---

## Notes

- **CRITICAL FIX**: This refactoring adds payment deletion that was missing in the original implementation
- The deletion is now wrapped in a transaction for atomicity
- Error responses are now in JSON format (previously plain text)
- The service method follows the service-template.ts structure
- The API route follows the api-template.ts structure
- All database operations are in the service layer (no raw queries in the route)

---

## Approval Checklist

Before approving, verify:

- [ ] All test scenarios pass
- [ ] Payment records are properly deleted
- [ ] No orphaned records remain in the database
- [ ] Transaction atomicity works correctly
- [ ] Error handling is consistent
- [ ] Tenant isolation is enforced
- [ ] API contract is maintained (same request/response format)
- [ ] No regressions in related functionality
