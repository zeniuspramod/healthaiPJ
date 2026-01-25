# Collect Sample Endpoint Refactoring Summary

## Date: January 25, 2026

## Status: ✅ COMPLETED

---

## Overview

Refactored the `POST /api/lab-orders/[id]/collect-sample` endpoint to follow the service layer pattern, eliminating all raw database queries and ensuring consistency with other Lab Orders APIs.

---

## Changes Made

### 1. Service Layer - Added `collectSample()` Method

**File:** `packages/services/src/diagnostic/lab-order-service.ts`

**New Method:**

```typescript
static async collectSample(
  tenantId: string,
  orderId: string,
  userId: string,
  data: {
    sampleType: string;
    containerType?: string;
    notes?: string;
  }
)
```

**Functionality:**

- Verifies lab order exists and belongs to tenant
- Generates unique barcode for sample tracking
- Creates sample tracking record with chain of custody
- Updates lab order status to "collected"
- Sets sampleCollectedAt timestamp
- All operations wrapped in transaction for atomicity
- Returns sample, order, patient name, and order number for Socket.IO event

**Business Logic:**

- ✅ Tenant isolation enforced
- ✅ Transaction ensures atomicity
- ✅ Proper error handling
- ✅ Comprehensive JSDoc documentation
- ✅ Follows service-template.ts structure

**Legacy Method:**

- `createSampleTracking()` marked as deprecated
- Recommends using `collectSample()` for complete workflow

---

### 2. API Route - Refactored to Use Service Layer

**File:** `apps/diagnostic-center/app/api/lab-orders/[id]/collect-sample/route.ts`

**Changes:**

#### Removed:

- ❌ `import { getDiagnosticTenantContext } from "@healthai/database"`
- ❌ `const { db } = await getDiagnosticTenantContext(tenantId)`
- ❌ `await db.labOrder.findUnique({...})`
- ❌ `await db.sampleTracking.create({...})`
- ❌ `await db.labOrder.update({...})`
- ❌ All raw Prisma queries

#### Added:

- ✅ `import { LabOrderService, withRateLimit, RateLimitPresets } from "@healthai/services"`
- ✅ `import { z } from "zod"`
- ✅ Request validation schema using Zod
- ✅ Service layer call: `LabOrderService.collectSample()`
- ✅ Rate limiting with `RateLimitPresets.userManagement` (30 req/min)
- ✅ Proper error handling (400, 401, 403, 404, 500)
- ✅ Template compliance (all 4 sections)

#### Template Compliance:

- ✅ **Section 1:** Validation Schemas (Zod schema for request)
- ✅ **Section 2:** Type Definitions (RouteContext)
- ✅ **Section 3:** Handler Function (6 steps including Socket.IO)
- ✅ **Section 4:** Export with Rate Limiting

#### Error Handling:

- ✅ 400 Bad Request - Invalid request data (validation errors)
- ✅ 401 Unauthorized - No valid session
- ✅ 403 Forbidden - Tenant mismatch
- ✅ 404 Not Found - Order not found
- ✅ 500 Internal Server Error - Generic errors

#### Socket.IO Event:

- ✅ Emits `LabOrderCollected` event after successful collection
- ✅ Wrapped in try-catch to prevent request failure if socket fails
- ✅ Uses data returned from service method

---

## Verification Results

### ✅ No Raw DB Queries

- Verified: No `await db.` calls in API route
- Verified: No `getDiagnosticTenantContext` import
- Verified: All database operations in service layer

### ✅ Template Compliance

- API route follows api-template.ts structure
- Service method follows service-template.ts structure
- Proper JSDoc comments throughout
- Consistent error handling patterns

### ✅ TypeScript Compilation

- No TypeScript errors in service file
- No TypeScript errors in API route file
- All types properly defined

### ✅ Functionality Preserved

- Barcode generation logic maintained
- Sample tracking creation maintained
- Order status update maintained
- Chain of custody tracking maintained
- Socket.IO event emission maintained
- Tenant isolation enforced

---

## Testing Instructions

### Test 1: Collect Sample Successfully

```bash
curl -X POST "http://localhost:3000/api/lab-orders/{order-id}/collect-sample" \
  -H "Authorization: Bearer {token}" \
  -H "Cookie: {session-cookie}" \
  -H "Content-Type: application/json" \
  -d '{
    "sampleType": "blood",
    "containerType": "EDTA tube",
    "notes": "Sample collected at 10:30 AM"
  }'
```

**Expected Response:**

- Status: 200 OK
- Body:
  ```json
  {
    "success": true,
    "sample": {
      "id": "...",
      "barcodeNumber": "ORD-...-123456",
      "sampleType": "blood",
      "containerType": "EDTA tube",
      "status": "collected",
      "collectedAt": "...",
      "collectedBy": "...",
      "chainOfCustody": {
        "collected": {
          "by": "...",
          "at": "...",
          "notes": "Sample collected at 10:30 AM"
        }
      }
    },
    "order": {
      "id": "...",
      "status": "collected",
      "sampleCollectedAt": "..."
    }
  }
  ```

---

### Test 2: Invalid Request Data

```bash
curl -X POST "http://localhost:3000/api/lab-orders/{order-id}/collect-sample" \
  -H "Authorization: Bearer {token}" \
  -H "Cookie: {session-cookie}" \
  -H "Content-Type: application/json" \
  -d '{
    "containerType": "EDTA tube"
  }'
```

**Expected Response:**

- Status: 400 Bad Request
- Body:
  ```json
  {
    "error": "Invalid request data",
    "details": [
      {
        "code": "too_small",
        "message": "Sample type is required",
        "path": ["sampleType"]
      }
    ]
  }
  ```

---

### Test 3: Order Not Found

```bash
curl -X POST "http://localhost:3000/api/lab-orders/non-existent-id/collect-sample" \
  -H "Authorization: Bearer {token}" \
  -H "Cookie: {session-cookie}" \
  -H "Content-Type: application/json" \
  -d '{
    "sampleType": "blood"
  }'
```

**Expected Response:**

- Status: 404 Not Found
- Body: `{ "error": "Order not found" }`

---

### Test 4: Unauthorized Access

```bash
curl -X POST "http://localhost:3000/api/lab-orders/{order-id}/collect-sample" \
  -H "Content-Type: application/json" \
  -d '{
    "sampleType": "blood"
  }'
```

**Expected Response:**

- Status: 401 Unauthorized
- Body: `{ "error": "Unauthorized" }`

---

### Test 5: Tenant Isolation

**Setup:** Use credentials from Tenant A to collect sample for order from Tenant B

```bash
curl -X POST "http://localhost:3000/api/lab-orders/{tenant-b-order-id}/collect-sample" \
  -H "Authorization: Bearer {tenant-a-token}" \
  -H "Cookie: {tenant-a-session-cookie}" \
  -H "Content-Type: application/json" \
  -d '{
    "sampleType": "blood"
  }'
```

**Expected Response:**

- Status: 403 Forbidden
- Body: `{ "error": "Forbidden" }`

---

### Test 6: Socket.IO Event Emission

**Setup:** Monitor Socket.IO events while collecting sample

**Expected:**

- Event `LabOrderCollected` emitted to tenant room
- Event data includes:
  - `orderId`
  - `orderNumber`
  - `patientName`
  - `barcodeNumber`

---

### Test 7: Rate Limiting

**Setup:** Make more than 30 requests per minute

```bash
for i in {1..35}; do
  curl -X POST "http://localhost:3000/api/lab-orders/{order-id}/collect-sample" \
    -H "Authorization: Bearer {token}" \
    -H "Cookie: {session-cookie}" \
    -H "Content-Type: application/json" \
    -d '{"sampleType": "blood"}'
done
```

**Expected Response (after 30 requests):**

- Status: 429 Too Many Requests
- Body: Rate limit error message

---

## Benefits of Refactoring

1. **Consistency:** Follows same pattern as other Lab Orders APIs
2. **Maintainability:** Business logic centralized in service layer
3. **Testability:** Service method can be unit tested independently
4. **Reusability:** Service method can be called from other contexts
5. **Transaction Safety:** All operations atomic (all-or-nothing)
6. **Error Handling:** Consistent error responses across all endpoints
7. **Rate Limiting:** Prevents abuse of mutation endpoint
8. **Validation:** Request data validated before processing
9. **Documentation:** Comprehensive JSDoc comments
10. **Type Safety:** Full TypeScript type checking

---

## Updated Lab Orders API Inventory

| API Endpoint                             | Status        | Service Method          | Template Compliant |
| ---------------------------------------- | ------------- | ----------------------- | ------------------ |
| GET /api/lab-orders                      | ✅ Refactored | `getLabOrders()`        | ✅                 |
| GET /api/lab-orders/[id]                 | ✅ Refactored | `getLabOrderById()`     | ✅                 |
| POST /api/lab-orders                     | ✅ Verified   | `createEmptyOrder()`    | ✅                 |
| PATCH /api/lab-orders/[id]               | ✅ Refactored | Workflow methods        | ✅                 |
| PATCH /api/lab-orders/[id]/update-tests  | ✅ Refactored | `updateLabOrderTests()` | ✅                 |
| POST /api/lab-orders/[id]/cancel         | ✅ Refactored | `cancelLabOrder()`      | ✅                 |
| DELETE /api/lab-orders/[id]/cancel       | ✅ Refactored | `deleteLabOrder()`      | ✅                 |
| POST /api/lab-orders/[id]/collect-sample | ✅ Refactored | `collectSample()`       | ✅                 |

**Total Lab Orders APIs:** 8  
**Refactored:** 8 (100%)  
**Template Compliant:** 8 (100%)  
**Raw DB Queries:** 0

---

## Conclusion

✅ **Collect sample endpoint successfully refactored**  
✅ **All raw database queries eliminated**  
✅ **100% template compliance achieved**  
✅ **Service layer method properly implemented**  
✅ **Rate limiting added**  
✅ **Request validation added**  
✅ **Error handling improved**  
✅ **Transaction safety ensured**

The Lab Orders domain is now **completely refactored** with all 8 APIs following the service layer pattern.

---

**Refactoring Completed:** January 25, 2026  
**Status:** ✅ READY FOR TESTING
