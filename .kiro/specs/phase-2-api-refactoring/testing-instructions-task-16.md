# Manual Testing Instructions: PATCH /api/imaging-orders/[id]

## Overview

This document provides manual testing instructions for the refactored PATCH /api/imaging-orders/[id] endpoint.

## Prerequisites

1. Valid authentication token
2. Existing imaging order ID in the database
3. API server running on `http://localhost:3000` (or your configured port)

## Test Cases

### Test 1: Update Order Status to In Progress

**Purpose:** Verify status update and automatic timestamp setting

**Request:**

```bash
curl -X PATCH "http://localhost:3000/api/imaging-orders/{ORDER_ID}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{
    "status": "in_progress"
  }'
```

**Expected Response:**

- Status: `200 OK`
- Response body contains:
  - `status: "in_progress"`
  - `imagingStartedAt`: Current timestamp (newly set)
  - `updatedAt`: Current timestamp
  - `patient`: Patient object with details
  - `items`: Array of imaging order items

**Verification:**

- ✅ Status changed to "in_progress"
- ✅ `imagingStartedAt` timestamp is set
- ✅ `updatedAt` timestamp is updated
- ✅ Socket.IO event emitted (check real-time queue updates)

---

### Test 2: Update Order Status to Completed

**Purpose:** Verify completion status and automatic timestamp setting

**Request:**

```bash
curl -X PATCH "http://localhost:3000/api/imaging-orders/{ORDER_ID}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{
    "status": "completed"
  }'
```

**Expected Response:**

- Status: `200 OK`
- Response body contains:
  - `status: "completed"`
  - `imagingCompletedAt`: Current timestamp (newly set)
  - `updatedAt`: Current timestamp

**Verification:**

- ✅ Status changed to "completed"
- ✅ `imagingCompletedAt` timestamp is set
- ✅ Queue updates reflect completion

---

### Test 3: Add Report Findings

**Purpose:** Verify report data update and report started timestamp

**Request:**

```bash
curl -X PATCH "http://localhost:3000/api/imaging-orders/{ORDER_ID}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{
    "findings": "Chest X-ray shows clear lung fields with no evidence of infiltrates or consolidation. Heart size is normal. No pleural effusion or pneumothorax identified."
  }'
```

**Expected Response:**

- Status: `200 OK`
- Response body contains:
  - `findings`: The provided findings text
  - `reportStartedAt`: Current timestamp (newly set)
  - `updatedAt`: Current timestamp

**Verification:**

- ✅ Findings text saved correctly
- ✅ `reportStartedAt` timestamp is set
- ✅ Report workflow initiated

---

### Test 4: Add Report Impression

**Purpose:** Verify impression update and report started timestamp

**Request:**

```bash
curl -X PATCH "http://localhost:3000/api/imaging-orders/{ORDER_ID}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{
    "impression": "Normal chest radiograph. No acute cardiopulmonary abnormality."
  }'
```

**Expected Response:**

- Status: `200 OK`
- Response body contains:
  - `impression`: The provided impression text
  - `reportStartedAt`: Current timestamp (if not already set)
  - `updatedAt`: Current timestamp

**Verification:**

- ✅ Impression text saved correctly
- ✅ `reportStartedAt` timestamp is set (if first report entry)

---

### Test 5: Complete Report with reportedAt

**Purpose:** Verify report completion workflow

**Request:**

```bash
curl -X PATCH "http://localhost:3000/api/imaging-orders/{ORDER_ID}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{
    "reportedAt": "2026-01-25T10:30:00.000Z"
  }'
```

**Expected Response:**

- Status: `200 OK`
- Response body contains:
  - `reportedAt`: The provided timestamp
  - `status: "completed"` (automatically set)
  - `imagingCompletedAt`: Current timestamp (automatically set)
  - `updatedAt`: Current timestamp

**Verification:**

- ✅ Report marked as completed
- ✅ Status automatically changed to "completed"
- ✅ `imagingCompletedAt` timestamp is set
- ✅ Order appears in completed queue

---

### Test 6: Add Image URLs

**Purpose:** Verify image URL storage

**Request:**

```bash
curl -X PATCH "http://localhost:3000/api/imaging-orders/{ORDER_ID}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{
    "imageUrls": [
      "https://storage.example.com/images/img-001.jpg",
      "https://storage.example.com/images/img-002.jpg",
      "https://storage.example.com/images/img-003.jpg"
    ]
  }'
```

**Expected Response:**

- Status: `200 OK`
- Response body contains:
  - `imageUrls`: Array of provided URLs
  - `updatedAt`: Current timestamp

**Verification:**

- ✅ Image URLs saved correctly
- ✅ Array structure preserved

---

### Test 7: Complete Report with All Fields

**Purpose:** Verify comprehensive report update

**Request:**

```bash
curl -X PATCH "http://localhost:3000/api/imaging-orders/{ORDER_ID}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{
    "status": "completed",
    "findings": "Ultrasound examination of the abdomen shows normal liver echotexture and size. Gallbladder is unremarkable with no stones. Kidneys are normal in size and echogenicity bilaterally.",
    "impression": "Normal abdominal ultrasound examination.",
    "imageUrls": [
      "https://storage.example.com/images/us-liver-001.jpg",
      "https://storage.example.com/images/us-kidney-001.jpg"
    ],
    "reportedAt": "2026-01-25T11:00:00.000Z"
  }'
```

**Expected Response:**

- Status: `200 OK`
- Response body contains all updated fields:
  - `status: "completed"`
  - `findings`: Provided text
  - `impression`: Provided text
  - `imageUrls`: Array of URLs
  - `reportedAt`: Provided timestamp
  - `imagingCompletedAt`: Current timestamp
  - `reportStartedAt`: Current timestamp (if not already set)
  - `updatedAt`: Current timestamp

**Verification:**

- ✅ All fields updated correctly
- ✅ All timestamps set appropriately
- ✅ Order marked as completed
- ✅ Real-time updates work

---

### Test 8: Unauthorized Access

**Purpose:** Verify authentication requirement

**Request:**

```bash
curl -X PATCH "http://localhost:3000/api/imaging-orders/{ORDER_ID}" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "completed"
  }'
```

**Expected Response:**

- Status: `401 Unauthorized`
- Response body:

```json
{
  "error": "Unauthorized"
}
```

**Verification:**

- ✅ Request rejected without authentication
- ✅ Proper error message returned

---

### Test 9: Non-existent Order

**Purpose:** Verify error handling for invalid order ID

**Request:**

```bash
curl -X PATCH "http://localhost:3000/api/imaging-orders/non-existent-id" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{
    "status": "completed"
  }'
```

**Expected Response:**

- Status: `404 Not Found`
- Response body:

```json
{
  "error": "Order not found"
}
```

**Verification:**

- ✅ Proper 404 error returned
- ✅ Appropriate error message

---

### Test 10: Cross-Tenant Access Attempt

**Purpose:** Verify tenant isolation

**Request:**

```bash
# Use a token from a different tenant
curl -X PATCH "http://localhost:3000/api/imaging-orders/{ORDER_ID_FROM_DIFFERENT_TENANT}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {TOKEN_FROM_DIFFERENT_TENANT}" \
  -d '{
    "status": "completed"
  }'
```

**Expected Response:**

- Status: `404 Not Found` (order not found because it belongs to different tenant)
- Response body:

```json
{
  "error": "Order not found"
}
```

**Verification:**

- ✅ Cannot access orders from other tenants
- ✅ Tenant isolation maintained

---

### Test 11: Empty Update Request

**Purpose:** Verify handling of empty update

**Request:**

```bash
curl -X PATCH "http://localhost:3000/api/imaging-orders/{ORDER_ID}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{}'
```

**Expected Response:**

- Status: `200 OK`
- Response body contains:
  - `updatedAt`: Current timestamp (only this should change)
  - All other fields remain unchanged

**Verification:**

- ✅ Request succeeds even with no fields
- ✅ Only `updatedAt` timestamp changes

---

### Test 12: Partial Update (Status Only)

**Purpose:** Verify partial updates work correctly

**Request:**

```bash
curl -X PATCH "http://localhost:3000/api/imaging-orders/{ORDER_ID}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -d '{
    "status": "cancelled"
  }'
```

**Expected Response:**

- Status: `200 OK`
- Response body contains:
  - `status: "cancelled"`
  - `updatedAt`: Current timestamp
  - All other fields remain unchanged

**Verification:**

- ✅ Only specified field updated
- ✅ Other fields preserved

---

## Real-time Updates Verification

After each update, verify that:

1. **Queue Display Updates**: The imaging queue UI reflects the changes immediately
2. **Socket.IO Events**: Check browser console for Socket.IO event logs
3. **Order Details Page**: Refresh shows updated information
4. **Dashboard Statistics**: Counts update appropriately (e.g., completed count increases)

## Edge Cases to Test

### Edge Case 1: Rapid Sequential Updates

Make multiple PATCH requests in quick succession to verify:

- ✅ All updates are processed
- ✅ No race conditions
- ✅ Final state is consistent

### Edge Case 2: Large Text Fields

Test with very long findings/impression text (>10,000 characters):

- ✅ Text is stored completely
- ✅ No truncation occurs
- ✅ Response includes full text

### Edge Case 3: Special Characters in Text

Test with special characters, emojis, and Unicode:

- ✅ Special characters preserved
- ✅ No encoding issues
- ✅ Text displays correctly

## Success Criteria

All tests should pass with:

- ✅ Correct HTTP status codes
- ✅ Correct response schemas
- ✅ Proper timestamp updates
- ✅ Tenant isolation maintained
- ✅ Real-time updates working
- ✅ No console errors
- ✅ Behavior identical to pre-refactoring

## Notes

- Replace `{ORDER_ID}` with an actual imaging order ID from your database
- Replace `{YOUR_TOKEN}` with a valid authentication token
- Replace `{TOKEN_FROM_DIFFERENT_TENANT}` with a token from a different tenant for cross-tenant testing
- Adjust the base URL if your server runs on a different port
- Check Socket.IO events in browser console or server logs
- Verify database state after each test if needed

## Rollback Plan

If any test fails:

1. Document the failure details
2. Check server logs for errors
3. Verify the service method logic
4. Verify the API route implementation
5. Compare behavior with pre-refactoring version
6. Report issues to development team
