# Task 4.1 Analysis: PATCH /api/lab-orders/[id]/update-tests

## Current Implementation Analysis

### API Route Location

`apps/diagnostic-center/app/api/lab-orders/[id]/update-tests/route.ts`

### HTTP Method

PATCH

### Current Implementation Details

#### Authentication

- Uses `getCurrentUser()` to verify authentication
- Requires `user.tenantId` to be present
- Returns 401 Unauthorized if authentication fails

#### Request Schema

```typescript
{
  tests: Array<{
    testId: string;
    name: string;
    price: number;
  }>;
}
```

**Validation:**

- Checks if `tests` exists
- Checks if `tests` is an array
- Returns 400 "Invalid tests data" if validation fails

#### URL Parameters

- `id`: Lab order ID (from URL path)

#### Current Database Operations

The route performs the following database operations directly:

1. **Fetch Lab Order** (with tenant verification):

   ```typescript
   const labOrder = await db.labOrder.findFirst({
     where: { id, tenantId },
     include: { items: true },
   });
   ```

   - Returns 404 "Lab order not found" if not found

2. **Delete Existing Items**:

   ```typescript
   await db.labOrderItem.deleteMany({
     where: { orderId: id },
   });
   ```

3. **Create New Items** (using Promise.all):

   ```typescript
   const newItems = await Promise.all(
     tests.map(async (test: any) => {
       return db.labOrderItem.create({
         data: {
           orderId: id,
           itemType: "test",
           testId: test.testId,
           name: test.name,
           price: test.price,
         },
       });
     }),
   );
   ```

4. **Update Total Amount**:

   ```typescript
   const totalAmount = tests.reduce(
     (sum: number, test: any) => sum + test.price,
     0,
   );
   await db.labOrder.update({
     where: { id },
     data: {
       totalAmount,
       netAmount: totalAmount,
     },
   });
   ```

5. **Fetch Updated Order**:
   ```typescript
   const updatedOrder = await db.labOrder.findFirst({
     where: { id },
     include: {
       items: {
         include: {
           test: true,
         },
       },
     },
   });
   ```

#### Response Schema

Returns the complete updated lab order with:

- All lab order fields
- `items` array with nested `test` data

#### Status Codes

- **200**: Success - returns updated order
- **400**: Invalid tests data (not array or missing)
- **401**: Unauthorized (no user or tenantId)
- **404**: Lab order not found
- **500**: Server error with error message

#### Error Handling

- Catches all errors in try-catch
- Logs error to console: `"Error updating lab order tests:"`
- Returns error message in response body with 500 status

### Issues Identified

1. **No Transaction Usage**: Multiple database operations are not wrapped in a transaction, which could lead to inconsistent state if any operation fails
2. **Raw Database Queries**: All Prisma operations are directly in the API route
3. **Incorrect GST Calculation**: The current implementation only updates `totalAmount` and `netAmount` with the same value, but doesn't calculate GST. GST should be calculated based on each test's individual `gstRate` field from the LabTest table (not a fixed 5%)
4. **Incomplete Tenant Isolation**: The delete operation doesn't verify tenant ownership before deletion
5. **Template Non-Compliance**: Doesn't follow api-template.ts structure
6. **No Rate Limiting**: Not exported with rate limiting wrapper

### Prisma Schema Fields Used

From `packages/database/prisma/diagnostic/schema.prisma`:

**LabOrder model:**

- `id` (String, primary key)
- `tenantId` (String)
- `totalAmount` (Float)
- `netAmount` (Float)
- `gstAmount` (Float) - **NOT currently updated but should be**
- `items` (relation to LabOrderItem[])

**LabOrderItem model:**

- `id` (String, primary key)
- `orderId` (String, foreign key)
- `itemType` (String) - "test" or "package"
- `testId` (String, optional)
- `name` (String)
- `price` (Float)
- `order` (relation to LabOrder)
- `test` (relation to LabTest, optional)

### Business Logic to Extract

1. **Validation Logic**:
   - Verify tests array is valid
   - Verify lab order exists and belongs to tenant
   - Verify all test IDs exist in the system

2. **Update Logic**:
   - Delete all existing items for the order
   - Create new items from the tests array
   - Fetch test details to get individual GST rates
   - Calculate total amount from test prices
   - Calculate GST amount using each test's individual GST rate: Σ(test.price \* test.gstRate / 100)
   - Calculate net amount (total + GST)
   - Update lab order with new amounts

3. **Transaction Logic**:
   - All operations should be atomic (wrapped in transaction)

### Pages/Components Impacted

Based on the route path and functionality:

- **Lab Order Management Page**: Where users can edit tests for an order
- **Lab Order Details Page**: May have an "Edit Tests" button
- **Lab Order Test Management Component**: Likely a modal or form for updating tests

### Refactoring Plan

1. **Create Service Method**: `LabOrderService.updateLabOrderTests()`
   - Accept: `tenantId`, `orderId`, `tests` array
   - Verify tenant ownership
   - Use transaction for all operations
   - Calculate totals including GST
   - Return updated order with items

2. **Update API Route**:
   - Follow api-template.ts structure
   - Remove all Prisma client calls
   - Call service method
   - Add proper validation schemas
   - Add rate limiting
   - Maintain exact response format

3. **Preserve Behavior**:
   - Same request/response schemas
   - Same status codes
   - Same error messages
   - Same validation rules

## Requirements Validated

- **Requirement 1.3**: Lab order test update logic will be moved to service
- **Requirement 4.1**: Request schema and validation documented
- **Requirement 7.1**: Database queries identified for extraction
