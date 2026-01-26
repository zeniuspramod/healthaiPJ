# Task 16 Analysis: Refactor PUT /api/lab-tests/[id]

## Current Implementation Analysis

### API Route Location

`apps/diagnostic-center/app/api/lab-tests/[id]/route.ts`

### Current Behavior

**HTTP Method**: PUT

**Authentication**: Required (getCurrentUser)

**Authorization**: Authenticated users with valid tenantId

**Request Parameters**:

- Path parameter: `id` (lab test ID)

**Request Body Schema**:

```typescript
{
  code: string
  name: string
  category: string
  subCategory?: string | null
  mrp: number
  b2bPrice?: number | null
  homeCollectionCharge?: number
  sampleType: string
  sampleVolume?: string | null
  container?: string | null
  turnaroundTime?: number
  methodology?: string | null
  equipmentId?: string | null
  normalRangeMale?: string | null
  normalRangeFemale?: string | null
  normalRangeChild?: string | null
  unit?: string | null
  criticalValueMin?: number | null
  criticalValueMax?: number | null
  nablAccredited?: boolean
  capAccredited?: boolean
  ayushmanEligible?: boolean
  gstRate?: number
  hsnCode?: string | null
  requiresFasting?: boolean
  requiresConsent?: boolean
  instructions?: string | null
  isActive?: boolean
}
```

**Response Schemas**:

- 200 OK: Updated lab test object
- 401 Unauthorized: `{ error: "Unauthorized" }`
- 500 Internal Server Error: `{ error: string }`

**Current Database Operations**:

1. Calls `getDiagnosticTenantContext(user.tenantId)` to get tenant-specific database client
2. Executes `db.labTest.update()` with the provided data
3. Returns the updated lab test

**Default Values Applied**:

- `subCategory`: null if not provided
- `b2bPrice`: null if not provided
- `homeCollectionCharge`: 0 if not provided
- `turnaroundTime`: 24 if not provided
- `methodology`: null if not provided
- `equipmentId`: null if not provided
- `normalRangeMale`: null if not provided
- `normalRangeFemale`: null if not provided
- `normalRangeChild`: null if not provided
- `unit`: null if not provided
- `criticalValueMin`: null if not provided
- `criticalValueMax`: null if not provided
- `nablAccredited`: false if not provided
- `capAccredited`: false if not provided
- `ayushmanEligible`: false if not provided
- `gstRate`: 5 if not provided
- `hsnCode`: null if not provided
- `requiresFasting`: false if not provided
- `requiresConsent`: false if not provided
- `instructions`: null if not provided
- `isActive`: true if not provided (using ?? operator)

**Error Handling**:

- Catches all errors and returns 500 with error message
- Logs errors to console

## Database Queries to Extract

The following raw database query needs to be moved to the service layer:

```typescript
const test = await db.labTest.update({
  where: { id },
  data: {
    code,
    name,
    category,
    subCategory: subCategory || null,
    mrp,
    b2bPrice: b2bPrice || null,
    homeCollectionCharge: homeCollectionCharge || 0,
    sampleType,
    sampleVolume: sampleVolume || null,
    container: container || null,
    turnaroundTime: turnaroundTime || 24,
    methodology: methodology || null,
    equipmentId: equipmentId || null,
    normalRangeMale: normalRangeMale || null,
    normalRangeFemale: normalRangeFemale || null,
    normalRangeChild: normalRangeChild || null,
    unit: unit || null,
    criticalValueMin: criticalValueMin || null,
    criticalValueMax: criticalValueMax || null,
    nablAccredited: nablAccredited || false,
    capAccredited: capAccredited || false,
    ayushmanEligible: ayushmanEligible || false,
    gstRate: gstRate || 5,
    hsnCode: hsnCode || null,
    requiresFasting: requiresFasting || false,
    requiresConsent: requiresConsent || false,
    instructions: instructions || null,
    isActive: isActive ?? true,
  },
});
```

## Prisma Schema Verification

All fields used in the update operation exist in the LabTest model:

- ✅ id (String, @id)
- ✅ code (String, @unique)
- ✅ name (String)
- ✅ category (String)
- ✅ subCategory (String?)
- ✅ mrp (Float)
- ✅ b2bPrice (Float?)
- ✅ homeCollectionCharge (Float, @default(0))
- ✅ sampleType (String)
- ✅ sampleVolume (String?)
- ✅ container (String?)
- ✅ turnaroundTime (Int)
- ✅ methodology (String?)
- ✅ equipmentId (String?)
- ✅ normalRangeMale (String?)
- ✅ normalRangeFemale (String?)
- ✅ normalRangeChild (String?)
- ✅ unit (String?)
- ✅ criticalValueMin (Float?)
- ✅ criticalValueMax (Float?)
- ✅ nablAccredited (Boolean, @default(false))
- ✅ capAccredited (Boolean, @default(false))
- ✅ ayushmanEligible (Boolean, @default(false))
- ✅ gstRate (Float, @default(5.0))
- ✅ hsnCode (String?)
- ✅ requiresFasting (Boolean, @default(false))
- ✅ requiresConsent (Boolean, @default(false))
- ✅ instructions (String?, @db.Text)
- ✅ isActive (Boolean, @default(true))

## Refactoring Plan

### Service Method to Create

`LabTestService.updateLabTest(tenantId: string, id: string, data: UpdateLabTestData): Promise<LabTest>`

**Responsibilities**:

1. Get tenant context and Prisma client
2. Verify the lab test exists and belongs to the tenant
3. Apply default values to optional fields
4. Execute the update operation
5. Return the updated lab test

**Tenant Isolation**:

- The update operation will verify tenant ownership by checking if the lab test exists for the given tenant
- If not found, throw NotFoundError

**Transaction Usage**:

- No transaction needed as this is a single update operation
- No related records are being updated

### API Route Changes

1. Remove `getDiagnosticTenantContext` import and call
2. Remove raw Prisma database query
3. Call `LabTestService.updateLabTest(user.tenantId, id, body)`
4. Maintain exact request/response schemas
5. Maintain exact error handling behavior

## Validation Requirements

**Input Validation** (to be added in service method):

- Verify required fields are present (code, name, category, mrp, sampleType)
- Verify numeric fields are valid numbers
- Verify boolean fields are valid booleans

**Business Rules**:

- Lab test must exist
- Lab test must belong to the tenant
- Code must be unique (handled by database constraint)

## Impacted Pages

Based on the API endpoint, the following pages are likely impacted:

- Lab tests settings/management page (where tests can be edited)
- Lab test detail/edit form

## Requirements Mapping

- **Requirement 2.4**: Move lab test update logic to LabTestService
- **Requirement 2.6**: Use transaction if updating related records (N/A - single update)
- **Requirement 2.7**: Support all existing query parameters without behavior changes
- **Requirement 2.8**: Use database transactions for multi-step changes (N/A - single update)
- **Requirement 6.1**: Preserve exact request schema
- **Requirement 8.1**: Move all database queries to service methods
- **Requirement 13.4**: Verify tenant ownership before update
- **Requirement 14.1**: Use ONLY fields from Prisma schema
- **Requirement 15.5**: Use transactions for multi-step operations (N/A - single update)
