# Task 5 Analysis: DELETE /api/lab-orders/[id]

## Current Implementation Analysis

### API Route Location

`apps/diagnostic-center/app/api/lab-orders/[id]/cancel/route.ts`

### Current Behavior

The DELETE endpoint performs a **hard delete** of lab orders with the following logic:

#### Authentication & Authorization

- Requires authenticated user with `tenantId`
- Returns 401 Unauthorized if user is not authenticated or lacks tenantId

#### Validation Logic

1. **Existence Check**: Verifies lab order exists and belongs to tenant
   - Query: `db.labOrder.findFirst({ where: { id, tenantId } })`
   - Returns 404 "Lab order not found" if not found

2. **Status Validation**: Only allows deletion of specific statuses
   - Allowed statuses: `"pending"` or `"collected"`
   - Returns 400 with message: "Can only delete pending or collected orders. Use cancel for other statuses."
   - This is a safety check to prevent deletion of orders in active processing

#### Deletion Logic (Cascading Deletes)

The endpoint performs **manual cascading deletes** in the correct order to respect foreign key constraints:

1. Delete `LabOrderItem` records: `db.labOrderItem.deleteMany({ where: { orderId: id } })`
2. Delete `SampleTracking` records: `db.sampleTracking.deleteMany({ where: { orderId: id } })`
3. Delete `LabResult` records: `db.labResult.deleteMany({ where: { orderId: id } })`
4. Delete `LabOrder` record: `db.labOrder.delete({ where: { id } })`

**CRITICAL ISSUE**: The deletions are NOT wrapped in a transaction, which could lead to partial deletions if any step fails.

**MISSING**: Payment records are NOT being deleted! The Payment model has an `orderId` field that references LabOrder, but the current implementation doesn't delete associated payments.

#### Response Format

**Success (200)**:

```json
{
  "success": true,
  "message": "Lab order deleted successfully"
}
```

**Error Responses**:

- 401: "Unauthorized" (plain text)
- 404: "Lab order not found" (plain text)
- 400: "Can only delete pending or collected orders. Use cancel for other statuses." (plain text)
- 500: error.message (plain text)

### Database Queries to Extract

1. **Existence & Ownership Check**:

   ```typescript
   const order = await db.labOrder.findFirst({
     where: { id, tenantId },
   });
   ```

2. **Cascading Deletes** (MISSING PAYMENTS):
   ```typescript
   await db.labOrderItem.deleteMany({ where: { orderId: id } });
   await db.sampleTracking.deleteMany({ where: { orderId: id } });
   await db.labResult.deleteMany({ where: { orderId: id } });
   // MISSING: await db.payment.deleteMany({ where: { orderId: id } });
   await db.labOrder.delete({ where: { id } });
   ```

### Prisma Schema Verification

From `packages/database/prisma/diagnostic/schema.prisma`:

**LabOrder Model** (lines 781-859):

- `id`: String (primary key)
- `tenantId`: String (indexed)
- `status`: String (indexed)
- Relations:
  - `items`: LabOrderItem[] (one-to-many)
  - `samples`: SampleTracking[] (one-to-many)
  - `results`: LabResult[] (one-to-many)

**LabOrderItem Model** (lines 860+):

- `orderId`: String (foreign key to LabOrder)
- Relation: `order` with `onDelete: Cascade`

**SampleTracking Model**:

- `orderId`: String (foreign key to LabOrder)

**LabResult Model**:

- `orderId`: String (foreign key to LabOrder)

**Payment Model** (lines 1358-1400):

- `orderId`: String (optional foreign key to LabOrder)
- `tenantId`: String (indexed)
- `paymentStatus`: PaymentStatus enum
- Note: Payment can be associated with either orderId OR appointmentId

### Key Observations

1. **Hard Delete vs Soft Delete**: The endpoint performs a hard delete (permanent removal) rather than a soft delete (status change to "cancelled"). There's a separate POST endpoint for cancellation that sets status to "cancelled".

2. **Transaction Safety**: Current implementation does NOT use a transaction, which is risky for multi-step deletions.

3. **Status Restrictions**: Only "pending" and "collected" orders can be deleted. Other statuses must use the cancel endpoint.

4. **Manual Cascade**: The code manually deletes related records instead of relying on Prisma's cascade delete configuration.

5. **Error Handling**: Uses plain text responses instead of JSON error objects.

6. **CRITICAL BUG**: Payment records are NOT being deleted when a lab order is deleted, which could lead to orphaned payment records in the database.

## Refactoring Plan

### Service Method: `LabOrderService.deleteLabOrder()`

**Method Signature**:

```typescript
static async deleteLabOrder(
  tenantId: string,
  orderId: string
): Promise<{ success: boolean; message: string }>
```

**Business Logic**:

1. Verify lab order exists and belongs to tenant
2. Validate status is "pending" or "collected"
3. Use transaction to delete related records in correct order:
   - Payment records (NEW - fixing missing deletion)
   - LabOrderItem records
   - SampleTracking records
   - LabResult records
   - LabOrder record
4. Return success response

**Error Conditions**:

- Throw error if order not found
- Throw error if status is not "pending" or "collected"
- Transaction ensures atomicity (all-or-nothing)

### API Route Updates

**Changes Required**:

1. Remove all Prisma client calls
2. Call `LabOrderService.deleteLabOrder(tenantId, orderId)`
3. Convert to JSON error responses (currently plain text)
4. Follow api-template.ts structure

**Response Format** (maintain compatibility):

- Success: `{ success: true, message: "Lab order deleted successfully" }`
- Errors: Convert to JSON format with proper status codes

## Impacted Pages

Based on the endpoint path and functionality:

1. **Lab Order Management Page**: Where users can view and delete lab orders
2. **Lab Order Details Page**: May have a delete button
3. **Admin/Management Dashboard**: For order cleanup and management

## Requirements Validation

- **Requirement 1.4**: Move order deletion logic to LabOrderService ✓
- **Requirement 7.1**: Identify database queries to extract ✓
- **Requirement 1.6**: Use transaction for multi-step deletion ✓ (improvement)
- **Requirement 1.7**: Use ONLY fields from Prisma schema ✓
- **Requirement 1.8**: Maintain tenant isolation ✓

## Notes

- The current implementation has a transaction safety issue that will be fixed in the refactoring
- **CRITICAL FIX**: Adding payment deletion that was missing in the original implementation
- The method name should be `deleteLabOrder` (not `cancelLabOrder`) since it performs a hard delete
- The separate POST /cancel endpoint handles soft deletes (status change to "cancelled")
- Need to maintain the status validation logic (only "pending" or "collected" can be deleted)
- Payment records must be deleted BEFORE the lab order to respect foreign key constraints
