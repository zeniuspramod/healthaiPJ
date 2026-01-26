# Task 20.1 Analysis: GET /api/referring-providers

## Current Implementation Analysis

### API Route Location

`apps/diagnostic-center/app/api/referring-providers/route.ts`

### Current Behavior

**Endpoint**: GET /api/referring-providers

**Authentication**: Required (checks for user and tenantId)

**Query Parameters**:

- `q` (optional): Search query string
  - If provided and length >= 3: Calls `ReferringProviderService.searchProviders()`
  - If not provided or length < 3: Calls `ReferringProviderService.listProviders()`

**Response Schema**:

- Returns array of provider objects
- For search (q >= 3 chars):
  ```typescript
  {
    id: string;
    name: string;
    type: string;
    phone: string;
    hospitalName: string | null;
  }
  ```
- For list (no query or q < 3 chars):
  ```typescript
  {
    id: string;
    tenantId: string;
    type: string;
    name: string;
    phone: string;
    email: string | null;
    hospitalName: string | null;
    hospitalId: string | null;
    address: string | null;
    city: string | null;
    state: string | null;
    commissionType: string;
    commissionValue: number;
    bankName: string | null;
    accountNumber: string | null;
    ifscCode: string | null;
    panNumber: string | null;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    _count: {
      orders: number;
      imagingOrders: number;
    }
    totalReferrals: number;
  }
  ```

**Status Codes**:

- 200: Success
- 401: Unauthorized (no user or tenantId)
- 500: Internal Server Error

**Error Response Format**:

```typescript
{
  error: 'Internal Server Error',
  details: string
}
```

## Service Layer Analysis

### Current Service: ReferringProviderService

Location: `packages/services/src/diagnostic/referring-provider-service.ts`

**Already Implemented Methods**:

1. `searchProviders(tenantId, query)` - Search by name with autocomplete
2. `listProviders(tenantId, filters?)` - List all providers with optional filters
3. `createProvider(tenantId, data)` - Create new provider
4. `updateProvider(tenantId, providerId, data)` - Update provider
5. `getProviderStats(tenantId, providerId)` - Get provider with statistics
6. `deactivateProvider(tenantId, providerId)` - Soft delete provider

**Service Already Uses**:

- ✅ `getDiagnosticTenantContext(tenantId)` for connection management
- ✅ Tenant isolation (filters by tenantId)
- ✅ Proper field usage from Prisma schema

## Prisma Schema Fields

From `packages/database/prisma/diagnostic/schema.prisma`:

```prisma
model ReferringProvider {
  id       String @id @default(cuid())
  tenantId String

  type  String // "doctor", "hospital", "clinic"
  name  String
  phone String
  email String?

  hospitalName String?
  hospitalId   String?

  address String?
  city    String?
  state   String?

  commissionType  String // "percentage", "fixed"
  commissionValue Float

  bankName      String?
  accountNumber String?
  ifscCode      String?
  panNumber     String?

  isActive Boolean @default(true)

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  orders        LabOrder[]
  imagingOrders ImagingOrder[]
  commissions   CommissionLedger[]

  @@index([tenantId])
  @@index([phone])
  @@map("referring_providers")
}
```

## Current Issues

### API Route Issues:

1. ❌ Does NOT follow api-template.ts structure
2. ❌ Missing validation schemas (no zod validation)
3. ❌ Missing JSDoc comments
4. ❌ Missing rate limiting
5. ❌ Uses `new NextResponse()` instead of `NextResponse.json()` for 401
6. ❌ Error handling doesn't follow template pattern
7. ❌ Missing proper type definitions
8. ❌ Uses `getCurrentUser()` instead of proper tenant context pattern

### Service Issues:

1. ❌ Does NOT follow service-template.ts structure exactly
2. ❌ Missing proper JSDoc comments as per template
3. ❌ Uses `{ db }` destructuring instead of getting prisma client directly
4. ❌ Method names don't follow template conventions (searchProviders vs findMany pattern)
5. ❌ Missing proper type definitions at the top
6. ❌ listProviders accepts filters but API doesn't use them

## Database Queries to Extract

The API route currently calls service methods, so there are NO raw database queries in the route itself. However, the service needs to be refactored to:

1. Follow template structure exactly
2. Rename methods to match template conventions:
   - `searchProviders` → should be part of `getReferringProviders` with search filter
   - `listProviders` → should be `getReferringProviders`
3. Consolidate search and list into single method with filters

## Refactoring Plan

### Service Refactoring:

1. Create `getReferringProviders(tenantContext, filters)` method that:
   - Accepts tenant context (not just tenantId)
   - Accepts filters including search query
   - Handles both search and list scenarios
   - Returns appropriate fields based on whether search is active
2. Follow service-template.ts structure exactly
3. Add proper JSDoc comments
4. Use proper type definitions

### API Route Refactoring:

1. Follow api-template.ts structure exactly
2. Add validation schemas for query parameters
3. Add proper JSDoc comments
4. Add rate limiting
5. Use `NextResponse.json()` consistently
6. Get tenant context using `getDiagnosticTenantContext()`
7. Call refactored service method

## Requirements Validation

- ✅ Requirement 3.1: Refactoring GET /api/referring-providers
- ✅ Requirement 6.1: Preserve exact request schema (query parameter `q`)
- ✅ Requirement 6.2: Preserve exact response schema
- ✅ Requirement 8.1: Move database queries to service (already done, but needs restructuring)
- ✅ Requirement 3.6: Support all existing query parameters
- ✅ Requirement 3.9: Use ONLY fields from Prisma schema
- ✅ Requirement 3.10: Maintain tenant isolation
- ✅ Requirement 10.4: Create/enhance ReferringProviderService
- ✅ Requirement 13.1: Use getDiagnosticTenantContext
- ✅ Requirement 14.1: Prisma schema compliance

## Impacted Pages

Based on the API functionality:

1. **Referring Providers List Page** - Displays all providers with counts
2. **Referring Provider Search/Autocomplete** - Search functionality for provider selection
3. **Settings/Configuration Pages** - Where providers are managed
4. **Order Creation Forms** - Where providers are selected during order creation
