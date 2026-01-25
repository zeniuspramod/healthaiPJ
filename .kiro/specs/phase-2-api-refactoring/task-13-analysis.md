# Task 13.1 Analysis: GET /api/imaging-orders Current Implementation

**Date:** January 25, 2026  
**API:** GET /api/imaging-orders  
**Location:** `apps/diagnostic-center/app/api/imaging-orders/route.ts`  
**Status:** ✅ Analysis Complete

---

## Current Implementation Overview

### File Location

`apps/diagnostic-center/app/api/imaging-orders/route.ts`

### HTTP Method

GET

### Authentication

✅ Required - Uses `getCurrentUser()` and checks `user.tenantId`

---

## Current Behavior Documentation

### Query Parameters

| Parameter | Type   | Required | Description            | Behavior                                      |
| --------- | ------ | -------- | ---------------------- | --------------------------------------------- |
| `status`  | string | No       | Filter by order status | Supports single value or comma-separated list |

**Status Filter Examples:**

- `?status=scheduled` - Single status
- `?status=scheduled,in_progress` - Multiple statuses (uses `in` operator)

### Request Schema

```typescript
GET /api/imaging-orders?status={status}

Headers:
- Authorization: Bearer {token} (implicit via session)
```

### Response Schema

```typescript
{
  orders: Array<{
    // Core fields
    id: string;
    tenantId: string;
    orderNumber: string;
    queueToken: string;
    status: string;
    priority: string;
    amount: number;
    paymentStatus: string;

    // Clinical fields
    clinicalIndication: string;
    findings: string | null;
    impression: string | null;

    // Service fields
    serviceId: string;
    serviceName: string;
    category: string;

    // Timestamps
    createdAt: Date;
    updatedAt: Date;
    checkedInAt: Date | null;
    queueJoinedAt: Date | null;
    imagingStartedAt: Date | null;
    imagingCompletedAt: Date | null;
    reportStartedAt: Date | null;
    reportedAt: Date | null;

    // Relations
    patient: {
      id: string;
      firstName: string;
      lastName: string;
      mrn: string;
    };
    service: {
      id: string;
      name: string;
      category: string;
    } | null;
    items: Array<{
      id: string;
      serviceId: string;
      serviceName: string;
      category: string;
      price: number;
    }>;
  }>;
}
```

### HTTP Status Codes

- **200 OK**: Successfully retrieved orders
- **401 Unauthorized**: No user session or missing tenantId
- **500 Internal Server Error**: Database or server error

### Error Response Format

```typescript
{
  error: string
  details?: string
}
```

---

## Database Queries Analysis

### Raw Prisma Queries Found: ✅ YES

**Query 1: Main Order Retrieval**

```typescript
const { db } = await getDiagnosticTenantContext(user.tenantId);

const orders = await db.imagingOrder.findMany({
  where: {
    tenantId: user.tenantId,
    ...(status && {
      status: status.includes(",") ? { in: status.split(",") } : status,
    }),
  },
  include: {
    patient: {
      select: {
        id: true,
        firstName: true,
        lastName: true,
        mrn: true,
      },
    },
    service: {
      select: {
        id: true,
        name: true,
        category: true,
      },
    },
    items: true,
  },
  orderBy: {
    createdAt: "asc",
  },
});
```

**Query Characteristics:**

- ✅ Filters by `tenantId` (tenant isolation)
- ✅ Optional status filter (single or multiple)
- ✅ Includes patient details (limited fields)
- ✅ Includes service details (limited fields)
- ✅ Includes all items
- ✅ Orders by `createdAt` ascending (FIFO)

---

## Business Logic Analysis

### Filtering Logic

1. **Tenant Isolation**: Always filters by `user.tenantId`
2. **Status Filter**:
   - If status contains comma, splits and uses `in` operator
   - Otherwise uses direct equality
   - If no status provided, returns all orders

### Data Transformation

- No transformation applied
- Returns raw database records with included relations

### Ordering

- Orders by `createdAt` ascending (oldest first)
- FIFO (First In, First Out) approach

### Validation

- ✅ User authentication check
- ✅ TenantId presence check
- ❌ No status value validation (accepts any string)
- ❌ No pagination (returns all matching records)

---

## Issues and Concerns

### 🔴 Critical Issues

1. **Raw Database Queries**
   - Direct Prisma client usage in API route
   - Violates service layer pattern
   - Business logic mixed with HTTP handling

2. **No Pagination**
   - Returns all matching orders
   - Could cause performance issues with large datasets
   - No limit on result set size

### 🟡 Medium Issues

3. **No Input Validation**
   - Status parameter not validated
   - Accepts any string value
   - Could lead to unexpected behavior

4. **Limited Filtering**
   - Only supports status filter
   - No date range filter
   - No patient filter
   - No search capability

5. **Inconsistent Error Handling**
   - Generic error messages
   - Exposes internal error details in response

### 🟢 Good Practices

- ✅ Tenant isolation enforced
- ✅ Authentication check present
- ✅ Includes related data efficiently
- ✅ Uses tenant context helper

---

## Refactoring Requirements

### Service Method to Create

**Method Name:** `ImagingOrderService.getImagingOrders()`

**Signature:**

```typescript
static async getImagingOrders(
  tenantId: string,
  options?: {
    status?: string | string[]
    patientId?: string
    dateFrom?: Date
    dateTo?: Date
    search?: string
    skip?: number
    take?: number
    orderBy?: 'createdAt' | 'priority'
  }
): Promise<{
  orders: ImagingOrder[]
  total: number
  pageSize: number
  currentPage: number
}>
```

**Features to Implement:**

1. ✅ Tenant isolation (filter by tenantId)
2. ✅ Status filter (single or multiple)
3. ✅ Patient filter (optional)
4. ✅ Date range filter (optional)
5. ✅ Search (order number, patient name, MRN)
6. ✅ Pagination (skip/take)
7. ✅ Flexible ordering
8. ✅ Include patient, service, items
9. ✅ Return total count for pagination

### API Route Changes

**Changes Required:**

1. Remove `getDiagnosticTenantContext` import
2. Remove direct Prisma queries
3. Add `ImagingOrderService` import
4. Call `ImagingOrderService.getImagingOrders()`
5. Add input validation for status
6. Add pagination support
7. Follow api-template.ts structure
8. Add proper JSDoc comments
9. Use NextResponse.json() consistently
10. Add rate limiting

---

## API Contract Preservation

### Must Preserve:

- ✅ Query parameter: `status` (single or comma-separated)
- ✅ Response structure (array of orders with relations)
- ✅ HTTP status codes (200, 401, 500)
- ✅ Error response format
- ✅ Ordering by createdAt ascending
- ✅ Tenant isolation behavior

### Can Enhance (Backward Compatible):

- ✅ Add pagination (optional parameters)
- ✅ Add more filters (optional parameters)
- ✅ Add search (optional parameter)
- ✅ Improve error messages
- ✅ Add rate limiting

---

## Prisma Schema Fields Used

All fields used in the current implementation exist in the Prisma schema:

**ImagingOrder Model:**

- ✅ `id`, `tenantId`, `orderNumber`, `queueToken`
- ✅ `status`, `priority`, `amount`, `paymentStatus`
- ✅ `clinicalIndication`, `findings`, `impression`
- ✅ `serviceId`, `serviceName`, `category`
- ✅ `createdAt`, `updatedAt`
- ✅ `checkedInAt`, `queueJoinedAt`
- ✅ `imagingStartedAt`, `imagingCompletedAt`
- ✅ `reportStartedAt`, `reportedAt`

**Relations:**

- ✅ `patient` (Patient model)
- ✅ `service` (ImagingService model)
- ✅ `items` (ImagingOrderItem model)

---

## Testing Scenarios

### Test Cases to Preserve:

1. **No Filters**
   - Request: `GET /api/imaging-orders`
   - Expected: All orders for tenant, ordered by createdAt asc

2. **Single Status Filter**
   - Request: `GET /api/imaging-orders?status=scheduled`
   - Expected: Only scheduled orders

3. **Multiple Status Filter**
   - Request: `GET /api/imaging-orders?status=scheduled,in_progress`
   - Expected: Orders with either status

4. **Unauthorized Access**
   - Request: No session
   - Expected: 401 Unauthorized

5. **Empty Result Set**
   - Request: `GET /api/imaging-orders?status=nonexistent`
   - Expected: Empty array (200 OK)

### New Test Cases to Add:

6. **Pagination**
   - Request: `GET /api/imaging-orders?skip=0&take=10`
   - Expected: First 10 orders with pagination metadata

7. **Patient Filter**
   - Request: `GET /api/imaging-orders?patientId={id}`
   - Expected: Orders for specific patient

8. **Date Range Filter**
   - Request: `GET /api/imaging-orders?dateFrom=2026-01-01&dateTo=2026-01-31`
   - Expected: Orders within date range

---

## Implementation Plan

### Step 1: Create Service Method

- Add `getImagingOrders()` to ImagingOrderService
- Implement all filtering logic
- Add pagination support
- Include proper JSDoc comments
- Follow service-template.ts structure

### Step 2: Update API Route

- Remove raw Prisma queries
- Import ImagingOrderService
- Call service method
- Add input validation
- Follow api-template.ts structure
- Add rate limiting

### Step 3: Testing

- Provide manual testing instructions
- Test all existing scenarios
- Test new features (pagination, filters)
- Verify backward compatibility

---

## Next Steps

1. ✅ **Task 13.1 Complete** - Analysis documented
2. **Task 13.2** - Discuss with user and get approval
3. **Task 13.3** - Create ImagingOrderService.getImagingOrders() method
4. **Task 13.4** - Update API route to use service method
5. **Task 13.5** - Provide manual testing instructions and wait for approval

---

## Conclusion

The current GET /api/imaging-orders implementation has raw database queries that need to be moved to the service layer. The API is functional but lacks pagination and advanced filtering. The refactoring will:

- ✅ Eliminate raw database queries
- ✅ Add pagination support
- ✅ Add more filtering options
- ✅ Improve error handling
- ✅ Follow template patterns
- ✅ Maintain backward compatibility

The service method already has similar methods (`getOrdersByStatus`, `getActiveQueue`) that can serve as patterns for the new `getImagingOrders()` method.
