# Manual Testing Instructions: PATCH /api/lab-orders/[id]/update-tests

## Overview

This document provides manual testing instructions for the refactored PATCH /api/lab-orders/[id]/update-tests API endpoint.

## Prerequisites

- Valid authentication token
- Existing lab order ID in the system
- Access to the diagnostic center tenant

## Test Cases

### Test 1: Update Tests Successfully

**Description:** Update lab order with new tests

**Request:**

```bash
curl -X PATCH "http://localhost:3000/api/lab-orders/{ORDER_ID}/update-tests" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{
    "tests": [
      {
        "testId": "test-123",
        "name": "Complete Blood Count",
        "price": 500
      },
      {
        "testId": "test-456",
        "name": "Lipid Profile",
        "price": 800
      }
    ]
  }'
```

**Expected Response:**

- Status: 200 OK
- Body: Complete lab order object with:
  - `totalAmount`: 1300 (500 + 800)
  - `gstAmount`: Calculated based on each test's GST rate from the database (e.g., 65 if both tests have 5% GST)
  - `netAmount`: totalAmount + gstAmount
  - `items`: Array with 2 items matching the input tests
  - Each item should have `test` relation populated

**Verification:**

- Total amount should be sum of test prices
- GST should be calculated per test: (test1.price _ test1.gstRate/100) + (test2.price _ test2.gstRate/100)
- Net amount should be total + GST
- Old test items should be replaced with new ones

---

### Test 2: Update with Single Test

**Description:** Update lab order with only one test

**Request:**

```bash
curl -X PATCH "http://localhost:3000/api/lab-orders/{ORDER_ID}/update-tests" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{
    "tests": [
      {
        "testId": "test-789",
        "name": "Blood Sugar Fasting",
        "price": 200
      }
    ]
  }'
```

**Expected Response:**

- Status: 200 OK
- Body: Lab order with:
  - `totalAmount`: 200
  - `gstAmount`: 10 (5% of 200)
  - `netAmount`: 210
  - `items`: Array with 1 item

---

### Test 3: Update with Multiple Tests (Large Order)

**Description:** Update lab order with many tests

**Request:**

```bash
curl -X PATCH "http://localhost:3000/api/lab-orders/{ORDER_ID}/update-tests" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{
    "tests": [
      {
        "testId": "test-001",
        "name": "Test 1",
        "price": 100
      },
      {
        "testId": "test-002",
        "name": "Test 2",
        "price": 200
      },
      {
        "testId": "test-003",
        "name": "Test 3",
        "price": 300
      },
      {
        "testId": "test-004",
        "name": "Test 4",
        "price": 400
      },
      {
        "testId": "test-005",
        "name": "Test 5",
        "price": 500
      }
    ]
  }'
```

**Expected Response:**

- Status: 200 OK
- Body: Lab order with:
  - `totalAmount`: 1500 (sum of all prices)
  - `gstAmount`: 75 (5% of 1500)
  - `netAmount`: 1575
  - `items`: Array with 5 items

---

### Test 4: Invalid Request - Empty Tests Array

**Description:** Attempt to update with empty tests array

**Request:**

```bash
curl -X PATCH "http://localhost:3000/api/lab-orders/{ORDER_ID}/update-tests" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{
    "tests": []
  }'
```

**Expected Response:**

- Status: 400 Bad Request
- Body:

```json
{
  "error": "Invalid tests data",
  "details": [
    {
      "code": "too_small",
      "minimum": 1,
      "type": "array",
      "message": "At least one test is required",
      "path": ["tests"]
    }
  ]
}
```

---

### Test 5: Invalid Request - Missing Tests Field

**Description:** Attempt to update without tests field

**Request:**

```bash
curl -X PATCH "http://localhost:3000/api/lab-orders/{ORDER_ID}/update-tests" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{}'
```

**Expected Response:**

- Status: 400 Bad Request
- Body:

```json
{
  "error": "Invalid tests data",
  "details": [
    {
      "code": "invalid_type",
      "expected": "array",
      "received": "undefined",
      "message": "Required",
      "path": ["tests"]
    }
  ]
}
```

---

### Test 6: Invalid Request - Missing Required Test Fields

**Description:** Attempt to update with incomplete test data

**Request:**

```bash
curl -X PATCH "http://localhost:3000/api/lab-orders/{ORDER_ID}/update-tests" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{
    "tests": [
      {
        "testId": "test-123",
        "name": "Complete Blood Count"
      }
    ]
  }'
```

**Expected Response:**

- Status: 400 Bad Request
- Body: Error indicating missing `price` field

---

### Test 7: Invalid Request - Negative Price

**Description:** Attempt to update with negative price

**Request:**

```bash
curl -X PATCH "http://localhost:3000/api/lab-orders/{ORDER_ID}/update-tests" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{
    "tests": [
      {
        "testId": "test-123",
        "name": "Complete Blood Count",
        "price": -500
      }
    ]
  }'
```

**Expected Response:**

- Status: 400 Bad Request
- Body: Error indicating price must be non-negative

---

### Test 8: Lab Order Not Found

**Description:** Attempt to update non-existent lab order

**Request:**

```bash
curl -X PATCH "http://localhost:3000/api/lab-orders/non-existent-id/update-tests" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{
    "tests": [
      {
        "testId": "test-123",
        "name": "Complete Blood Count",
        "price": 500
      }
    ]
  }'
```

**Expected Response:**

- Status: 404 Not Found
- Body:

```json
{
  "error": "Lab order not found"
}
```

---

### Test 9: Unauthorized Access - No Token

**Description:** Attempt to update without authentication

**Request:**

```bash
curl -X PATCH "http://localhost:3000/api/lab-orders/{ORDER_ID}/update-tests" \
  -H "Content-Type: application/json" \
  -d '{
    "tests": [
      {
        "testId": "test-123",
        "name": "Complete Blood Count",
        "price": 500
      }
    ]
  }'
```

**Expected Response:**

- Status: 401 Unauthorized
- Body:

```json
{
  "error": "Unauthorized"
}
```

---

### Test 10: Tenant Isolation

**Description:** Attempt to update lab order from different tenant

**Setup:**

1. Create a lab order in Tenant A
2. Get authentication token for Tenant B
3. Attempt to update Tenant A's order using Tenant B's token

**Request:**

```bash
curl -X PATCH "http://localhost:3000/api/lab-orders/{TENANT_A_ORDER_ID}/update-tests" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {TENANT_B_TOKEN}" \
  -d '{
    "tests": [
      {
        "testId": "test-123",
        "name": "Complete Blood Count",
        "price": 500
      }
    ]
  }'
```

**Expected Response:**

- Status: 404 Not Found
- Body:

```json
{
  "error": "Lab order not found"
}
```

**Verification:**

- Tenant B should not be able to access or modify Tenant A's orders
- The order should remain unchanged in Tenant A

---

### Test 11: Transaction Atomicity

**Description:** Verify that partial failures don't leave inconsistent state

**Manual Test Steps:**

1. Note the current tests for a lab order
2. Attempt to update with invalid data that will fail mid-transaction
3. Verify the original tests are still intact (not deleted)

**Note:** This is difficult to test manually without code modification. The transaction ensures that if any step fails, all changes are rolled back.

---

### Test 12: GST Calculation Verification

**Description:** Verify GST is correctly calculated based on each test's GST rate

**Important Note:** GST rates are retrieved from the LabTest table. Each test can have a different GST rate (stored in the `gstRate` field, default 5.0%).

**Test Data (assuming both tests have 5% GST rate):**

- Test 1: ₹1000 (5% GST = ₹50)
- Test 2: ₹2000 (5% GST = ₹100)
- Total: ₹3000
- Expected GST: ₹150 (sum of individual test GST amounts)
- Expected Net: ₹3150

**Request:**

```bash
curl -X PATCH "http://localhost:3000/api/lab-orders/{ORDER_ID}/update-tests" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{
    "tests": [
      {
        "testId": "test-001",
        "name": "Test 1",
        "price": 1000
      },
      {
        "testId": "test-002",
        "name": "Test 2",
        "price": 2000
      }
    ]
  }'
```

**Expected Response:**

- `totalAmount`: 3000
- `gstAmount`: 150 (if both tests have 5% GST rate)
- `netAmount`: 3150

**Verification:**

- Check the database to see the actual GST rates for the tests used
- Manually calculate: (test1.price _ test1.gstRate/100) + (test2.price _ test2.gstRate/100)
- The `gstAmount` in response should match your manual calculation

**Test with Different GST Rates:**
If you have tests with different GST rates (e.g., one at 5% and another at 12%):

- Test 1: ₹1000 at 5% GST = ₹50
- Test 2: ₹2000 at 12% GST = ₹240
- Total: ₹3000
- Expected GST: ₹290
- Expected Net: ₹3290

---

## Edge Cases to Test

### Edge Case 1: Zero Price Test

**Request:** Test with price = 0
**Expected:** Should be accepted (price validation is >= 0)

### Edge Case 2: Very Large Price

**Request:** Test with price = 999999
**Expected:** Should be accepted and calculate GST correctly

### Edge Case 3: Decimal Prices

**Request:** Test with price = 499.50
**Expected:** Should handle decimal prices correctly

---

## Verification Checklist

After running all tests, verify:

- [ ] All successful updates return 200 status
- [ ] GST is always calculated as 5% of total amount
- [ ] Net amount is always total + GST
- [ ] Old test items are completely replaced (not appended)
- [ ] Invalid requests return appropriate 400 errors
- [ ] Non-existent orders return 404
- [ ] Unauthorized requests return 401
- [ ] Tenant isolation is enforced (404 for other tenant's orders)
- [ ] Response includes complete order with items and test relations
- [ ] No raw database errors are exposed to client
- [ ] Error messages are user-friendly

---

## Database Verification

After successful updates, verify in the database:

1. **LabOrderItem table:**
   - Old items are deleted
   - New items are created with correct orderId
   - All items have itemType = "test"

2. **LabOrder table:**
   - totalAmount matches sum of item prices
   - gstAmount is 5% of totalAmount
   - netAmount is totalAmount + gstAmount

3. **Transaction atomicity:**
   - If update fails, no partial changes should exist
   - Either all changes are applied or none

---

## Performance Testing

### Test 13: Rate Limiting

**Description:** Verify rate limiting is enforced

**Steps:**

1. Make 30 successful requests within 1 minute
2. Make the 31st request immediately

**Expected:**

- First 30 requests: 200 OK
- 31st request: 429 Too Many Requests (rate limit exceeded)

---

## Notes

- Replace `{ORDER_ID}` with an actual lab order ID from your database
- Replace `{YOUR_TOKEN}` with a valid authentication token
- Replace `{TENANT_A_ORDER_ID}` and `{TENANT_B_TOKEN}` for tenant isolation tests
- All prices are in the currency unit used by your system (e.g., INR paise or rupees)
- **GST calculation is dynamic**: Each test has its own GST rate stored in the LabTest table (default 5%)
- The total GST is calculated as the sum of individual test GST amounts: Σ(test.price \* test.gstRate / 100)

---

## Approval

After completing all tests, please confirm:

- [ ] All test cases passed as expected
- [ ] No unexpected errors occurred
- [ ] Response schemas match documentation
- [ ] Tenant isolation is working correctly
- [ ] GST calculation is accurate
- [ ] Transaction atomicity is maintained

**Tester Signature:** **\*\***\_\_\_**\*\***  
**Date:** **\*\***\_\_\_**\*\***  
**Approval Status:** [ ] Approved [ ] Needs Changes
