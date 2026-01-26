# Task 15.1: POST /api/lab-tests - Current Implementation Analysis

## API Endpoint

**POST /api/lab-tests**

## Current Implementation Location

`apps/diagnostic-center/app/api/lab-tests/route.ts` (postHandler function)

## Authentication & Authorization

- Requires authenticated user via `getCurrentUser()`
- Requires valid `tenantId` on user object
- Returns 401 if user or tenantId is missing

## Request Schema

### Validation

Uses `CreateLabTestSchema` from `@/lib/validation/schemas`

### Request Body Fields

```typescript
{
  // Required fields
  code: string,              // Unique test code
  name: string,              // Test name
  category: string,          // Biochemistry, Hematology, etc.
  mrp: number,              // Maximum retail price (non-negative)

  // Optional fields
  subCategory?: string | null,
  b2bPrice?: number | null,
  homeCollectionCharge: number (default: 0),
  sampleType?: string | null,
  sampleVolume?: string | null,
  container?: string | null,
  turnaroundTime: number (default: 24),
  methodology?: string | null,
  equipmentId?: string | null,
  normalRangeMale?: string | null,
  normalRangeFemale?: string | null,
  normalRangeChild?: string | null,
  unit?: string | null,
  criticalValueMin?: string | null,
  criticalValueMax?: string | null,
  nablAccredited: boolean (default: false),
  capAccredited: boolean (default: false),
  ayushmanEligible: boolean (default: false),
  gstRate: number (default: 5, range: 0-100),
  hsnCode?: string | null,
  requiresFasting: boolean (default: false),
  fastingHours?: number | null (1-24),
  morningOnly: boolean (default: false),
  requiresConsent: boolean (default: false),
  testingDuration: number (default: 10, range: 1-240),
  capacityWeight: number (default: 1, range: 1-10),
  instructions?: string | null,
  isActive: boolean (default: true)
}
```

## Current Database Operations

### Raw Prisma Queries (TO BE EXTRACTED)

```typescript
// 1. Get tenant context
const { db } = await getDiagnosticTenantContext(user.tenantId);

// 2. Create lab test with equipment relation
const test = await db.labTest.create({
  data: {
    tenantId: user.tenantId,
    ...restData,
    equipment: { connect: { id: equipmentId } }, // if equipmentId provided
  },
});
```

### Special Logic

- Extracts `equipmentId` from request data
- Uses Prisma relation syntax `equipment: { connect: { id: equipmentId } }` if equipmentId is provided
- Automatically associates with tenant via `tenantId: user.tenantId`

## Response Schema

### Success Response (201 Created)

```typescript
{
  id: string,
  tenantId: string,
  code: string,
  name: string,
  category: string,
  subCategory: string | null,
  mrp: number,
  b2bPrice: number | null,
  homeCollectionCharge: number,
  sampleType: string,
  sampleVolume: string | null,
  container: string | null,
  turnaroundTime: number,
  methodology: string | null,
  equipmentId: string | null,
  normalRangeMale: string | null,
  normalRangeFemale: string | null,
  normalRangeChild: string | null,
  unit: string | null,
  criticalValueMin: number | null,
  criticalValueMax: number | null,
  nablAccredited: boolean,
  nablScopeNumber: string | null,
  capAccredited: boolean,
  ayushmanEligible: boolean,
  gstRate: number,
  hsnCode: string | null,
  requiresFasting: boolean,
  fastingHours: number | null,
  morningOnly: boolean,
  requiresConsent: boolean,
  isActive: boolean,
  testingDuration: number,
  capacityWeight: number,
  instructions: string | null,
  createdAt: DateTime,
  updatedAt: DateTime
}
```

### Error Responses

- **400 Bad Request**: Validation error with error message from schema validation
- **401 Unauthorized**: Missing user or tenantId
- **500 Internal Server Error**: Database or server error

## Status Codes

- **201**: Lab test created successfully
- **400**: Invalid request body (validation failed)
- **401**: Unauthorized (no user or tenantId)
- **500**: Server error

## Business Logic to Preserve

1. Validate request body against CreateLabTestSchema
2. Extract equipmentId separately to use Prisma relation syntax
3. Associate lab test with tenant context
4. Use equipment relation if equipmentId is provided
5. Return created lab test with all fields

## Prisma Schema Fields (Verified)

All fields in the request schema match the LabTest model in `packages/database/prisma/diagnostic/schema.prisma`:

- ✅ All required fields present
- ✅ All optional fields present
- ✅ Equipment relation exists
- ✅ Tenant isolation via tenantId

## Rate Limiting

- Uses `withRateLimit` wrapper with `RateLimitPresets.userManagement`

## Impacted Pages

- Lab tests settings/management page
- Lab test creation forms
- Any component that creates new lab tests

## Notes

- No transaction needed (single create operation)
- Equipment relation is optional
- All validation handled by Zod schema
- Tenant isolation enforced via tenantId field
