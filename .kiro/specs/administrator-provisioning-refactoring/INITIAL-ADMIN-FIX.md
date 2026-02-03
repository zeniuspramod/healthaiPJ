# Initial Administrator Creation Fix

## Problem

When creating a tenant through the super-admin wizard with an initial administrator specified, the administrator was NOT being created. The logs showed:

- ✅ Step 1: Create tenant record
- ✅ Step 2: Seed config
- ✅ Step 3: Create subscription
- ❌ **Step 4: Create initial admin - MISSING!**

## Root Causes

### Issue 1: Parameter Mismatch Between API Route and Service

The API route was passing `administrators` array inside the `data` object, but the orchestrator expected `initialAdmin` as a separate third parameter.

#### API Route (Before Fix)

```typescript
// Line 177: Extract administrators array
const administrators = body.administrators || [];

// Line 267: Pass administrators INSIDE data object ❌
const tenant = await TenantService.createTenant(
  {
    // ... other fields
    administrators: administrators, // ❌ Wrong - inside data object
  },
  context.session.user.id,
);
```

#### Orchestrator Signature

```typescript
static async createTenant(
  data: CreateTenantData,
  performedBy: string,
  initialAdmin?: AdminData  // ✅ Expects as 3rd parameter
): Promise<Tenant>
```

### Issue 2: Non-Existent Method Call

`AdministratorCreationService` was calling `TenantConfigService.ensureConfigExists()`, which doesn't exist.

```typescript
// ❌ This method doesn't exist
await TenantConfigService.ensureConfigExists(tenantId);
```

Error:

```
TenantConfigService.ensureConfigExists is not a function
```

### Issue 3: Incorrect Return Type Handling

`UserCreationService.createUser()` returns `{ identityId: string, userId: string }`, not a full user object. The service was trying to use this as a complete Administrator object.

## Solutions

### 1. Fixed API Route Parameter Passing

Extract the first administrator from the array and pass it as the third parameter:

```typescript
// Extract initial admin (first administrator in array)
const initialAdmin = administrators.length > 0 ? administrators[0] : undefined;

const tenant = await TenantService.createTenant(
  {
    // ... other fields (no administrators field)
  },
  context.session.user.id,
  initialAdmin,
); // ✅ Pass as 3rd parameter
```

### 2. Removed Unnecessary Config Check

The config is already created during tenant creation (Step 2), so the check in `AdministratorCreationService` was unnecessary and calling a non-existent method.

**Before:**

```typescript
// 2. Ensure tenant config exists
await TenantConfigService.ensureConfigExists(tenantId); // ❌ Method doesn't exist
```

**After:**

```typescript
// Removed - config already exists from Step 2 of tenant creation
```

### 3. Fixed User Object Retrieval

After creating the user, fetch the full user object from the database:

**Before:**

```typescript
const user = await UserCreationService.createUser({...})
return user as Administrator  // ❌ user is { identityId, userId }, not full object
```

**After:**

```typescript
const result = await UserCreationService.createUser({...})

// Fetch full user object from database
const user = await getUserFromDatabase(tenantId, result.userId)

if (!user) {
  throw new Error('Failed to retrieve created administrator')
}

return user  // ✅ Full Administrator object
```

### 4. Cleaned Up Type Definition

Removed `administrators` from `CreateTenantData` to prevent confusion:

```typescript
export interface CreateTenantData extends CreateTenantInput {
  specialtyIds?: string[];
  subscriptionPlanId?: string;
  integrationTemplateIds?: string[];
  // administrators removed - passed as separate parameter
}
```

## Files Changed

1. **apps/super-admin/app/api/tenants/route.ts**
   - Extract first administrator from array
   - Pass as third parameter to `TenantService.createTenant()`
   - Remove `administrators` from data object

2. **packages/services/src/platform/tenant/tenant-types.ts**
   - Remove `administrators?: AdminData[]` from `CreateTenantData` interface
   - Keep `AdminData` interface (still used as parameter type)

3. **packages/services/src/platform/administrator/administrator-creation.service.ts**
   - Remove call to non-existent `TenantConfigService.ensureConfigExists()`
   - Remove unused import of `TenantConfigService`
   - Add import of `getUserFromDatabase` utility
   - Fetch full user object after creation
   - Add null check for retrieved user

## Expected Behavior After Fix

When creating a tenant with initial administrator:

1. ✅ Step 1: Create tenant record
2. ✅ Step 2: Seed config (shared) or Provision DB → Migrate → Seed (isolated)
3. ✅ Step 3: Create subscription (if plan provided)
4. ✅ **Step 4: Create initial admin** (now working!)
   - Creates user in appropriate database (shared or isolated)
   - Creates auth identity in management DB
   - Fetches full user object
   - Generates activation token
   - Sends welcome email

## Testing

To verify the fix:

1. Open super-admin portal
2. Create new tenant with initial administrator:
   - Fill in tenant details
   - Add administrator: "Test Admin", "test@example.com"
   - Submit form
3. Check logs for "step_4_create_initial_admin"
4. Verify no errors about "ensureConfigExists"
5. Verify administrator exists in database
6. Verify welcome email sent

## Related Issues

This fix completes the administrator provisioning refactoring by:

- Ensuring the orchestrator's `createInitialAdmin()` method is called
- Removing dependency on non-existent config validation method
- Properly handling the user creation service's return type

## Date

2026-02-02
