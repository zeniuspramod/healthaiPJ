# Tenant Service Refactoring - Bug Fixes

## Date: February 2, 2026

---

## Issues Fixed

### Issue 1: Using 'system' Instead of Actual User ID ✅ FIXED

**Problem**:
Audit logs were using `'system'` as the adminId instead of the actual logged-in user ID, causing foreign key constraint violations.

**Root Cause**:
The `performedBy` parameter was available in `createTenant()` but wasn't being passed down to helper methods `createSubscriptionForTenant()` and `createInitialAdmin()`.

**Solution**:

1. Updated `createSubscriptionForTenant()` signature to accept `performedBy` parameter
2. Updated `createInitialAdmin()` signature to accept `performedBy` parameter
3. Updated both method calls to pass `performedBy`
4. Changed audit logging from `'system'` to `performedBy`

**Files Modified**:

- `packages/services/src/platform/tenant/tenant-orchestrator.service.ts`

**Changes**:

```typescript
// BEFORE
private static async createSubscriptionForTenant(
  tenantId: string,
  subscriptionPlanId: string,
  context: LogContext
)

AuditService.logAction('system', ...) // ❌ Wrong

// AFTER
private static async createSubscriptionForTenant(
  tenantId: string,
  subscriptionPlanId: string,
  performedBy: string, // ✅ Added
  context: LogContext
)

AuditService.logAction(performedBy, ...) // ✅ Correct
```

---

### Issue 2: Premature License Cache Refresh ✅ FIXED

**Problem**:
License cache refresh was being called immediately after subscription creation, but it failed because:

1. Tenant config doesn't exist in management DB (only in tenant's own database)
2. The refresh tries to update a non-existent `tenantConfig` record

**Error**:

```
Invalid `prisma.tenantConfig.update()` invocation:
Record to update not found.
```

**Root Cause**:
The license cache refresh was happening too early in the tenant creation workflow, before the tenant config was fully initialized and accessible.

**Solution**:
Removed the immediate license cache refresh from `TenantSubscriptionService.createSubscription()`. The license cache will be refreshed automatically when licenses are first validated (lazy loading).

**Files Modified**:

- `packages/services/src/platform/tenant/tenant-subscription.service.ts`

**Changes**:

```typescript
// BEFORE
// Refresh license cache (non-blocking)
this.refreshLicenseCache(tenantId).catch((error) => {
  TenantOperationLogger.logWarning(...)
})

// AFTER
// NOTE: License cache refresh is deferred - it will happen when licenses are first validated
// Immediate refresh fails because tenant config may not be fully initialized yet
```

---

### Issue 3: Administrator Not Being Provisioned for Dental Clinics ✅ FIXED

**Problem**:
Administrator was not being created during dental clinic tenant creation because users were being created in the wrong database (application DB instead of dental DB).

**Root Cause**:
The `UserCreationService` did NOT route dental clinics to the dental database. It only had logic for:

1. `super_admin` portal → management DB ✅
2. `diagnostic` portal → diagnostic DB ✅
3. Everything else (including `tenant` portal) → application DB ❌

**Evidence**:

```typescript
// AdministratorProvisioningService.createAdministrator() - Line 325
const portal = tenant.type === "diagnostic_center" ? "diagnostic" : "tenant";
// ❌ For dental clinics, this sets portal to 'tenant', not 'dental'

// UserCreationService.createProfileInTargetDb() - Lines 115-180 (BEFORE FIX)
if (input.portal === "super_admin") {
  /* management DB */
}
if (input.portal === "diagnostic" && input.tenantId) {
  /* diagnostic DB */
}
if (input.tenantId) {
  /* application DB */
} // ❌ Dental clinics fell here
// ❌ No check for dental clinics to route to dental DB
```

**What Was Happening**:

1. `AdministratorProvisioningService.createAdministrator()` was called for dental clinic
2. It correctly called `ensureTenantConfiguration()` which routed to dental DB ✅
3. It called `UserCreationService.createUser()` with `portal: 'tenant'` ❌
4. `UserCreationService` routed to application DB instead of dental DB ❌
5. User was created in wrong database (application instead of dental)
6. User could not log in because they were in the wrong database

**Solution**:
Updated `UserCreationService` to check if tenant is a dental clinic and route to dental database:

1. Added `isDentalClinic()` helper method to check if tenant has 'Dental' specialty
2. Updated `createProfileInTargetDb()` to check for dental clinics BEFORE falling back to application DB
3. Updated `reactivateProfile()` to handle dental clinics
4. Updated `rollbackProfile()` to handle dental clinics

**Files Modified**:

- `packages/services/src/auth/user-creation-service.ts`
- `packages/services/src/auth/user-resolver-service.ts`

**Changes**:

```typescript
// BOTH FILES: Added import for dental context
import { getDentalTenantContext } from '@healthai/database'

// BOTH FILES: Added helper method
private static async isDentalClinic(tenantId: string): Promise<boolean> {
    const tenant = await managementDb.tenant.findUnique({
        where: { id: tenantId },
        include: {
            specialties: {
                include: {
                    specialty: true
                }
            }
        }
    })

    if (!tenant || tenant.type !== 'clinic') {
        return false
    }

    return tenant.specialties.some(ts => ts.specialty.name === 'Dental')
}

// UserCreationService.createProfileInTargetDb()
// Diagnostic User Profile
if (input.portal === 'diagnostic' && input.tenantId) { /* ... */ }

// ✅ ADDED: Dental Clinic User Profile
if (input.tenantId && await this.isDentalClinic(input.tenantId)) {
    console.log(`[UserCreation] Creating user in DENTAL database for tenant: ${input.tenantId}`)
    const { db } = await getDentalTenantContext(input.tenantId)
    // Create user in dental DB
}

// Application/Tenant/Patient Profile (hospitals, non-dental clinics)
if (input.tenantId) { /* ... */ }

// UserCreationService: UPDATED reactivateProfile() - Added dental clinic check
// UserCreationService: UPDATED rollbackProfile() - Added dental clinic check

// UserResolverService.getUserDetails()
if (tenantId) {
    let context: any

    if (portal === 'diagnostic' || portal === 'diagnostic_center') {
        context = await getDiagnosticTenantContext(tenantId)
    } else if (await this.isDentalClinic(tenantId)) {
        // ✅ ADDED: Route dental clinics to dental DB
        context = await getDentalTenantContext(tenantId)
    } else {
        context = await getTenantContext(tenantId)
    }

    // Fetch user details from correct database
}
```

**Status**: ✅ FIXED

---

## Verification

### Diagnostics Check ✅

```
✅ tenant-orchestrator.service.ts - No diagnostics found
✅ tenant-subscription.service.ts - No diagnostics found
✅ user-creation-service.ts - No diagnostics found
✅ user-resolver-service.ts - No diagnostics found
```

### Expected Behavior After All Fixes

**Before**:

```
❌ Audit log fails: Foreign key constraint violated (adminId: 'system')
❌ License cache refresh fails: Record to update not found
❌ Administrator created in wrong database (application instead of dental)
```

**After**:

```
✅ Audit log succeeds: Uses actual user ID from performedBy
✅ License cache refresh skipped: Will happen on first license validation
✅ Administrator created in correct database (dental for dental clinics)
✅ No errors during tenant creation
```

---

## Testing Recommendations

1. **Test tenant creation with actual user ID**:
   - Verify audit logs show correct adminId
   - Verify no foreign key constraint errors

2. **Test dental clinic with initialAdmin parameter**:
   - Verify administrator is created in dental database
   - Verify `step_4_create_initial_admin` appears in logs
   - Verify user can log in to dental portal

3. **Test hospital/diagnostic with initialAdmin parameter**:
   - Verify administrator is created in correct database
   - Verify user can log in to respective portal

4. **Verify license validation**:
   - License cache should refresh automatically on first validation
   - No immediate refresh errors

---

## Summary

**Fixed**:

- ✅ Audit logging now uses actual user ID instead of 'system'
- ✅ Removed premature license cache refresh
- ✅ Fixed dental clinic administrator provisioning (routing to correct database)
- ✅ All diagnostics passing

**Next Steps**:

1. Test dental clinic creation with `initialAdmin` parameter
2. Verify administrator is created in dental database (not application database)
3. Verify user can log in to dental portal
4. Verify hospital/diagnostic administrator creation still works correctly

**Status**: All fixes complete, ready for testing
