# Task 14 Analysis: Refactor GET /api/lab-tests/[id]

## Current Implementation Status

**IMPORTANT**: The GET method for `/api/lab-tests/[id]` does NOT currently exist in the diagnostic-center app.

The file `apps/diagnostic-center/app/api/lab-tests/[id]/route.ts` currently only contains:

- PUT method (update lab test)
- DELETE method (delete lab test)

However, there IS a GET method in the tenant app at `apps/tenant/app/api/laboratory/tests/[id]/route.ts` that we can use as a reference for the expected behavior.

## Expected Behavior (Based on Tenant App Pattern)

### Request Format

```
GET /api/lab-tests/[id]
Headers:
  - Authorization: Bearer token (or session-based auth)
```

### Response Schema

**Success (200 OK)**:

```json
{
  "id": "string",
  "tenantId": "string",
  "code": "string",
  "name": "string",
  "category": "string",
  "subCategory": "string | null",
  "mrp": "number",
  "b2bPrice": "number | null",
  "homeCollectionCharge": "number",
  "sampleType": "string",
  "sampleVolume": "string | null",
  "container": "string | null",
  "turnaroundTime": "number",
  "methodology": "string | null",
  "equipmentId": "string | null",
  "normalRangeMale": "string | null",
  "normalRangeFemale": "string | null",
  "normalRangeChild": "string | null",
  "unit": "string | null",
  "criticalValueMin": "number | null",
  "criticalValueMax": "number | null",
  "nablAccredited": "boolean",
  "nablScopeNumber": "string | null",
  "capAccredited": "boolean",
  "ayushmanEligible": "boolean",
  "gstRate": "number",
  "hsnCode": "string | null",
  "requiresFasting": "boolean",
  "fastingHours": "number | null",
  "morningOnly": "boolean",
  "requiresConsent": "boolean",
  "isActive": "boolean",
  "testingDuration": "number",
  "capacityWeight": "number",
  "instructions": "string | null",
  "createdAt": "string (ISO date)",
  "updatedAt": "string (ISO date)"
}
```

**Error Responses**:

- 401 Unauthorized: Missing or invalid authentication
- 404 Not Found: Lab test with given ID not found or doesn't belong to tenant
- 500 Internal Server Error: Database or server error

## Database Queries to Extract

Based on the tenant app pattern and diagnostic-center schema:

```typescript
const test = await db.labTest.findUnique({
  where: {
    id: params.id,
    tenantId: user.tenantId,
  },
});
```

This query:

1. Retrieves a single lab test by ID
2. Ensures tenant isolation by filtering on tenantId
3. Returns null if not found

## Prisma Schema Fields (Diagnostic Client)

From `packages/database/src/generated/diagnostic-client/schema.prisma`:

```prisma
model LabTest {
  id       String @id @default(cuid())
  tenantId String

  code        String  @unique
  name        String
  category    String
  subCategory String?

  // Pricing
  mrp                  Float
  b2bPrice             Float?
  homeCollectionCharge Float  @default(0)

  // Technical
  sampleType     String
  sampleVolume   String?
  container      String?
  turnaroundTime Int
  methodology    String?

  // Clinical
  normalRangeMale   String?
  normalRangeFemale String?
  normalRangeChild  String?
  unit              String?
  criticalValueMin  Float?
  criticalValueMax  Float?

  // Compliance
  nablAccredited   Boolean @default(false)
  nablScopeNumber  String?
  capAccredited    Boolean @default(false)
  ayushmanEligible Boolean @default(false)

  // Billing
  gstRate Float   @default(5.0)
  hsnCode String?

  // Flags
  requiresFasting Boolean @default(false)
  fastingHours    Int?
  morningOnly     Boolean @default(false)
  requiresConsent Boolean @default(false)
  isActive        Boolean @default(true)

  // Scheduling
  testingDuration Int @default(10)
  capacityWeight  Int @default(1)

  // Equipment
  equipmentId String?

  instructions String? @db.Text

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // Relations
  equipment  Equipment?
  packages   TestPackageItem[]
  qcRecords  QualityControl[]
  orderItems LabOrderItem[]
  parameters TestParameter[]
}
```

## Implementation Plan

### Service Method: `LabTestService.getLabTestById()`

**Location**: `packages/services/src/diagnostic/lab-test-service.ts`

**Method Signature**:

```typescript
static async getLabTestById(
  tenantId: string,
  testId: string
): Promise<LabTest | null>
```

**Logic**:

1. Get tenant context with Prisma client
2. Query lab test by ID with tenant filtering
3. Return test or null if not found

### API Route: `GET /api/lab-tests/[id]`

**Location**: `apps/diagnostic-center/app/api/lab-tests/[id]/route.ts`

**Logic**:

1. Extract and validate ID parameter from route params
2. Get current user and verify authentication
3. Call `LabTestService.getLabTestById()`
4. Return 404 if test not found
5. Return test data if found

## Status Codes

- **200 OK**: Lab test found and returned
- **401 Unauthorized**: User not authenticated
- **404 Not Found**: Lab test not found or doesn't belong to tenant
- **500 Internal Server Error**: Database or server error

## Tenant Isolation

The implementation MUST ensure:

1. User is authenticated and has a tenantId
2. Service method filters by tenantId
3. Only tests belonging to the user's tenant are returned
4. Attempting to access another tenant's test returns 404

## Requirements Validation

- **Requirement 2.2**: Move single lab test retrieval logic to LabTestService ✓
- **Requirement 6.1**: Preserve exact request schema ✓
- **Requirement 6.2**: Preserve exact response schema ✓
- **Requirement 2.7**: Use ONLY fields from Prisma schema ✓
- **Requirement 2.8**: Use database transactions for multi-step changes (N/A - single query)
- **Requirement 13.1**: Retrieve tenant context using getDiagnosticTenantContext ✓
- **Requirement 14.1**: Use ONLY fields defined in Prisma schema ✓
