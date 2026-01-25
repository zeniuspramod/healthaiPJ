# Task 17.1 Analysis: DELETE /api/imaging-orders/[id]

## Current Implementation Status

**Finding**: There is NO existing DELETE endpoint for imaging orders.

### Current State

- The route file `apps/diagnostic-center/app/api/imaging-orders/[id]/route.ts` only contains:
  - GET handler (retrieves single imaging order)
  - PATCH handler (updates imaging order status and report data)
- No DELETE or cancel functionality exists

### Comparison with Lab Orders Pattern

Lab orders have a dedicated cancel route at `/api/lab-orders/[id]/cancel/route.ts` with:

- **POST handler**: Soft delete (sets status to "cancelled")
- **DELETE handler**: Hard delete (permanently removes order and related records)

The lab order DELETE handler:

1. Authenticates user and validates tenant context
2. Calls `LabOrderService.deleteLabOrder(tenantId, id)`
3. Returns success response or appropriate error
4. Only allows deletion of orders with status "pending" or "collected"
5. Deletes all related records in a transaction

## Database Schema Analysis

From `packages/database/prisma/diagnostic/schema.prisma`:

```prisma
model ImagingOrder {
  id          String @id @default(cuid())
  tenantId    String
  orderNumber String @unique

  // Patient
  patientId String

  // Service
  serviceId   String
  serviceName String
  category    String // "sonography", "xray"

  // Clinical
  clinicalIndication  String  @db.Text
  referringProviderId String?

  // Scheduling
  appointmentId String?
  scheduledDate DateTime?

  // Processing
  status   String // "scheduled", "in_progress", "completed", "cancelled"
  priority String @default("routine")

  // Results
  findings      String?   @db.Text
  impression    String?   @db.Text
  radiologistId String?
  reportedAt    DateTime?

  // Images
  dicomUrl     String?
  imageUrls    Json? // Array of image URLs
  reportPdfUrl String?

  // Billing
  amount        Float
  paymentStatus String

  // Queue Management
  queueToken String?
  queueDate  DateTime?

  // Workflow Timestamps
  checkedInAt        DateTime?
  queueJoinedAt      DateTime?
  imagingStartedAt   DateTime?
  imagingCompletedAt DateTime?
  reportStartedAt    DateTime?

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // Relations
  patient           Patient               @relation(fields: [patientId], references: [id])
  service           ImagingService        @relation(fields: [serviceId], references: [id])
  referringProvider ReferringProvider?    @relation(fields: [referringProviderId], references: [id])
  items             ImagingOrderItem[]
  history           ImagingOrderHistory[]
}
```

### Related Records to Consider

- **ImagingOrderItem[]**: Items associated with the order
- **ImagingOrderHistory[]**: History records for the order
- **Appointment**: May reference this imaging order (appointmentId field)
- **Payment**: Payment records linked to the order via orderId field

## ImagingOrderService Analysis

Current methods in `packages/services/src/diagnostic/imaging-order-service.ts`:

- ✅ `createOrder()` / `createImagingOrder()`
- ✅ `getImagingOrders()` - list with filtering
- ✅ `getImagingOrderById()` - single order retrieval
- ✅ `updateImagingOrder()` - update status and report data
- ✅ `updateOrderStatus()` - update status only
- ✅ Various helper methods (getOrdersByPatient, getOrdersByStatus, etc.)

**Missing**:

- ❌ `cancelImagingOrder()` - soft delete (set status to "cancelled")
- ❌ `deleteImagingOrder()` - hard delete (permanently remove order)

## Proposed Implementation

### Route Structure

Create: `apps/diagnostic-center/app/api/imaging-orders/[id]/cancel/route.ts`

Following the lab orders pattern, implement:

1. **POST handler**: Soft delete (cancel) - sets status to "cancelled"
2. **DELETE handler**: Hard delete - permanently removes order and related records

### Service Methods to Create

#### 1. `ImagingOrderService.cancelImagingOrder()`

- Accept tenant context and order ID
- Verify tenant ownership
- Check if order can be cancelled (business rules)
- Set status to "cancelled"
- **Update related Payment records**: Set paymentStatus to "refunded" or "cancelled"
- Return cancelled order

#### 2. `ImagingOrderService.deleteImagingOrder()` (Optional for hard delete)

- Accept tenant context and order ID
- Verify tenant ownership
- Check if order can be deleted (e.g., only "scheduled" or "pending" status)
- Use transaction to delete:
  - **Payment records** (where orderId matches)
  - ImagingOrderHistory records
  - ImagingOrderItem records
  - ImagingOrder record
- Return success message

## Business Logic Considerations

### Cancellation Rules (Soft Delete)

- Should allow cancellation of orders in most statuses
- May want to prevent cancellation of "completed" orders
- Sets status to "cancelled" but preserves all data
- **Payment Handling**: Update payment status to "cancelled" or "refunded" for associated payments

### Deletion Rules (Hard Delete)

- Should only allow deletion of orders that haven't been processed
- Suggested allowed statuses: "scheduled", "pending"
- Should NOT allow deletion of:
  - "in_progress" orders
  - "completed" orders
  - Orders with uploaded reports
- **Payment Handling**: Delete all associated payment records in the transaction

### Transaction Requirements

For hard delete, use transaction to ensure atomicity:

1. Delete Payment records (where orderId matches)
2. Delete ImagingOrderHistory records
3. Delete ImagingOrderItem records
4. Delete ImagingOrder record

For soft delete (cancel), use transaction if updating payments:

1. Update ImagingOrder status to "cancelled"
2. Update Payment records to set paymentStatus to "cancelled" or "refunded"

## API Contract Design

### POST /api/imaging-orders/[id]/cancel (Soft Delete)

**Request:**

- Method: POST
- Params: `id` (imaging order ID)
- Body: None

**Response:**

- 200: `{ success: true, order: ImagingOrder }`
- 400: Cannot cancel order in current status
- 401: Unauthorized
- 404: Imaging order not found
- 500: Internal server error

### DELETE /api/imaging-orders/[id]/cancel (Hard Delete)

**Request:**

- Method: DELETE
- Params: `id` (imaging order ID)
- Body: None

**Response:**

- 200: `{ success: true, message: "Imaging order deleted successfully" }`
- 400: Can only delete scheduled/pending orders
- 401: Unauthorized
- 404: Imaging order not found
- 500: Internal server error

## Template Compliance

### API Route Template (api-template.ts)

- ✅ Section 1: Type Definitions (RouteContext)
- ✅ Section 2: Handler Functions (5 steps each)
  - Step 1: Authentication
  - Step 2: Extract and Validate Input
  - Step 3: Call Service Layer (NO raw DB queries)
  - Step 4: Return Response
  - Step 5: Error Handling
- ✅ Section 3: Exports with Rate Limiting

### Service Method Template (service-template.ts)

- ✅ JSDoc comments with description, params, returns
- ✅ Business Logic section
- ✅ Validations section
- ✅ Side Effects section
- ✅ Tenant context usage
- ✅ Transaction usage for multi-step operations
- ✅ Error handling with typed errors

## Impacted Pages/Components

Based on the codebase structure:

1. **Imaging Orders List Page**: May have delete/cancel buttons
2. **Imaging Order Details Page**: May have cancel/delete actions
3. **Imaging Queue Management**: May need to handle cancelled orders
4. **Dashboard**: May display imaging order statistics

### UI Updates Required

#### Imaging Work Queue Component (`apps/diagnostic-center/components/imaging/imaging-work-queue.tsx`)

**Current Actions Column**: Shows Start/Complete/Upload buttons based on status

**Required Updates**:

1. Add Cancel icon button (X or Ban icon) for orders with status "scheduled" or "in_progress"
2. Add Delete icon button (Trash icon) for orders with status "scheduled" only
3. Update the Actions column to include these new buttons:

```tsx
<TableCell className="text-right">
  <div className="flex gap-2 justify-end">
    {/* Existing action buttons */}
    {activeTab === "imaging" ? (
      item.status === "in_progress" ? (
        <>
          <Button
            size="sm"
            className="gap-2 bg-green-600 hover:bg-green-700"
            onClick={() => handleUpdateStatus(item.id, "completed")}
          >
            Complete <CheckCircle className="h-3 w-3" />
          </Button>
          {/* NEW: Cancel button */}
          <Button
            size="sm"
            variant="destructive"
            className="gap-2"
            onClick={() => handleCancelOrder(item.id)}
          >
            <Ban className="h-3 w-3" />
          </Button>
        </>
      ) : (
        <>
          <Button
            size="sm"
            className="gap-2 bg-purple-600 hover:bg-purple-700"
            onClick={() => handleUpdateStatus(item.id, "in_progress")}
          >
            Start <Play className="h-3 w-3" />
          </Button>
          {/* NEW: Cancel and Delete buttons */}
          <Button
            size="sm"
            variant="outline"
            className="gap-2"
            onClick={() => handleCancelOrder(item.id)}
          >
            <Ban className="h-3 w-3" />
          </Button>
          <Button
            size="sm"
            variant="destructive"
            className="gap-2"
            onClick={() => handleDeleteOrder(item.id)}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </>
      )
    ) : (
      <Button
        size="sm"
        className="gap-2 bg-blue-600 hover:bg-blue-700"
        onClick={() => handleUploadReport(item.id)}
      >
        Upload <FileText className="h-3 w-3" />
      </Button>
    )}
  </div>
</TableCell>
```

**New Handler Functions**:

```tsx
const handleCancelOrder = async (orderId: string) => {
  if (!confirm("Are you sure you want to cancel this imaging order?")) return;

  try {
    const res = await fetch(`/api/imaging-orders/${orderId}/cancel`, {
      method: "POST",
    });

    if (res.ok) {
      fetchQueue(); // Refresh the queue
    } else {
      const error = await res.json();
      alert(`Failed to cancel order: ${error.error}`);
    }
  } catch (error) {
    console.error("Error cancelling order:", error);
    alert("Failed to cancel order");
  }
};

const handleDeleteOrder = async (orderId: string) => {
  if (
    !confirm(
      "Are you sure you want to permanently delete this imaging order? This action cannot be undone.",
    )
  )
    return;

  try {
    const res = await fetch(`/api/imaging-orders/${orderId}/cancel`, {
      method: "DELETE",
    });

    if (res.ok) {
      fetchQueue(); // Refresh the queue
    } else {
      const error = await res.json();
      alert(`Failed to delete order: ${error.error}`);
    }
  } catch (error) {
    console.error("Error deleting order:", error);
    alert("Failed to delete order");
  }
};
```

**Import Updates**:

```tsx
import { Ban, Trash2 } from "lucide-react";
```

## Requirements Mapping

- **Requirement 3.5**: Refactor DELETE /api/imaging-orders/[id] - move cancellation logic to service
- **Requirement 3.7**: Use transactions for multi-step operations
- **Requirement 3.8**: Use ONLY fields from Prisma schema
- **Requirement 3.9**: Maintain tenant isolation
- **Requirement 7.1**: Eliminate raw DB queries from API routes

## Next Steps

1. Present this analysis to user for approval (Task 17.2)
2. Create `ImagingOrderService.cancelImagingOrder()` method (Task 17.3)
3. Optionally create `ImagingOrderService.deleteImagingOrder()` for hard delete
4. Create new route file `/api/imaging-orders/[id]/cancel/route.ts` (Task 17.4)
5. Implement POST and DELETE handlers following template
6. Provide manual testing instructions (Task 17.5)
