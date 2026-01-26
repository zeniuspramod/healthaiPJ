# Task 35 Analysis: Refactor GET /api/imaging-queue

## Current Implementation Analysis

### API Route: `/api/imaging-queue/route.ts`

**Location**: `apps/diagnostic-center/app/api/imaging-queue/route.ts`

**Current Structure**:

- Uses `ImagingOrderService.getActiveQueue(user.tenantId)` from the service layer
- Already follows service layer pattern (no raw DB queries in route)
- Uses rate limiting with `withRateLimit` wrapper
- Returns transformed queue data with specific fields

**Query Parameters**: None (returns all active imaging queue items)

**Response Schema**:

```typescript
{
  queue: Array<{
    id: string;
    token: string; // queueToken or orderNumber
    patientName: string; // firstName + lastName
    timestamp: Date; // createdAt
    status: string; // order status
    services: Array<any>; // items or serviceName
  }>;
}
```

**HTTP Status Codes**:

- 200: Success with queue data
- 401: Unauthorized (no user or tenantId)
- 500: Internal server error

**Business Logic**:

- Retrieves active imaging queue (scheduled and in_progress orders)
- Transforms raw order data to queue display format
- Maps patient name from patient object
- Uses queueToken or orderNumber as token
- Extracts services from items or serviceName

### Service Layer: `ImagingOrderService.getActiveQueue()`

**Location**: `packages/services/src/diagnostic/imaging-order-service.ts`

**Current Implementation**:

```typescript
static async getActiveQueue(tenantId: string) {
  const { db } = await getDiagnosticTenantContext(tenantId);

  return await db.imagingOrder.findMany({
    where: {
      tenantId,
      status: {
        in: ["scheduled", "in_progress"],
      },
    },
    include: {
      items: true,
      patient: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          mrn: true,
          dateOfBirth: true,
          gender: true,
          phone: true,
        },
      },
      referringProvider: {
        select: {
          id: true,
          name: true,
          type: true,
        },
      },
    },
    orderBy: [
      { priority: "desc" }, // urgent first
      { createdAt: "asc" }, // then FIFO
    ],
  });
}
```

**Database Queries**:

- Single query to `imagingOrder` table
- Filters by tenantId and status (scheduled, in_progress)
- Includes patient, items, and referringProvider relations
- Orders by priority (desc) then createdAt (asc)

**Tenant Isolation**: ✅ Uses `getDiagnosticTenantContext` and filters by tenantId

**Connection Management**: ✅ Uses single Prisma client from tenant context

## Refactoring Assessment

### Current State

The API route **already follows the service layer pattern**:

- ✅ No raw database queries in the route
- ✅ Uses `ImagingOrderService.getActiveQueue()` service method
- ✅ Service method uses proper tenant context
- ✅ Service method uses single Prisma client
- ✅ Proper connection management

### Issues Identified

1. **Service Method Location**: The method exists in `ImagingOrderService` but should be in `QueueService` according to the spec
2. **Data Transformation**: The route performs data transformation that should be in the service layer
3. **Template Compliance**: Route doesn't follow api-template.ts structure exactly
4. **Import Organization**: Needs verification of import organization

### Refactoring Strategy

**Option 1: Move method to QueueService** (Recommended per spec)

- Create `QueueService.getImagingQueue()` method
- Move logic from `ImagingOrderService.getActiveQueue()` to new method
- Update route to call `QueueService.getImagingQueue()`
- Keep `ImagingOrderService.getActiveQueue()` for backward compatibility

**Option 2: Keep in ImagingOrderService and update route**

- Keep method in `ImagingOrderService`
- Update route to follow template structure
- Move data transformation to service layer

**Recommendation**: Follow Option 1 to align with spec requirements (Requirement 5.4)

## Database Schema Fields

From Prisma schema (imaging_orders table):

- id
- tenantId
- orderNumber
- queueToken
- queueDate
- patientId
- status (scheduled, in_progress, completed, cancelled)
- priority (routine, urgent, stat)
- createdAt
- serviceName
- items (relation to imaging_order_items)
- patient (relation to patients)
- referringProvider (relation to referring_providers)

All fields used in the current implementation exist in the schema ✅

## Impacted Pages

Based on the route path and functionality:

- **Imaging Queue Dashboard** (`/dashboard/imaging-queue`)
- Any page that displays real-time imaging queue status
- Radiology workflow pages

## Requirements Mapping

- **Requirement 5.4**: Refactor GET /api/imaging-queue to use QueueService
- **Requirement 5.5**: Support all existing filter parameters (none currently)
- **Requirement 5.8**: Use ONLY fields from Prisma schema ✅
- **Requirement 5.9**: Maintain tenant isolation ✅
- **Requirement 6.1**: Preserve exact request schema ✅
- **Requirement 6.2**: Preserve exact response schema ⚠️ (needs verification)
- **Requirement 6.7**: Follow api-template.ts structure ❌
- **Requirement 6.8**: Use NextResponse.json() ✅
- **Requirement 7.1**: Follow template patterns ❌
- **Requirement 7.2**: Follow service-template.ts ⚠️
- **Requirement 13.1**: Use getDiagnosticTenantContext ✅
- **Requirement 14.1**: Use only Prisma schema fields ✅

## Next Steps

1. **Discuss with user** (Task 35.2):
   - Present current state (already uses service layer)
   - Propose moving method to QueueService per spec
   - Confirm approach before implementation

2. **Implementation** (Task 35.3):
   - Create `QueueService.getImagingQueue()` method
   - Move data transformation logic to service
   - Maintain backward compatibility

3. **Update Route** (Task 35.4):
   - Update to follow api-template.ts structure
   - Call `QueueService.getImagingQueue()`
   - Remove data transformation from route

4. **Testing** (Task 35.5):
   - Verify queue data matches previous behavior
   - Test with different order statuses
   - Test with urgent priority orders
   - Test empty queue scenario
