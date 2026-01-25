# Task 16.1 Analysis: PATCH /api/imaging-orders/[id]

## Current Implementation Analysis

### Location

`apps/diagnostic-center/app/api/imaging-orders/[id]/route.ts`

### Current Behavior

The PATCH endpoint updates imaging order status and report data. It handles:

1. **Status Updates**: Updates order status (scheduled, in_progress, completed, cancelled)
2. **Workflow Timestamps**: Automatically sets timestamps based on status changes
3. **Report Data**: Updates findings, impression, and image URLs
4. **Real-time Updates**: Emits Socket.IO events for queue updates

### Request Schema

**URL Parameters:**

- `id` (string): Imaging order ID

**Request Body (all optional):**

```typescript
{
  status?: string,           // Order status
  findings?: string,         // Radiologist findings
  impression?: string,       // Radiologist impression
  imageUrls?: string[],      // Array of image URLs
  reportedAt?: string        // ISO date string
}
```

### Response Schema

**Success (200):**

```typescript
{
  id: string,
  tenantId: string,
  orderNumber: string,
  patientId: string,
  serviceId: string,
  serviceName: string,
  category: string,
  clinicalIndication: string,
  referringProviderId?: string,
  appointmentId?: string,
  scheduledDate?: Date,
  status: string,
  priority: string,
  findings?: string,
  impression?: string,
  radiologistId?: string,
  reportedAt?: Date,
  dicomUrl?: string,
  imageUrls?: any,
  reportPdfUrl?: string,
  amount: number,
  paymentStatus: string,
  queueToken?: string,
  queueDate?: Date,
  checkedInAt?: Date,
  queueJoinedAt?: Date,
  imagingStartedAt?: Date,
  imagingCompletedAt?: Date,
  reportStartedAt?: Date,
  createdAt: Date,
  updatedAt: Date,
  patient: {
    id: string,
    firstName: string,
    lastName: string,
    // ... other patient fields
  },
  items: Array<{
    id: string,
    imagingOrderId: string,
    serviceId: string,
    serviceName: string,
    category: string,
    price: number,
    // ... other item fields
  }>
}
```

**Error Responses:**

- `401 Unauthorized`: No valid session or missing tenantId
- `500 Internal Server Error`: Database error or other server error

### Business Logic

1. **Status-Based Timestamp Logic:**
   - When status = 'in_progress': Sets `imagingStartedAt` to current time
   - When status = 'completed': Sets `imagingCompletedAt` to current time
   - When `reportedAt` is provided: Sets status to 'completed' and `imagingCompletedAt`

2. **Report Workflow Logic:**
   - When `findings` or `impression` provided: Sets `reportStartedAt` to current time
   - When `reportedAt` provided: Sets `reportedAt`, status to 'completed', and `imagingCompletedAt`

3. **Always Updates:**
   - `updatedAt` timestamp is always set to current time

4. **Real-time Updates:**
   - Emits Socket.IO event for queue item update
   - Triggers full queue refresh for the tenant

### Database Queries to Extract

**Current Raw DB Query:**

```typescript
const updatedOrder = await db.imagingOrder.update({
  where: {
    id,
    tenantId: user.tenantId,
  },
  data: updateData,
  include: {
    patient: true,
    items: true,
  },
});
```

**Additional Operations:**

- Socket.IO event emissions (side effects)

### Validation

**Current Validation:**

- Authentication check (user and tenantId required)
- Tenant ownership verified in WHERE clause

**Missing Validation:**

- No explicit validation of status values
- No validation of date formats
- No validation that order exists before update

### Error Handling

**Current Error Handling:**

- Generic try-catch block
- Logs errors to console
- Returns 500 for all errors
- Socket.IO errors are caught separately and don't fail the request

### Fields Used from Prisma Schema

**All fields used exist in the schema:**

- ✅ `status`
- ✅ `imagingStartedAt`
- ✅ `imagingCompletedAt`
- ✅ `findings`
- ✅ `impression`
- ✅ `imageUrls`
- ✅ `reportedAt`
- ✅ `reportStartedAt`
- ✅ `updatedAt`

### Tenant Isolation

**Current Implementation:**

- ✅ Uses `getDiagnosticTenantContext(user.tenantId)` to get tenant-scoped DB client
- ✅ Includes `tenantId` in WHERE clause for update
- ✅ Properly isolates data by tenant

### Side Effects

1. **Socket.IO Events:**
   - Emits `queueItemAdded` event with order details
   - Emits `queueUpdate` event for full refresh
   - Errors in socket emission don't fail the request

### Impacted Pages

1. **Imaging Queue Management**: Real-time updates to queue display
2. **Imaging Order Details**: Status and report updates
3. **Radiologist Workflow**: Report entry and completion
4. **Dashboard**: Queue statistics and order counts

## Refactoring Plan

### Service Method to Create

**Method Name:** `ImagingOrderService.updateImagingOrder()`

**Signature:**

```typescript
static async updateImagingOrder(
  tenantId: string,
  orderId: string,
  data: {
    status?: string,
    findings?: string,
    impression?: string,
    imageUrls?: string[],
    reportedAt?: Date
  }
): Promise<ImagingOrderWithRelations>
```

**Business Logic to Move:**

1. Build update data object with conditional fields
2. Status-based timestamp logic
3. Report workflow timestamp logic
4. Always update `updatedAt`
5. Database update with tenant verification
6. Include patient and items in response

**Side Effects to Handle:**

- Socket.IO events should remain in API route (not in service layer)
- Service returns updated order, API route emits events

### API Route Changes

**Remove:**

- All Prisma client imports and usage
- `getDiagnosticTenantContext` call
- Raw database update query
- Business logic for building update data

**Keep:**

- Authentication check
- Request body parsing
- Socket.IO event emissions (after service call)
- Error handling structure

**Add:**

- Call to `ImagingOrderService.updateImagingOrder()`
- Proper error handling for not found case

## Requirements Validation

- ✅ **Requirement 3.4**: Update imaging order logic identified
- ✅ **Requirement 4.1**: Request schema documented
- ✅ **Requirement 7.1**: Database queries identified for extraction

## Next Steps

1. Get user approval (Task 16.2)
2. Create `ImagingOrderService.updateImagingOrder()` method (Task 16.3)
3. Update API route to use service method (Task 16.4)
4. Provide manual testing instructions (Task 16.5)
