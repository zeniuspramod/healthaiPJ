# Task 35 Testing Instructions: GET /api/imaging-queue

## Overview

This document provides manual testing instructions for the refactored GET /api/imaging-queue endpoint.

## API Endpoint

**Method**: GET  
**Path**: `/api/imaging-queue`  
**Authentication**: Required (user with tenantId)

## Test Scenarios

### Test 1: Get Active Imaging Queue (Normal Case)

**Description**: Retrieve the active imaging queue with scheduled and in-progress orders

**Prerequisites**:

- User must be authenticated
- At least one imaging order with status "scheduled" or "in_progress" exists

**Request**:

```bash
curl -X GET "http://localhost:3000/api/imaging-queue" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response**: 200 OK

```json
{
  "queue": [
    {
      "id": "img-order-id-1",
      "token": "I001",
      "patientName": "John Doe",
      "timestamp": "2024-01-26T10:30:00.000Z",
      "status": "scheduled",
      "services": [
        {
          "id": "service-id-1",
          "serviceName": "X-Ray Chest",
          "category": "radiology",
          "price": 500
        }
      ]
    },
    {
      "id": "img-order-id-2",
      "token": "I002",
      "patientName": "Jane Smith",
      "timestamp": "2024-01-26T10:35:00.000Z",
      "status": "in_progress",
      "services": [
        {
          "id": "service-id-2",
          "serviceName": "Ultrasound Abdomen",
          "category": "sonography",
          "price": 800
        }
      ]
    }
  ]
}
```

**Verification**:

- ✅ Response status is 200
- ✅ Queue array is returned
- ✅ Each item has id, token, patientName, timestamp, status, services
- ✅ Only orders with status "scheduled" or "in_progress" are included
- ✅ Orders are sorted by priority (urgent first) then by timestamp (oldest first)

---

### Test 2: Empty Queue

**Description**: Retrieve queue when no active imaging orders exist

**Prerequisites**:

- User must be authenticated
- No imaging orders with status "scheduled" or "in_progress" exist

**Request**:

```bash
curl -X GET "http://localhost:3000/api/imaging-queue" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response**: 200 OK

```json
{
  "queue": []
}
```

**Verification**:

- ✅ Response status is 200
- ✅ Queue array is empty
- ✅ No error is thrown

---

### Test 3: Queue with Urgent Priority Orders

**Description**: Verify urgent priority orders appear first in the queue

**Prerequisites**:

- User must be authenticated
- Multiple imaging orders exist with different priorities
- At least one order has priority "urgent" or "stat"

**Request**:

```bash
curl -X GET "http://localhost:3000/api/imaging-queue" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response**: 200 OK

```json
{
  "queue": [
    {
      "id": "urgent-order-id",
      "token": "I003",
      "patientName": "Emergency Patient",
      "timestamp": "2024-01-26T11:00:00.000Z",
      "status": "scheduled",
      "services": [...]
    },
    {
      "id": "normal-order-id",
      "token": "I001",
      "patientName": "Regular Patient",
      "timestamp": "2024-01-26T10:00:00.000Z",
      "status": "scheduled",
      "services": [...]
    }
  ]
}
```

**Verification**:

- ✅ Urgent/stat priority orders appear first
- ✅ Within same priority, orders are sorted by timestamp (FIFO)
- ✅ Older urgent orders appear before newer urgent orders

---

### Test 4: Queue with Multiple Services per Order

**Description**: Verify orders with multiple imaging services display correctly

**Prerequisites**:

- User must be authenticated
- At least one imaging order has multiple items/services

**Request**:

```bash
curl -X GET "http://localhost:3000/api/imaging-queue" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response**: 200 OK

```json
{
  "queue": [
    {
      "id": "multi-service-order-id",
      "token": "I004",
      "patientName": "Multi Test Patient",
      "timestamp": "2024-01-26T11:30:00.000Z",
      "status": "scheduled",
      "services": [
        {
          "id": "service-1",
          "serviceName": "X-Ray Chest",
          "category": "radiology",
          "price": 500
        },
        {
          "id": "service-2",
          "serviceName": "X-Ray Abdomen",
          "category": "radiology",
          "price": 600
        }
      ]
    }
  ]
}
```

**Verification**:

- ✅ All services/items are included in the services array
- ✅ Service details are complete

---

### Test 5: Unauthorized Access

**Description**: Verify endpoint rejects unauthenticated requests

**Prerequisites**:

- No authentication cookie provided

**Request**:

```bash
curl -X GET "http://localhost:3000/api/imaging-queue"
```

**Expected Response**: 401 Unauthorized

```json
{
  "error": "Unauthorized"
}
```

**Verification**:

- ✅ Response status is 401
- ✅ Error message indicates unauthorized access
- ✅ No queue data is returned

---

### Test 6: Token Fallback

**Description**: Verify token uses orderNumber when queueToken is not available

**Prerequisites**:

- User must be authenticated
- At least one imaging order exists without queueToken

**Request**:

```bash
curl -X GET "http://localhost:3000/api/imaging-queue" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response**: 200 OK

```json
{
  "queue": [
    {
      "id": "order-without-token",
      "token": "IMG-1234567890-ABC123",
      "patientName": "Patient Name",
      "timestamp": "2024-01-26T12:00:00.000Z",
      "status": "scheduled",
      "services": [...]
    }
  ]
}
```

**Verification**:

- ✅ Token field uses orderNumber when queueToken is null
- ✅ Token format matches orderNumber format (IMG-{timestamp}-{random})

---

### Test 7: Patient Name Handling

**Description**: Verify patient name displays correctly or shows "Unknown" for missing patient

**Prerequisites**:

- User must be authenticated
- Test with orders that have patient data and orders without

**Request**:

```bash
curl -X GET "http://localhost:3000/api/imaging-queue" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response**: 200 OK

```json
{
  "queue": [
    {
      "id": "order-with-patient",
      "token": "I005",
      "patientName": "John Doe",
      "timestamp": "2024-01-26T12:30:00.000Z",
      "status": "scheduled",
      "services": [...]
    },
    {
      "id": "order-without-patient",
      "token": "I006",
      "patientName": "Unknown",
      "timestamp": "2024-01-26T12:35:00.000Z",
      "status": "scheduled",
      "services": [...]
    }
  ]
}
```

**Verification**:

- ✅ Patient name is formatted as "FirstName LastName"
- ✅ Missing patient data shows "Unknown"
- ✅ No errors occur for missing patient data

---

### Test 8: Completed Orders Excluded

**Description**: Verify completed and cancelled orders are not included in the queue

**Prerequisites**:

- User must be authenticated
- Imaging orders exist with various statuses (scheduled, in_progress, completed, cancelled)

**Request**:

```bash
curl -X GET "http://localhost:3000/api/imaging-queue" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response**: 200 OK

```json
{
  "queue": [
    {
      "id": "scheduled-order",
      "status": "scheduled",
      ...
    },
    {
      "id": "in-progress-order",
      "status": "in_progress",
      ...
    }
  ]
}
```

**Verification**:

- ✅ Only "scheduled" and "in_progress" orders are returned
- ✅ "completed" orders are excluded
- ✅ "cancelled" orders are excluded
- ✅ Any other status orders are excluded

---

## Edge Cases to Test

### Edge Case 1: Large Queue

- Test with 50+ active imaging orders
- Verify performance is acceptable
- Verify all orders are returned

### Edge Case 2: Concurrent Requests

- Make multiple simultaneous requests to the endpoint
- Verify all requests return consistent data
- Verify no connection leaks occur

### Edge Case 3: Special Characters in Patient Names

- Test with patient names containing special characters (apostrophes, hyphens, etc.)
- Verify names display correctly
- Verify no encoding issues

---

## Testing Checklist

Before marking this task as complete, verify:

- [ ] Test 1: Normal queue retrieval works
- [ ] Test 2: Empty queue returns empty array
- [ ] Test 3: Urgent orders appear first
- [ ] Test 4: Multiple services display correctly
- [ ] Test 5: Unauthorized access is rejected
- [ ] Test 6: Token fallback to orderNumber works
- [ ] Test 7: Patient name handling works correctly
- [ ] Test 8: Completed/cancelled orders are excluded
- [ ] Edge Case 1: Large queue performs well
- [ ] Edge Case 2: Concurrent requests work correctly
- [ ] Edge Case 3: Special characters handled properly
- [ ] Response schema matches exactly
- [ ] No raw database queries in route file
- [ ] Service method uses proper tenant context
- [ ] Import organization follows template (all imports at top)

---

## Notes

- The endpoint uses rate limiting (general preset)
- Data transformation is now handled in the service layer
- The service method maintains backward compatibility with ImagingOrderService.getActiveQueue()
- Queue ordering: priority (desc) → createdAt (asc)
