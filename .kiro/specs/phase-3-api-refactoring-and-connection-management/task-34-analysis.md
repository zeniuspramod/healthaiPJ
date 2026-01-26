# Task 34 Analysis: Refactor POST /api/queue/collect

## Current Implementation Analysis

### API Route: `apps/diagnostic-center/app/api/queue/collect/route.ts`

**HTTP Method:** POST

**Authentication:** Required (checks for user and tenantId)

**Request Schema:**

```typescript
{
  queueId: string;        // Required - The lab order ID
  sampleDetails?: any;    // Optional - Currently not used in implementation
}
```

**Validation:**

- Checks if user is authenticated
- Validates queueId is provided
- Returns 400 if queueId is missing
- Returns 401 if user is not authenticated

**Current Database Operations:**

1. Gets tenant context via `getDiagnosticTenantContext(user.tenantId)`
2. Updates LabOrder with:
   - Sets status to "collected"
   - Sets sampleCollectedAt to current timestamp
   - Filters by id (queueId) and tenantId for tenant isolation

**Response Schema:**

Success (200):

```typescript
{
  success: true;
  message: "Sample collected successfully";
}
```

Error Responses:

- 401: "Unauthorized" (no user or tenantId)
- 400: "Queue ID is required" (missing queueId)
- 500: error.message (database or other errors)

**Business Logic:**

- Updates lab order status from any status to "collected"
- Records the timestamp when sample was collected
- Maintains tenant isolation by filtering on tenantId
- No transaction used (single update operation)

## Database Queries to Extract

### Query 1: Update Lab Order Status

```typescript
await db.labOrder.update({
  where: {
    id: queueId,
    tenantId: user.tenantId,
  },
  data: {
    status: "collected",
    sampleCollectedAt: new Date(),
  },
});
```

**Purpose:** Mark lab order as collected and record collection timestamp

**Fields Used (verified in Prisma schema):**

- ✅ id (String, primary key)
- ✅ tenantId (String, indexed)
- ✅ status (String - valid values include "collected")
- ✅ sampleCollectedAt (DateTime?, nullable)

All fields exist in the LabOrder model in the diagnostic schema.

## Service Method Design

### Method Signature

```typescript
static async collectSample(
  tenantContext: TenantContext,
  queueId: string,
  sampleDetails?: any
): Promise<{ success: boolean; message: string }>
```

### Implementation Plan

1. Get Prisma client from tenant context
2. Validate queueId is provided
3. Update lab order with collected status and timestamp
4. Verify tenant ownership (implicit in where clause)
5. Return success response

### Transaction Requirement

**No transaction needed** - This is a single update operation. The task description mentions "Use transaction for sample collection with queue status update", but the current implementation only updates the LabOrder status. If additional operations are needed (like creating sample tracking records), a transaction would be appropriate.

However, based on the current implementation, we'll keep it as a single update operation to maintain exact behavior preservation.

## Impacted Pages

- Sample collection interface (queue management)
- Lab order processing workflow
- Queue dashboard

## API Contract Preservation Checklist

- ✅ Request schema: { queueId: string, sampleDetails?: any }
- ✅ Response schema: { success: boolean, message: string }
- ✅ Status codes: 200 (success), 400 (bad request), 401 (unauthorized), 500 (error)
- ✅ Error messages: Preserve exact error message formats
- ✅ Validation: queueId required
- ✅ Authentication: User and tenantId required
- ✅ Tenant isolation: Filter by tenantId

## Notes

- The sampleDetails parameter is accepted but not currently used in the implementation
- We'll preserve this parameter in the service method for future extensibility
- The current implementation doesn't use a transaction, so we'll maintain that behavior
- The status is hardcoded to "collected" - no validation of current status
