# Task 8.1 Analysis: GET /api/imaging API

## Current Implementation

**File Location:** `apps/diagnostic-center/app/api/imaging/route.ts`

### Current GET Handler Behavior

```typescript
async function getHandler(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { db } = await getDiagnosticTenantContext(user.tenantId);

    const services = await db.imagingService.findMany({
      where: {
        tenantId: user.tenantId,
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
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(services);
  } catch (error) {
    console.error("Error fetching imaging services:", error);
    return NextResponse.json(
      { error: "Failed to fetch imaging services" },
      { status: 500 },
    );
  }
}
```

## Query Parameters

**Current Implementation:** None - the API currently does not accept any query parameters for filtering.

## Response Schema

**Status Code:** 200 OK

**Response Body:** Array of ImagingService objects with the following structure:

```typescript
{
  id: string;
  tenantId: string;
  code: string;
  name: string;
  category: string; // "sonography", "xray", "ct", "mri"
  subCategory: string | null;
  mrp: number;
  b2bPrice: number | null;
  gstRate: number;
  hsnCode: string | null;
  testingDuration: number; // Minutes
  requiresAppointment: boolean;
  requiresContrast: boolean;
  requiresFasting: boolean;
  morningOnly: boolean;
  preparation: string | null;
  requiresConsent: boolean;
  radiationExposure: string | null;
  equipmentId: string | null;
  turnaroundTime: number; // Hours
  capacityWeight: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  equipment: {
    id: string;
    name: string;
    type: string;
  } | null;
}[]
```

## Error Responses

- **401 Unauthorized:** When user is not authenticated or tenantId is missing
  - Response: `{ error: "Unauthorized" }`
- **500 Internal Server Error:** When database query fails
  - Response: `{ error: "Failed to fetch imaging services" }`

## Database Queries to Extract

1. **Main Query:**
   ```typescript
   db.imagingService.findMany({
     where: { tenantId: user.tenantId },
     include: {
       equipment: {
         select: { id: true, name: true, type: true },
       },
     },
     orderBy: { createdAt: "desc" },
   });
   ```

## Prisma Schema Fields (ImagingService Model)

From `packages/database/prisma/diagnostic/schema.prisma`:

- `id`: String (cuid)
- `tenantId`: String
- `code`: String (unique)
- `name`: String
- `category`: String
- `subCategory`: String | null
- `mrp`: Float
- `b2bPrice`: Float | null
- `gstRate`: Float (default: 5.0)
- `hsnCode`: String | null
- `testingDuration`: Int (default: 30)
- `requiresAppointment`: Boolean (default: true)
- `requiresContrast`: Boolean (default: false)
- `requiresFasting`: Boolean (default: false)
- `morningOnly`: Boolean (default: false)
- `preparation`: String | null (Text)
- `requiresConsent`: Boolean (default: false)
- `radiationExposure`: String | null
- `equipmentId`: String | null
- `turnaroundTime`: Int (default: 24)
- `capacityWeight`: Int (default: 2)
- `isActive`: Boolean (default: true)
- `createdAt`: DateTime
- `updatedAt`: DateTime

**Relations:**

- `equipment`: Equipment (optional, via equipmentId)
- `orders`: ImagingOrder[]
- `orderItems`: ImagingOrderItem[]

## Current Behavior Summary

1. **Authentication:** Requires authenticated user with tenantId
2. **Tenant Isolation:** Filters by user's tenantId
3. **Includes:** Equipment relation with selected fields (id, name, type)
4. **Ordering:** Results ordered by createdAt descending (newest first)
5. **No Filtering:** No query parameters for filtering by category, active status, etc.
6. **Rate Limiting:** Applied via `withRateLimit(getHandler, RateLimitPresets.general)`

## Refactoring Plan

### Service Method to Create

**Method Name:** `ImagingServiceManagement.getImagingServices()`

**Parameters:**

- `tenantId: string` - Tenant identifier
- `filters?: ImagingServiceFilters` - Optional filters (for future extensibility)

**Return Type:** Array of ImagingService objects with equipment relation

**Logic to Implement:**

1. Accept tenant context
2. Query imagingService table with tenant filtering
3. Include equipment relation
4. Order by createdAt descending
5. Return results

### API Route Changes

1. Remove direct Prisma client calls
2. Call `ImagingServiceManagement.getImagingServices(user.tenantId)`
3. Maintain exact response structure
4. Preserve error handling behavior
5. Keep rate limiting configuration

## Requirements Validated

- ✅ **Requirement 1.1:** Refactoring GET /api/imaging-services (actually /api/imaging)
- ✅ **Requirement 6.1:** Preserve exact request schema (no parameters currently)
- ✅ **Requirement 6.2:** Preserve exact response schema
- ✅ **Requirement 8.1:** Identify all database queries to extract
