# Task 9.1 Analysis: GET /api/imaging/[id] API

## Current Implementation Status

**File Location:** `apps/diagnostic-center/app/api/imaging/[id]/route.ts`

### Finding: GET Handler Does Not Exist

The current implementation **does not include a GET handler** for retrieving a single imaging service by ID. The [id] route only contains:

- PUT handler (for updating imaging services)
- DELETE handler (for deleting imaging services)

### Current Handlers in [id] Route

**PUT Handler:**

- Updates an existing imaging service
- Accepts full imaging service data in request body
- Uses raw Prisma queries

**DELETE Handler:**

- Deletes an imaging service by ID
- Returns success confirmation

### Frontend Usage Analysis

Based on code search, the frontend currently:

1. **Does NOT fetch individual imaging services** via GET /api/imaging/[id]
2. **Uses PUT** to update services: `/api/imaging/${service.id}`
3. **Uses DELETE** to remove services: `/api/imaging/${id}`

The frontend likely retrieves the full list via GET /api/imaging and finds the specific service client-side.

## Decision Point

Since the GET /api/imaging/[id] endpoint **does not currently exist**, we have two options:

### Option 1: Create the GET Endpoint (Recommended)

- Add a GET handler to the [id] route
- Create corresponding service method `getImagingServiceById()`
- Follow the same refactoring pattern as task 8
- This provides a proper REST API pattern

### Option 2: Skip This Task

- Document that the endpoint doesn't exist
- Move to task 10 (POST /api/imaging-services)
- Note: This would leave an incomplete REST API

## Recommendation

**Proceed with Option 1** - Create the GET endpoint following REST best practices:

### Proposed GET Handler Behavior

```typescript
async function getHandler(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  // 1. Authentication
  // 2. Extract ID from params
  // 3. Call ImagingServiceService.getImagingServiceById()
  // 4. Return service or 404
  // 5. Error handling
}
```

### Response Schema

**Status Code:** 200 OK

**Response Body:** Single ImagingService object

```typescript
{
  id: string;
  tenantId: string;
  code: string;
  name: string;
  category: string;
  subCategory: string | null;
  mrp: number;
  b2bPrice: number | null;
  gstRate: number;
  hsnCode: string | null;
  testingDuration: number;
  requiresAppointment: boolean;
  requiresContrast: boolean;
  requiresFasting: boolean;
  morningOnly: boolean;
  preparation: string | null;
  requiresConsent: boolean;
  radiationExposure: string | null;
  equipmentId: string | null;
  turnaroundTime: number;
  capacityWeight: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  equipment: {
    id: string;
    name: string;
    type: string;
  } | null;
}
```

### Error Responses

- **401 Unauthorized:** When user is not authenticated
  - Response: `{ error: "Unauthorized" }`
- **404 Not Found:** When imaging service doesn't exist or doesn't belong to tenant
  - Response: `{ error: "Imaging service not found" }`
- **500 Internal Server Error:** When database query fails
  - Response: `{ error: "Failed to fetch imaging service" }`

## Service Method to Create

**Method Name:** `ImagingServiceService.getImagingServiceById()`

**Parameters:**

- `tenantId: string` - Tenant identifier
- `id: string` - Imaging service ID

**Return Type:** ImagingService object with equipment relation or null

**Logic to Implement:**

1. Accept tenant context and service ID
2. Query imagingService table by ID with tenant filtering
3. Include equipment relation
4. Return service or null if not found
5. Ensure tenant ownership verification

## Database Query to Implement

```typescript
db.imagingService.findUnique({
  where: {
    id,
    tenantId, // Ensure tenant isolation
  },
  include: {
    equipment: {
      select: {
        id: true,
        name: true,
        type: true,
      },
    },
  },
});
```

## Requirements Validated

- ✅ **Requirement 1.2:** Refactoring GET /api/imaging-services/[id] (will create new endpoint)
- ✅ **Requirement 6.1:** Preserve exact request schema (ID in URL params)
- ✅ **Requirement 6.2:** Define response schema
- ✅ **Requirement 13.1:** Tenant isolation via getDiagnosticTenantContext
- ✅ **Requirement 13.4:** Verify tenant ownership

## Notes

- This endpoint follows REST conventions for retrieving a single resource
- Useful for future features that need to fetch individual imaging service details
- Provides proper API granularity instead of fetching all services and filtering client-side
- Maintains consistency with other API patterns in the codebase
