# Tenant Creation API Fix

## Issue

When creating a tenant through the wizard, the API was returning a 400 Bad Request error for both shared and isolated deployment models.

## Root Cause

There was a mismatch between the field names used in different parts of the application:

1. **Frontend (Wizard)**: Uses `deploymentModel` with values `'shared' | 'isolated'`
2. **API Route**: Expected `databaseStrategy` with values `'shared' | 'dedicated'`
3. **Service Layer**: Uses `deploymentModel` with values `'shared' | 'isolated'`

This inconsistency caused validation failures and incorrect data mapping.

## Solution

### 1. API Route Mapping (GET /api/tenants)

**File**: `super-admin-portal/app/api/tenants/route.ts`

Added mapping from `databaseStrategy` query parameter to `deploymentModel` for the service:

```typescript
// Map databaseStrategy to deploymentModel for the service
// 'shared' -> 'shared', 'dedicated' -> 'isolated'
const deploymentModel = databaseStrategy === 'dedicated' ? 'isolated' : (databaseStrategy === 'shared' ? 'shared' : undefined)

const result = await TenantHierarchyService.searchTenants({
  // ... other fields
  deploymentModel: deploymentModel as 'shared' | 'isolated' | undefined,
  // ...
})
```

### 2. API Route Mapping (POST /api/tenants)

**File**: `super-admin-portal/app/api/tenants/route.ts`

Added mapping from `databaseStrategy` request body to `deploymentModel` for the service:

```typescript
// Map databaseStrategy to deploymentModel
// 'shared' -> 'shared', 'dedicated' -> 'isolated'
const deploymentModel = body.databaseStrategy === 'dedicated' ? 'isolated' : 'shared'

const tenant = await TenantService.createTenant({
  // ... other fields
  deploymentModel: deploymentModel,
  // ...
})
```

### 3. Frontend Mapping (Wizard)

**File**: `super-admin-portal/components/super-admin/tenant-onboarding-wizard.tsx`

Added mapping from `deploymentModel` to `databaseStrategy` before sending to API:

```typescript
const handleSubmit = async () => {
  // Map deploymentModel to databaseStrategy for the API
  // 'shared' -> 'shared', 'isolated' -> 'dedicated'
  const apiData = {
    ...formData,
    databaseStrategy: formData.deploymentModel === 'isolated' ? 'dedicated' : 'shared'
  };

  const response = await fetch('/api/tenants', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(apiData)
  });
  // ...
}
```

## Field Name Mapping

| Frontend (Wizard) | API Route | Service Layer | Database |
|-------------------|-----------|---------------|----------|
| `deploymentModel: 'shared'` | `databaseStrategy: 'shared'` | `deploymentModel: 'shared'` | `deploymentModel: 'shared'` |
| `deploymentModel: 'isolated'` | `databaseStrategy: 'dedicated'` | `deploymentModel: 'isolated'` | `deploymentModel: 'isolated'` |

## Testing

After applying these fixes:

1. ✅ Creating a tenant with **Shared Database** deployment model works correctly
2. ✅ Creating a tenant with **Isolated Database** deployment model works correctly
3. ✅ The correct `deploymentModel` value is stored in the database
4. ✅ Database provisioning is triggered for isolated deployments

## Error Handling Improvement

Also improved error message extraction in the wizard:

```typescript
if (!response.ok) {
  const errorData = await response.json();
  throw new Error(errorData.error?.message || errorData.error || 'Failed to create tenant');
}
```

This ensures that detailed error messages from the API are properly displayed to the user.

## Related Files

- `super-admin-portal/app/api/tenants/route.ts` - API route with field mapping
- `super-admin-portal/components/super-admin/tenant-onboarding-wizard.tsx` - Wizard with frontend mapping
- `super-admin-portal/lib/services/tenant-service.ts` - Service layer (no changes needed)
- `super-admin-portal/lib/services/tenant-hierarchy-service.ts` - Hierarchy service (no changes needed)

## Status

✅ **FIXED** - Tenant creation now works correctly for both deployment models.
