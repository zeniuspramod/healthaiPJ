# Testing Instructions: Task 17 - DELETE /api/imaging-orders/[id]

## Overview

This document provides manual testing instructions for the imaging order cancellation and deletion endpoints.

## Prerequisites

- Diagnostic center application running locally
- Valid authentication token
- At least one imaging order in the database with different statuses

## API Endpoints

### 1. POST /api/imaging-orders/[id]/cancel (Soft Delete)

### 2. DELETE /api/imaging-orders/[id]/cancel (Hard Delete)

---

## Test Scenarios

### Test 1: Cancel a Scheduled Imaging Order (Soft Delete)

**Purpose**: Verify that a scheduled imaging order can be cancelled successfully

**Steps**:

1. Create or identify a scheduled imaging order
2. Note the order ID and any associated payment records

**Request**:

```bash
curl -X POST "http://localhost:3000/api/imaging-orders/{order-id}/cancel" \
  -H "Authorization: Bearer {your-token}" \
  -H "Content-Type: application/json"
```

**Expected Response** (200 OK):

```json
{
  "success": true,
  "order": {
    "id": "...",
    "orderNumber": "IMG-...",
    "status": "cancelled",
    "patientId": "...",
    "patient": { ... },
    "items": [ ... ],
    "referringProvider": { ... },
    ...
  }
}
```

**Verification**:

- Order status should be "cancelled"
- Order data should be preserved (not deleted)
- Associated payment records should have paymentStatus = "cancelled"
- Order should still be visible in database

**Database Check**:

```sql
-- Check order status
SELECT id, orderNumber, status FROM imaging_orders WHERE id = '{order-id}';

-- Check payment status
SELECT id, orderId, paymentStatus FROM payments WHERE orderId = '{order-id}';
```

---

### Test 2: Cancel an In-Progress Imaging Order

**Purpose**: Verify that an in-progress imaging order can be cancelled

**Steps**:

1. Create or identify an imaging order with status "in_progress"
2. Note the order ID

**Request**:

```bash
curl -X POST "http://localhost:3000/api/imaging-orders/{order-id}/cancel" \
  -H "Authorization: Bearer {your-token}" \
  -H "Content-Type: application/json"
```

**Expected Response** (200 OK):

```json
{
  "success": true,
  "order": {
    "id": "...",
    "status": "cancelled",
    ...
  }
}
```

**Verification**:

- Order status should be "cancelled"
- Associated payments should be cancelled

---

### Test 3: Attempt to Cancel a Completed Order with Report

**Purpose**: Verify that completed orders with reports cannot be cancelled

**Steps**:

1. Create or identify a completed imaging order with reportedAt timestamp
2. Note the order ID

**Request**:

```bash
curl -X POST "http://localhost:3000/api/imaging-orders/{order-id}/cancel" \
  -H "Authorization: Bearer {your-token}" \
  -H "Content-Type: application/json"
```

**Expected Response** (400 Bad Request):

```json
{
  "error": "Cannot cancel completed orders with uploaded reports"
}
```

**Verification**:

- Order status should remain "completed"
- No changes should be made to the order or payments

---

### Test 4: Delete a Scheduled Imaging Order (Hard Delete)

**Purpose**: Verify that a scheduled imaging order can be permanently deleted

**Steps**:

1. Create a new imaging order with status "scheduled"
2. Note the order ID
3. Verify related records exist (items, payments, history)

**Request**:

```bash
curl -X DELETE "http://localhost:3000/api/imaging-orders/{order-id}/cancel" \
  -H "Authorization: Bearer {your-token}"
```

**Expected Response** (200 OK):

```json
{
  "success": true,
  "message": "Imaging order deleted successfully"
}
```

**Verification**:

- Order should be completely removed from database
- All related records should be deleted:
  - ImagingOrderItem records
  - ImagingOrderHistory records
  - Payment records
- No orphaned records should remain

**Database Check**:

```sql
-- Verify order is deleted
SELECT COUNT(*) FROM imaging_orders WHERE id = '{order-id}';
-- Should return 0

-- Verify items are deleted
SELECT COUNT(*) FROM imaging_order_items WHERE imagingOrderId = '{order-id}';
-- Should return 0

-- Verify history is deleted
SELECT COUNT(*) FROM imaging_order_history WHERE orderId = '{order-id}';
-- Should return 0

-- Verify payments are deleted
SELECT COUNT(*) FROM payments WHERE orderId = '{order-id}';
-- Should return 0
```

---

### Test 5: Attempt to Delete an In-Progress Order

**Purpose**: Verify that in-progress orders cannot be deleted

**Steps**:

1. Create or identify an imaging order with status "in_progress"
2. Note the order ID

**Request**:

```bash
curl -X DELETE "http://localhost:3000/api/imaging-orders/{order-id}/cancel" \
  -H "Authorization: Bearer {your-token}"
```

**Expected Response** (400 Bad Request):

```json
{
  "error": "Can only delete scheduled orders. Use cancel for other statuses."
}
```

**Verification**:

- Order should remain in database unchanged
- No related records should be deleted

---

### Test 6: Attempt to Delete a Completed Order

**Purpose**: Verify that completed orders cannot be deleted

**Steps**:

1. Create or identify an imaging order with status "completed"
2. Note the order ID

**Request**:

```bash
curl -X DELETE "http://localhost:3000/api/imaging-orders/{order-id}/cancel" \
  -H "Authorization: Bearer {your-token}"
```

**Expected Response** (400 Bad Request):

```json
{
  "error": "Can only delete scheduled orders. Use cancel for other statuses."
}
```

**Verification**:

- Order should remain in database unchanged

---

### Test 7: Cancel Non-Existent Order

**Purpose**: Verify proper error handling for non-existent orders

**Request**:

```bash
curl -X POST "http://localhost:3000/api/imaging-orders/invalid-id/cancel" \
  -H "Authorization: Bearer {your-token}" \
  -H "Content-Type: application/json"
```

**Expected Response** (404 Not Found):

```json
{
  "error": "Imaging order not found"
}
```

---

### Test 8: Delete Non-Existent Order

**Purpose**: Verify proper error handling for non-existent orders

**Request**:

```bash
curl -X DELETE "http://localhost:3000/api/imaging-orders/invalid-id/cancel" \
  -H "Authorization: Bearer {your-token}"
```

**Expected Response** (404 Not Found):

```json
{
  "error": "Imaging order not found"
}
```

---

### Test 9: Unauthorized Access (No Token)

**Purpose**: Verify authentication is required

**Request**:

```bash
curl -X POST "http://localhost:3000/api/imaging-orders/{order-id}/cancel" \
  -H "Content-Type: application/json"
```

**Expected Response** (401 Unauthorized):

```json
{
  "error": "Unauthorized"
}
```

---

### Test 10: Cross-Tenant Access Prevention

**Purpose**: Verify tenant isolation is enforced

**Steps**:

1. Create an imaging order for Tenant A
2. Attempt to cancel/delete it using credentials from Tenant B

**Request**:

```bash
curl -X POST "http://localhost:3000/api/imaging-orders/{tenant-a-order-id}/cancel" \
  -H "Authorization: Bearer {tenant-b-token}" \
  -H "Content-Type: application/json"
```

**Expected Response** (404 Not Found):

```json
{
  "error": "Imaging order not found"
}
```

**Verification**:

- Order should remain unchanged
- Tenant B should not be able to access Tenant A's orders

---

## UI Testing (Imaging Work Queue)

### Test 11: Cancel Button Visibility

**Purpose**: Verify cancel button appears for appropriate order statuses

**Steps**:

1. Navigate to Imaging Work Queue
2. Check the Actions column for orders with different statuses

**Expected Behavior**:

- **Scheduled orders**: Should show Cancel (Ban icon) and Delete (Trash icon) buttons
- **In-progress orders**: Should show Complete and Cancel buttons
- **Completed orders**: Should show Upload button only (no cancel/delete)

---

### Test 12: Cancel Order from UI

**Purpose**: Verify cancel functionality works from the UI

**Steps**:

1. Navigate to Imaging Work Queue
2. Find a scheduled or in-progress order
3. Click the Cancel button (Ban icon)
4. Confirm the action in the dialog

**Expected Behavior**:

- Confirmation dialog should appear
- After confirmation, order should be cancelled
- Queue should refresh automatically
- Order status should update to "cancelled"

---

### Test 13: Delete Order from UI

**Purpose**: Verify delete functionality works from the UI

**Steps**:

1. Navigate to Imaging Work Queue
2. Find a scheduled order
3. Click the Delete button (Trash icon)
4. Confirm the action in the dialog

**Expected Behavior**:

- Confirmation dialog should appear with warning about permanent deletion
- After confirmation, order should be deleted
- Queue should refresh automatically
- Order should disappear from the list

---

### Test 14: Delete Button Disabled for Non-Scheduled Orders

**Purpose**: Verify delete button only appears for scheduled orders

**Steps**:

1. Navigate to Imaging Work Queue
2. Check orders with different statuses

**Expected Behavior**:

- Delete button should ONLY appear for "scheduled" orders
- In-progress and completed orders should NOT show delete button

---

## Edge Cases

### Test 15: Transaction Rollback on Payment Update Failure

**Purpose**: Verify transaction atomicity

**Steps**:

1. This requires database manipulation or mocking
2. Simulate a failure during payment update in cancel operation

**Expected Behavior**:

- If payment update fails, order status should NOT be updated
- Transaction should rollback completely
- No partial updates should occur

---

### Test 16: Transaction Rollback on Deletion Failure

**Purpose**: Verify transaction atomicity for hard delete

**Steps**:

1. This requires database manipulation or mocking
2. Simulate a failure during one of the delete operations

**Expected Behavior**:

- If any delete operation fails, entire transaction should rollback
- No partial deletions should occur
- Order and all related records should remain intact

---

## Performance Testing

### Test 17: Cancel Multiple Orders Concurrently

**Purpose**: Verify system handles concurrent cancellations

**Steps**:

1. Create multiple imaging orders
2. Send cancel requests for all orders simultaneously

**Expected Behavior**:

- All orders should be cancelled successfully
- No race conditions or deadlocks
- All payment updates should complete

---

## Summary Checklist

After completing all tests, verify:

- [ ] Scheduled orders can be cancelled (soft delete)
- [ ] In-progress orders can be cancelled (soft delete)
- [ ] Completed orders with reports cannot be cancelled
- [ ] Scheduled orders can be deleted (hard delete)
- [ ] In-progress orders cannot be deleted
- [ ] Completed orders cannot be deleted
- [ ] Payment records are updated on cancel
- [ ] Payment records are deleted on hard delete
- [ ] All related records are deleted in transaction
- [ ] Non-existent orders return 404
- [ ] Unauthorized requests return 401
- [ ] Cross-tenant access is prevented
- [ ] UI cancel button works correctly
- [ ] UI delete button works correctly
- [ ] UI buttons show/hide based on order status
- [ ] Confirmation dialogs appear for both actions
- [ ] Queue refreshes after cancel/delete operations

---

## Notes

- All tests should be performed in a development/staging environment
- Ensure database backups are available before testing hard deletes
- Monitor application logs for any errors during testing
- Verify Socket.IO events are emitted for real-time queue updates
- Test with different user roles if role-based access control is implemented
