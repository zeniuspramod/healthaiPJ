# Task 14.1 Analysis: GET /api/imaging-orders/[id]

## Current Implementation Status

**API Route Location**: `apps/diagnostic-center/app/api/imaging-orders/[id]/route.ts`

**Current State**: The GET endpoint does NOT exist yet. The file only contains a PATCH method for updating imaging orders.

## Expected Behavior (Based on Similar APIs)

Based on the pattern from GET /api/lab-orders/[id], the GET /api/imaging-orders/[id] endpoint should:

### Request

- **Method**: GET
- **Path**: `/api/imaging-orders/[id]`
- **Authentication**: Required (user session with tenantId)
- **Parameters**:
  - `id` (path parameter): Imaging order ID

### Response Schema

- **200 OK**: Imaging order object with related data

  ```typescript
  {
    id: string
    tenantId: string
    orderNumber: string
    patientId: string
    serviceId: string
    serviceName: string
    category: string
    clinicalIndication: string
    referringProviderId?: string
    appointmentId?: string
    scheduledDate?: Date
    status: string
    priority: string
    findings?: string
    impression?: string
    radiologistId?: string
    reportedAt?: Date
    dicomUrl?: string
    imageUrls?: Json
    reportPdfUrl?: string
    amount: number
    paymentStatus: string
    queueToken?: string
    queueDate?: Date
    checkedInAt?: Date
    queueJoinedAt?: Date
    imagingStartedAt?: Date
    imagingCompletedAt?: Date
    reportStartedAt?: Date
    createdAt: Date
    updatedAt: Date
    // Related data
    patient: {
      id: string
      firstName: string
      lastName: string
      mrn: string
      // ... other patient fields
    }
    items: Array<{
      id: string
      imagingOrderId: string
      serviceId: string
      serviceName: string
      category: string
      price: number
    }>
    referringProvider?: {
      id: string
      name: string
      type: string
      // ... other provider fields
    }
  }
  ```

- **401 Unauthorized**: No valid session or tenantId

  ```json
  { "error": "Unauthorized" }
  ```

- **404 Not Found**: Order not found or access denied (wrong tenant)

  ```json
  { "error": "Order not found" }
  ```

- **500 Internal Server Error**: Server error
  ```json
  { "error": "Internal server error" }
  ```

## Database Queries to Extract

Since the endpoint doesn't exist yet, we need to create it. The expected database query would be:

```typescript
const order = await db.imagingOrder.findFirst({
  where: {
    id: orderId,
    tenantId,
  },
  include: {
    items: true,
    patient: true,
    referringProvider: true,
  },
});
```

## Service Layer Status

**ImagingOrderService** already exists at `packages/services/src/diagnostic/imaging-order-service.ts`

**Existing Method**: `ImagingOrderService.getOrderById(tenantId, orderId)` already exists and implements the exact logic needed:

- Accepts tenant context and order ID
- Verifies tenant ownership
- Includes related data (items, patient, referringProvider)
- Returns null if not found

## Prisma Schema Fields (from diagnostic/schema.prisma)

All fields used in the service method exist in the schema:

- ✅ `id`, `tenantId`, `orderNumber`
- ✅ `patientId`, `serviceId`, `serviceName`, `category`
- ✅ `clinicalIndication`, `referringProviderId`, `appointmentId`, `scheduledDate`
- ✅ `status`, `priority`
- ✅ `findings`, `impression`, `radiologistId`, `reportedAt`
- ✅ `dicomUrl`, `imageUrls`, `reportPdfUrl`
- ✅ `amount`, `paymentStatus`
- ✅ `queueToken`, `queueDate`
- ✅ `checkedInAt`, `queueJoinedAt`, `imagingStartedAt`, `imagingCompletedAt`, `reportStartedAt`
- ✅ `createdAt`, `updatedAt`
- ✅ Relations: `patient`, `items`, `referringProvider`

## Impacted Pages

Based on the codebase analysis:

- **Imaging Order Details Page**: Would use this endpoint to fetch and display full order details
- **Imaging Work Queue**: May use this for detailed order information when clicking on an order
- **Patient Record View**: May use this to show imaging order details in patient history

## Implementation Requirements

1. **Create GET handler** in `apps/diagnostic-center/app/api/imaging-orders/[id]/route.ts`
2. **Use existing service method**: `ImagingOrderService.getOrderById()`
3. **Follow api-template.ts structure** with all 5 sections
4. **Maintain tenant isolation** using tenant context
5. **Handle 404 case** when order not found
6. **Apply rate limiting** using `withRateLimit` and `RateLimitPresets.general`

## Validation Requirements

- ✅ Tenant context required (from user session)
- ✅ Order ID required (from path parameter)
- ✅ Order must belong to tenant (enforced by service method)
- ✅ Return 404 if order not found or access denied

## Requirements Validated

- **Requirement 3.2**: Single imaging order retrieval logic
- **Requirement 4.2**: Response schema preservation (new endpoint, so establishing schema)
