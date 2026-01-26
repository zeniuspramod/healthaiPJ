# Task 11.1 Analysis: PUT /api/imaging/[id]

## Current Implementation

**File:** `apps/diagnostic-center/app/api/imaging/[id]/route.ts`

### Request Schema

**HTTP Method:** PUT

**URL Pattern:** `/api/imaging/[id]`

**Path Parameters:**

- `id` (string): Imaging service ID

**Request Body Fields:**

```typescript
{
  code?: string
  name?: string
  category?: string
  subCategory?: string | null
  mrp?: number
  b2bPrice?: number | null
  duration?: number  // Maps to testingDuration
  turnaroundTime?: number
  equipmentId?: string | null
  requiresFasting?: boolean
  requiresContrast?: boolean
  requiresConsent?: boolean
  radiationExposure?: string | null
  preparation?: string | null
  gstRate?: number
  hsnCode?: string | null
  isActive?: boolean
}
```

**Note:** The request body uses `duration` but the database field is `testingDuration`.

### Response Schema

**Success Response (200):**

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
  testingDuration: number;
  turnaroundTime: number;
  equipmentId: string | null;
  requiresFasting: boolean;
  requiresContrast: boolean;
  requiresConsent: boolean;
  radiationExposure: string | null;
  preparation: string | null;
  gstRate: number;
  hsnCode: string | null;
  isActive: boolean;
  requiresAppointment: boolean;
  morningOnly: boolean;
  capacityWeight: number;
  createdAt: string;
  updatedAt: string;
}
```

**Error Responses:**

- 401: `{ error: "Unauthorized" }` - Missing or invalid authentication
- 500: `{ error: string }` - Server error with error message

### Current Database Queries

The current implementation uses raw Prisma queries:

```typescript
const { db } = await getDiagnosticTenantContext(user.tenantId);

const service = await db.imagingService.update({
  where: { id },
  data: {
    code,
    name,
    category,
    subCategory: subCategory || null,
    mrp,
    b2bPrice: b2bPrice || null,
    testingDuration: duration || 30,
    turnaroundTime: turnaroundTime || 24,
    ...(equipmentId
      ? {
          equipment: { connect: { id: equipmentId } },
        }
      : {
          equipment: { disconnect: true },
        }),
    requiresFasting: requiresFasting || false,
    requiresContrast: requiresContrast || false,
    requiresConsent: requiresConsent || false,
    radiationExposure: radiationExposure || null,
    preparation: preparation || null,
    gstRate: gstRate || 5,
    hsnCode: hsnCode || null,
    isActive: isActive ?? true,
  },
});
```

### Business Logic

1. **Authentication:** Validates user has valid tenantId
2. **Parameter Extraction:** Extracts ID from route params and body fields
3. **Field Mapping:** Maps `duration` to `testingDuration`
4. **Equipment Handling:** Connects or disconnects equipment based on equipmentId presence
5. **Default Values:** Applies defaults for optional fields
6. **Update Operation:** Updates the imaging service record
7. **Response:** Returns the updated service

### Validation Behavior

- No explicit validation schema is applied
- Relies on Prisma schema constraints
- No tenant ownership verification before update (potential security issue)

### Error Handling

- Returns 401 for unauthorized requests
- Returns 500 for any database errors
- Includes error message in response

## Database Queries to Extract

1. **Update Query:**
   - `db.imagingService.update()` with complex data object
   - Equipment relation management (connect/disconnect)
   - Field mapping and default value logic

## Fields from Prisma Schema

All fields used in the update exist in the ImagingService model:

- `code`, `name`, `category`, `subCategory`
- `mrp`, `b2bPrice`
- `testingDuration` (mapped from `duration` in request)
- `turnaroundTime`
- `equipmentId` (relation)
- `requiresFasting`, `requiresContrast`, `requiresConsent`
- `radiationExposure`, `preparation`
- `gstRate`, `hsnCode`
- `isActive`

## Refactoring Requirements

### Service Method to Create

**Method:** `ImagingServiceService.updateImagingService()`

**Parameters:**

- `tenantId: string` - Tenant identifier
- `id: string` - Imaging service ID
- `data: UpdateImagingServiceInput` - Update data

**Responsibilities:**

1. Verify tenant ownership of the imaging service
2. Map request fields to database fields (duration → testingDuration)
3. Handle equipment relation (connect/disconnect)
4. Apply default values for optional fields
5. Execute update operation
6. Return updated service

**Return:** Updated imaging service object or null if not found

### API Route Changes

1. Remove `getDiagnosticTenantContext` import and usage
2. Remove all Prisma database queries
3. Call `ImagingServiceService.updateImagingService()`
4. Add 404 response for service not found
5. Maintain exact request/response schemas
6. Preserve all error handling behavior

## Security Considerations

**Current Issue:** The current implementation does NOT verify tenant ownership before updating. It only uses tenantId for authentication but doesn't check if the imaging service belongs to that tenant.

**Fix Required:** The service method MUST verify tenant ownership before allowing the update.

## DELETE Handler Analysis

**File:** `apps/diagnostic-center/app/api/imaging/[id]/route.ts`

### Request Schema

**HTTP Method:** DELETE

**URL Pattern:** `/api/imaging/[id]`

**Path Parameters:**

- `id` (string): Imaging service ID

**Request Body:** None

### Response Schema

**Success Response (200):**

```typescript
{
  success: true;
}
```

**Error Responses:**

- 401: `{ error: "Unauthorized" }` - Missing or invalid authentication
- 500: `{ error: string }` - Server error with error message

### Current Database Queries

```typescript
const { db } = await getDiagnosticTenantContext(user.tenantId);

await db.imagingService.delete({
  where: { id },
});
```

### Business Logic

1. **Authentication:** Validates user has valid tenantId
2. **Parameter Extraction:** Extracts ID from route params
3. **Delete Operation:** Deletes the imaging service record
4. **Response:** Returns success confirmation

### Security Issue

**Current Issue:** The current implementation does NOT verify tenant ownership before deleting. It only uses tenantId for authentication but doesn't check if the imaging service belongs to that tenant.

**Fix Required:** The service method MUST verify tenant ownership before allowing the delete.

### Service Method to Create

**Method:** `ImagingServiceService.deleteImagingService()`

**Parameters:**

- `tenantId: string` - Tenant identifier
- `id: string` - Imaging service ID

**Responsibilities:**

1. Verify tenant ownership of the imaging service
2. Execute delete operation
3. Return success confirmation

**Return:** Success confirmation object

## Impacted Pages

- Imaging services settings/management page
- Any admin interface for managing imaging service catalog
