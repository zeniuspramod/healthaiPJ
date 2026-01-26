# Task 34 Testing Instructions: POST /api/queue/collect

## Overview

This document provides manual testing instructions for the refactored POST /api/queue/collect endpoint.

## Prerequisites

- Valid authentication token
- Access to diagnostic center tenant
- Existing lab order with a queue token (from previous registration)

## Test Cases

### Test 1: Successful Sample Collection

**Purpose:** Verify sample collection works correctly

**Request:**

```bash
curl -X POST "http://localhost:3000/api/queue/collect" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "queueId": "{valid_lab_order_id}",
    "sampleDetails": {
      "notes": "Sample collected successfully"
    }
  }'
```

**Expected Response:**

```json
{
  "success": true,
  "message": "Sample collected successfully"
}
```

**Status Code:** 200

**Verification Steps:**

1. Check that the response contains success: true
2. Verify the lab order status is updated to "collected" in the database
3. Verify sampleCollectedAt timestamp is set
4. Confirm the queue token is still present

**Database Verification:**

```sql
SELECT id, status, sampleCollectedAt, queueToken
FROM lab_orders
WHERE id = '{lab_order_id}';
```

Expected: status = 'collected', sampleCollectedAt should have a timestamp

---

### Test 2: Missing Queue ID

**Purpose:** Verify validation for missing queueId

**Request:**

```bash
curl -X POST "http://localhost:3000/api/queue/collect" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "sampleDetails": {
      "notes": "Test"
    }
  }'
```

**Expected Response:**

```
Queue ID is required
```

**Status Code:** 400

---

### Test 3: Invalid Queue ID

**Purpose:** Verify error handling for non-existent queue ID

**Request:**

```bash
curl -X POST "http://localhost:3000/api/queue/collect" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "queueId": "invalid_id_12345"
  }'
```

**Expected Response:**

```
Record to update not found.
```

(or similar Prisma error message)

**Status Code:** 500

---

### Test 4: Unauthorized Access

**Purpose:** Verify authentication is required

**Request:**

```bash
curl -X POST "http://localhost:3000/api/queue/collect" \
  -H "Content-Type: application/json" \
  -d '{
    "queueId": "{valid_lab_order_id}"
  }'
```

**Expected Response:**

```
Unauthorized
```

**Status Code:** 401

---

### Test 5: Tenant Isolation

**Purpose:** Verify users cannot collect samples for other tenants' orders

**Setup:**

1. Get a lab order ID from a different tenant
2. Use your authentication token

**Request:**

```bash
curl -X POST "http://localhost:3000/api/queue/collect" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "queueId": "{other_tenant_lab_order_id}"
  }'
```

**Expected Response:**

```
Record to update not found.
```

(Prisma will not find the record due to tenantId filter)

**Status Code:** 500

---

### Test 6: Sample Collection Without Optional Details

**Purpose:** Verify sample collection works without sampleDetails

**Request:**

```bash
curl -X POST "http://localhost:3000/api/queue/collect" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "queueId": "{valid_lab_order_id}"
  }'
```

**Expected Response:**

```json
{
  "success": true,
  "message": "Sample collected successfully"
}
```

**Status Code:** 200

---

### Test 7: Collect Sample for Already Collected Order

**Purpose:** Verify behavior when collecting sample for an already collected order

**Request:**

```bash
curl -X POST "http://localhost:3000/api/queue/collect" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{
    "queueId": "{already_collected_order_id}"
  }'
```

**Expected Response:**

```json
{
  "success": true,
  "message": "Sample collected successfully"
}
```

**Status Code:** 200

**Note:** The current implementation allows re-collecting samples (updates timestamp). This is the existing behavior and is preserved.

---

## Integration Testing

### End-to-End Queue Flow

**Test the complete queue workflow:**

1. **Register Patient** (POST /api/queue/register)
   - Create a new queue entry
   - Note the queueId and queueToken

2. **View Active Queue** (GET /api/queue/active)
   - Verify the patient appears in the queue
   - Status should be "waiting"

3. **Collect Sample** (POST /api/queue/collect)
   - Use the queueId from step 1
   - Verify success response

4. **View Active Queue Again** (GET /api/queue/active)
   - Verify the patient's status changed to "sampling"
   - Verify sampleCollectedAt timestamp is present

---

## Edge Cases

### Edge Case 1: Empty Request Body

**Request:**

```bash
curl -X POST "http://localhost:3000/api/queue/collect" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d '{}'
```

**Expected:** 400 - "Queue ID is required"

---

### Edge Case 2: Malformed JSON

**Request:**

```bash
curl -X POST "http://localhost:3000/api/queue/collect" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_token}" \
  -d 'invalid json'
```

**Expected:** 500 - JSON parse error

---

## Performance Testing

### Load Test Sample Collection

**Purpose:** Verify the endpoint handles concurrent requests

**Tool:** Apache Bench or similar

**Command:**

```bash
ab -n 100 -c 10 -T "application/json" \
  -H "Authorization: Bearer {your_token}" \
  -p collect_payload.json \
  http://localhost:3000/api/queue/collect
```

**Expected:**

- All requests should complete successfully
- No connection leaks
- Response times should be consistent

---

## Verification Checklist

After completing all tests, verify:

- [ ] All test cases pass with expected responses
- [ ] Status codes match expected values
- [ ] Error messages are preserved from original implementation
- [ ] Database updates are correct
- [ ] Tenant isolation is maintained
- [ ] Authentication is enforced
- [ ] No raw Prisma queries in API route
- [ ] Service method is called correctly
- [ ] Template compliance is maintained
- [ ] Import organization is correct (all imports at top)

---

## Rollback Plan

If issues are discovered:

1. Revert the API route changes
2. Revert the service method addition
3. Restore original implementation
4. Document the issue for investigation

---

## Notes

- The sampleDetails parameter is preserved for future extensibility but not currently used
- The implementation allows re-collecting samples (updates timestamp)
- No transaction is used as this is a single update operation
- The queue status mapping happens in the getActiveQueue method
