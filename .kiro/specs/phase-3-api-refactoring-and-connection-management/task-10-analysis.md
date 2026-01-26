# Task 10.1 Analysis: POST /api/imaging-services

## Current Implementation

**File:** `apps/diagnostic-center/app/api/imaging/route.ts`

### Request Schema

The API accepts the following fields (validated by `CreateImagingServiceSchema`):

```typescript
{
  code: string (required, min 1 char)
  name: string (required, min 1 char)
  category: string (required, min 1 char)
  subCategory?: string | null
  mrp: number (required, non-negative)
  b2bPrice?: number | null (non-negative)
  duration: number (default: 30) // DEPRECATED
  testingDuration: number (default: 30, min: 1, max: 240)
  turnaroundTime: number (default: 24, positive)
  equipmentId?: string | null
  requiresFasting: boolean (default: false)
  morningOnly: boolean (default: false)
  requiresContrast: boolean (default: false)
  requiresConsent: boolean (default: false)
  capacityWeight: number (default: 2, min: 1, max: 10)
  radiationExposure?: string | null
  preparation?: string | null
  gstRate: number (default: 5, min: 0, max: 100)
  hsnCode?: string | null
  isActive: boolean (default: true)
}
```

### Current Behavior

1. **Authentication**: Checks for authenticated user with valid `tenantId`
2. **Validation**: Validates request body against `CreateImagingServiceSchema`
3. **Database Operation**:
   - Gets tenant context via `getDiagnosticTenantContext(user.tenantId)`
   - Creates imaging service with `db.imagingService.create()`
   - Associates with tenant via `tenantId: user.tenantId`
4. **Response**: Returns created service with HTTP 201 status
5. **Error Handling**: Returns 400 for validation errors, 401 for unauthorized, 500 for server errors

### Database Queries to Extract

```typescript
const { db } = await getDiagnosticTenantContext(user.tenantId);

const service = await db.imagingService.create({
  data: {
    tenantId: user.tenantId,
    ...data,
  },
});
```

### Prisma Schema Fields (ImagingService Model)

All fields from the request schema map to the Prisma model:

- `id` (auto-generated)
- `tenantId` (from context)
- `code` (unique)
- `name`
- `category`
- `subCategory`
- `mrp`
- `b2bPrice`
- `gstRate`
- `hsnCode`
- `testingDuration`
- `requiresAppointment` (not in request, defaults to true)
- `requiresContrast`
- `requiresFasting`
- `morningOnly`
- `preparation`
- `requiresConsent`
- `radiationExposure`
- `equipmentId`
- `turnaroundTime`
- `capacityWeight`
- `isActive`
- `createdAt` (auto-generated)
- `updatedAt` (auto-generated)

### Response Schema

Returns the created imaging service object with all fields including:

- All input fields
- Generated `id`
- Timestamps (`createdAt`, `updatedAt`)
- HTTP Status: 201 Created

### Error Responses

- **400 Bad Request**: Validation error with error message
- **401 Unauthorized**: Missing or invalid authentication
- **500 Internal Server Error**: Database or server error

### Rate Limiting

- Applied via `withRateLimit(postHandler, RateLimitPresets.general)`
- 60 requests per minute

## Service Method to Create

**Method Name:** `ImagingServiceService.createImagingService()`

**Parameters:**

- `tenantId: string` - Tenant identifier
- `data: CreateImagingServiceData` - Service data from validated request

**Return Type:** Created imaging service object

**Business Logic:**

1. Get Prisma client from tenant context
2. Create imaging service with tenant association
3. Return created service

**Transaction:** Not required (single database write operation)

**Tenant Isolation:** Automatically enforced by including `tenantId` in create data

## Impacted Pages

Based on the API endpoint, the following pages likely use this endpoint:

- **Imaging Services Settings/Management**: Admin page for managing imaging services catalog
- **Imaging Services Configuration**: Page for adding new imaging services to the catalog

## Implementation Notes

1. The service method is straightforward - single create operation
2. No transaction needed (single write)
3. All validation is handled by the API route layer
4. Tenant isolation is enforced by including tenantId in the data
5. The existing service file already has read methods, we'll add the create method
6. No related records to create (unlike packages with tests)
