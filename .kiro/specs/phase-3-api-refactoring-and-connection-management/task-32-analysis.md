# Task 32 Analysis: GET /api/queue/active

## Current Implementation Analysis

### API Route Location

`apps/diagnostic-center/app/api/queue/active/route.ts`

### Current Behavior

**Authentication**: Required (uses getCurrentUser)
**Authorization**: Requires valid tenantId

**Request Parameters**: None (no query parameters)

**Response Schema**:

```typescript
{
  queue: QueueItem[],  // Array of active queue items
  stats: {             // Queue statistics
    total: number,
    waiting: number,
    sampling: number,
    processing: number,
    urgent: number
  }
}
```

**QueueItem Structure**:

```typescript
{
  token: string,              // Queue token (e.g., "A001")
  patientId: string,
  patientName: string,        // Full name
  type: "walk-in" | "scheduled" | "home-collection",
  status: "waiting" | "sampling" | "processing" | "billing" | "completed",
  tests: string[],            // Array of test names
  paymentStatus: "paid" | "pending" | "partial",
  priority: "normal" | "urgent",
  timestamp: Date             // Order creation timestamp
}
```

**HTTP Status Codes**:

- 200: Success with queue data
- 401: Unauthorized (no tenantId)
- 500: Internal server error

### Current Service Implementation

The API already uses `QueueService` from `@healthai/services`:

- `QueueService.getActiveQueue(tenantId)` - Returns active queue items
- `QueueService.getQueueStats(tenantId)` - Returns queue statistics

### Service Analysis

**Location**: `packages/services/src/diagnostic/queue-service.ts`

**Current Implementation Status**:
✅ Service class exists
✅ Uses getDiagnosticTenantContext for connection management
✅ Implements getActiveQueue method
✅ Implements getQueueStats method
✅ Proper tenant isolation
✅ Uses single Prisma client from tenant context

**Database Queries**:
The service queries the `LabOrder` model with:

- Filter by tenantId
- Filter by status: ["pending", "collected", "processing"]
- Includes patient and order items
- Orders by createdAt ascending

**Data Transformation**:

- Maps order status to queue status
- Extracts test names from order items
- Formats patient name
- Determines priority from order priority field
- Maps sourceType to queue type

### Template Compliance Check

**API Route Compliance**:
❌ Missing validation schemas section
❌ Missing proper JSDoc comments
❌ Not using withRateLimit wrapper
❌ Error handling doesn't follow template pattern
❌ Missing all 5 required sections from api-template.ts
✅ Uses service layer (no raw DB queries)
✅ Has authentication check

**Service Compliance**:
✅ Uses getDiagnosticTenantContext
✅ Accepts tenantId as first parameter
✅ Proper tenant isolation
✅ Uses single Prisma client from context
✅ Has JSDoc comments
❌ Missing type definitions section
❌ Missing proper interface definitions
❌ Could benefit from better organization per template

### Prisma Schema Fields Used

From `LabOrder` model (diagnostic schema):

- id
- tenantId
- queueToken
- patientId
- status (pending, collected, processing, completed, cancelled)
- priority (routine, urgent, stat)
- sourceType (walk_in, home_collection, hospital_referral, corporate)
- paymentStatus (pending, paid, partial)
- createdAt

From `Patient` model:

- firstName
- lastName

From `LabOrderItem` model:

- test.name (via relation)
- package.name (via relation)

All fields exist in the Prisma schema ✅

## Refactoring Requirements

### What Needs to Change

1. **API Route Structure**:
   - Add validation schemas section (even if empty for GET)
   - Add proper JSDoc documentation
   - Implement withRateLimit wrapper
   - Follow 5-section template structure
   - Improve error handling to match template

2. **Service Structure** (Optional Enhancement):
   - Add type definitions section
   - Add proper interface definitions for filters
   - Better organize per service-template.ts
   - Keep existing functionality intact

### What Must Stay the Same

1. **API Contract**:
   - Response structure must remain identical
   - HTTP status codes must remain the same
   - No query parameters (keep as is)
   - Authentication behavior unchanged

2. **Business Logic**:
   - Queue filtering logic (status: pending, collected, processing)
   - Status mapping logic
   - Priority mapping logic
   - Data transformation logic
   - All existing behavior preserved

3. **Service Methods**:
   - getActiveQueue signature and behavior
   - getQueueStats signature and behavior
   - Connection management pattern (already correct)

## Implementation Plan

### Step 1: Enhance Service (Optional)

- Add type definitions section
- Add QueueFilters interface (for future extensibility)
- Keep all existing methods unchanged
- Maintain backward compatibility

### Step 2: Refactor API Route

- Restructure to follow api-template.ts exactly
- Add all 5 required sections
- Add validation schemas (empty for GET)
- Add proper JSDoc comments
- Implement withRateLimit wrapper
- Improve error handling
- Maintain exact same behavior

### Step 3: Testing

- Test queue retrieval with active orders
- Test with empty queue
- Test authentication failure
- Test with different order statuses
- Verify stats calculation
- Verify response structure unchanged

## Risk Assessment

**Risk Level**: LOW

**Reasons**:

- Service already exists and works correctly
- Service already uses proper connection management
- Only need to improve API route structure
- No business logic changes required
- No database query changes needed

**Mitigation**:

- Preserve exact response structure
- Maintain all existing behavior
- Thorough manual testing
- User approval at each step
