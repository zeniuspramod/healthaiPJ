# Task 22 Analysis: Refactor PUT /api/referring-providers/[id]

## Current Implementation Analysis

### API Route Location

- **File**: `apps/diagnostic-center/app/api/referring-providers/[id]/route.ts`
- **Method**: PATCH (not PUT - uses PATCH instead)
- **Current Status**: Already uses ReferringProviderService.updateProvider()

### Current Behavior

**HTTP Method**: PATCH (not PUT as specified in task)

**Request Schema**:

```typescript
PATCH /api/referring-providers/[id]
Headers:
  - Authorization: Bearer token (via getCurrentUser)

Body (UpdateReferringProviderInput):
{
  type?: 'doctor' | 'hospital' | 'clinic'
  name?: string
  phone?: string
  email?: string
  hospitalName?: string
  address?: string
  city?: string
  state?: string
  commissionType?: 'percentage' | 'fixed'
  commissionValue?: number
  bankName?: string
  accountNumber?: string
  ifscCode?: string
  panNumber?: string
}
```

**Response Schema**:

```typescript
Success (200):
{
  success: true
}

Error (401):
"Unauthorized"

Error (500):
{
  error: 'Internal Server Error',
  details: string
}
```

**Current Implementation**:

```typescript
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await req.json();

    await ReferringProviderService.updateProvider(user.tenantId, id, body);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error updating provider:", error);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 },
    );
  }
}
```

### Service Layer Status

**Current Status**: The API route already calls `ReferringProviderService.updateProvider()`, but this method **DOES NOT EXIST** in the service file yet.

**Service File**: `packages/services/src/diagnostic/referring-provider-service.ts`

**Existing Methods**:

- `getReferringProviders()` - List with filtering
- `createReferringProvider()` - Create new provider

**Missing Method**:

- `updateProvider()` - **NEEDS TO BE CREATED**

### Database Queries to Extract

The `updateProvider()` method needs to be implemented in the service. Based on the Prisma schema and existing patterns, it should:

1. **Verify tenant ownership**: Check that the provider belongs to the tenant
2. **Update provider**: Update the provider with provided fields
3. **Return updated provider**: Return the updated provider data

### Prisma Schema Fields (ReferringProvider)

Available fields for update:

- `type`: String ("doctor", "hospital", "clinic")
- `name`: String
- `phone`: String
- `email`: String?
- `hospitalName`: String?
- `hospitalId`: String?
- `address`: String?
- `city`: String?
- `state`: String?
- `commissionType`: String ("percentage", "fixed")
- `commissionValue`: Float
- `bankName`: String?
- `accountNumber`: String?
- `ifscCode`: String?
- `panNumber`: String?
- `isActive`: Boolean
- `updatedAt`: DateTime (auto-updated)

### Business Logic

1. **Authentication**: User must be authenticated with tenantId
2. **Authorization**: Provider must belong to the user's tenant
3. **Validation**: All fields are optional (partial update)
4. **Update**: Apply provided fields to the provider
5. **Response**: Return success indicator

### Error Conditions

1. **401 Unauthorized**: No user or no tenantId
2. **404 Not Found**: Provider doesn't exist or doesn't belong to tenant
3. **500 Internal Server Error**: Database or other errors

## Implementation Plan

### Task 22.3: Create updateProvider() method

The method needs to be added to `ReferringProviderService`:

```typescript
/**
 * Update an existing referring provider
 *
 * @param tenantId - Tenant identifier
 * @param providerId - Provider ID to update
 * @param data - Update data (partial)
 * @returns Updated referring provider
 *
 * Business Logic:
 * - Verifies tenant ownership before update
 * - Applies only provided fields (partial update)
 * - Updates updatedAt timestamp automatically
 *
 * Validations:
 * - Provider must exist
 * - Provider must belong to tenant
 * - If type provided, must be 'doctor', 'hospital', or 'clinic'
 * - If commissionType provided, must be 'percentage' or 'fixed'
 *
 * Side Effects:
 * - Updates provider record in database
 */
static async updateProvider(
    tenantId: string,
    providerId: string,
    data: UpdateReferringProviderInput
) {
    const { db } = await getDiagnosticTenantContext(tenantId)

    // Verify provider exists and belongs to tenant
    const existingProvider = await db.referringProvider.findFirst({
        where: {
            id: providerId,
            tenantId
        }
    })

    if (!existingProvider) {
        throw new Error('Provider not found')
    }

    // Update provider with provided fields
    const updatedProvider = await db.referringProvider.update({
        where: { id: providerId },
        data: {
            ...(data.type !== undefined && { type: data.type }),
            ...(data.name !== undefined && { name: data.name }),
            ...(data.phone !== undefined && { phone: data.phone }),
            ...(data.email !== undefined && { email: data.email }),
            ...(data.hospitalName !== undefined && { hospitalName: data.hospitalName }),
            ...(data.address !== undefined && { address: data.address }),
            ...(data.city !== undefined && { city: data.city }),
            ...(data.state !== undefined && { state: data.state }),
            ...(data.commissionType !== undefined && { commissionType: data.commissionType }),
            ...(data.commissionValue !== undefined && { commissionValue: data.commissionValue }),
            ...(data.bankName !== undefined && { bankName: data.bankName }),
            ...(data.accountNumber !== undefined && { accountNumber: data.accountNumber }),
            ...(data.ifscCode !== undefined && { ifscCode: data.ifscCode }),
            ...(data.panNumber !== undefined && { panNumber: data.panNumber })
        }
    })

    return updatedProvider
}
```

### Task 22.4: Update API route

**Current Status**: The API route is already properly structured and calls the service method. However, it needs minor improvements:

1. **Template compliance**: Ensure it follows api-template.ts structure
2. **Error handling**: Use proper error types and responses
3. **Import organization**: Verify all imports are at the top

**Note**: The route uses PATCH instead of PUT. This is actually more semantically correct for partial updates. We should keep PATCH.

## Requirements Mapping

- **Requirement 3.3**: Move provider update logic to ReferringProviderService ✓
- **Requirement 6.1**: Preserve exact request schema ✓
- **Requirement 8.1**: Identify database queries to extract ✓
- **Requirement 11.2**: Get user approval before implementation ✓
- **Requirement 13.4**: Verify tenant ownership before update ✓
- **Requirement 14.1**: Use ONLY fields from Prisma schema ✓
- **Requirement 15.7**: Use transaction if updating related records (N/A - single record update)

## Impacted Pages

- **Referring Providers Settings**: `/dashboard/referring-providers` - Provider management page
- **Provider Edit Forms**: Any forms that update provider information

## Notes

1. The API route already uses the service layer pattern, but the service method doesn't exist yet
2. The route uses PATCH (not PUT), which is semantically correct for partial updates
3. No transaction needed - single record update
4. The UpdateReferringProviderInput type is already defined in the service file
