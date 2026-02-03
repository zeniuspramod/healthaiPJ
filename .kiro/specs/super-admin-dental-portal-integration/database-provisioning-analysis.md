# Database Provisioning Analysis for Dental Tenants

**Date:** 2026-02-02  
**Status:** ⚠️ CRITICAL ISSUE IDENTIFIED  
**Priority:** HIGH

---

## Executive Summary

**FINDING:** The current database provisioning system will NOT work correctly for dental tenants. It only provisions the application (hospital) schema, regardless of tenant specialty.

**IMPACT:**

- Dental tenants with isolated databases will get the wrong schema
- Dental tenants with shared deployment will connect to the wrong database
- Dental-specific tables (ToothChart, PeriodontalChart, etc.) will not exist

**REQUIRED ACTION:** Database provisioning logic must be updated to detect tenant specialty and provision the correct schema.

---

## Current Implementation Analysis

### 1. Database Provisioning API

**File:** `apps/super-admin/app/api/tenants/[id]/database/provision/route.ts`

**Current Behavior:**

```typescript
// Line 133 - HARDCODED to application schema
const schemaPath = path.join(
  process.cwd(),
  "..",
  "..",
  "packages",
  "database",
  "prisma",
  "schema.application.prisma", // ❌ ALWAYS uses application schema
);
```

**What it does:**

1. Creates isolated database (or connects to existing)
2. Runs Prisma migrations using `schema.application.prisma`
3. Creates `TenantConfig` record in the database

**What it DOESN'T do:**

- ❌ Check tenant specialty
- ❌ Choose schema based on specialty
- ❌ Run dental schema migrations for dental tenants
- ❌ Run diagnostic schema migrations for diagnostic tenants

---

## Schema Structure

### Application Schema (Hospital/Clinic)

**File:** `packages/database/prisma/application/schema.prisma`  
**Database URL:** `APPLICATION_DATABASE_URL`  
**Models:** Patient, Appointment, MedicalRecord, Ward, Bed, Admission, etc.

### Dental Schema (Dental Practice)

**File:** `packages/database/prisma/dental/schema.prisma`  
**Database URL:** `DENTAL_DATABASE_URL`  
**Models:** Patient, ToothChart, ToothStatus, PeriodontalChart, EndodonticTreatment, OrthodonticTreatment, etc.

### Diagnostic Schema (Lab/Diagnostic Center)

**File:** `packages/database/prisma/diagnostic/schema.prisma`  
**Database URL:** `DIAGNOSTIC_DATABASE_URL`  
**Models:** Patient, LabTest, LabOrder, LabResult, Appointment, ImagingOrder, etc.

---

## Deployment Models

### Shared Deployment

**Hospital/Clinic:**

- Uses `APPLICATION_DATABASE_URL`
- Connects to shared application database
- ✅ Works correctly

**Diagnostic Center:**

- Uses `DIAGNOSTIC_DATABASE_URL`
- Connects to shared diagnostic database
- ✅ Works correctly (diagnostic has its own shared DB)

**Dental Practice:**

- Should use `DENTAL_DATABASE_URL`
- Should connect to shared dental database
- ❌ **PROBLEM:** `getDentalTenantContext()` expects `DENTAL_DATABASE_URL` to be set
- ❌ **PROBLEM:** No provisioning step sets this up

### Isolated Deployment

**Hospital/Clinic:**

- Provisioning creates isolated database
- Runs `schema.application.prisma` migrations
- ✅ Works correctly

**Diagnostic Center:**

- Provisioning creates isolated database
- Should run `schema.diagnostic.prisma` migrations
- ❓ **UNKNOWN:** Does it run diagnostic schema or application schema?

**Dental Practice:**

- Provisioning creates isolated database
- Should run `schema.dental.prisma` migrations
- ❌ **PROBLEM:** Currently runs `schema.application.prisma` migrations
- ❌ **RESULT:** Dental tables won't exist, dental portal will fail

---

## Client Factory Analysis

### Dental Client Factory

**File:** `packages/database/src/factories/dental-client.ts`

```typescript
export async function getDentalTenantContext(tenantId: string) {
  const tenant = await managementDb.tenant.findUnique({
    where: { id: tenantId },
    select: { deploymentModel: true },
  });

  if (tenant.deploymentModel === "shared") {
    // ✅ Returns shared dental database
    return { db: sharedDentalDb, tenantId };
  } else {
    // ✅ Creates isolated client using DatabaseConfigurationService
    const config =
      await DatabaseConfigurationService.getConfiguration(tenantId);
    const client = new DentalClient({
      datasources: { db: { url: connectionString } },
    });
    return { db: client, tenantId };
  }
}
```

**Analysis:**

- ✅ Logic is correct - checks deploymentModel
- ✅ Returns shared DB for shared deployment
- ✅ Creates isolated client for isolated deployment
- ❌ **PROBLEM:** Isolated database won't have dental schema if provisioning ran application schema

---

## The Root Cause

### Provisioning Flow (Current)

```
1. Super admin creates tenant with specialty="Dental"
   ↓
2. Super admin provisions database (isolated or existing)
   ↓
3. Provisioning API runs migrations
   ↓
4. ❌ ALWAYS uses schema.application.prisma
   ↓
5. Database created with hospital tables (Patient, Ward, Bed, etc.)
   ↓
6. Dental portal tries to access ToothChart, PeriodontalChart, etc.
   ↓
7. ❌ TABLES DON'T EXIST - Portal fails
```

### What SHOULD Happen

```
1. Super admin creates tenant with specialty="Dental"
   ↓
2. Super admin provisions database (isolated or existing)
   ↓
3. Provisioning API detects tenant specialty
   ↓
4. ✅ Uses schema.dental.prisma for dental tenants
   ↓
5. Database created with dental tables (ToothChart, PeriodontalChart, etc.)
   ↓
6. Dental portal accesses dental tables
   ↓
7. ✅ SUCCESS - Portal works correctly
```

---

## Required Changes

### 1. Update Provisioning API

**File:** `apps/super-admin/app/api/tenants/[id]/database/provision/route.ts`

**Change Required:**

```typescript
// BEFORE (Line 133):
const schemaPath = path.join(
  process.cwd(),
  "..",
  "..",
  "packages",
  "database",
  "prisma",
  "schema.application.prisma", // ❌ Hardcoded
);

// AFTER:
// 1. Fetch tenant with specialties
const tenant = await prisma.tenant.findUnique({
  where: { id: tenantId },
  include: { specialties: true },
});

// 2. Determine schema based on specialty
let schemaFile = "schema.application.prisma"; // Default

if (tenant.specialties.some((s) => s.specialty.name === "Dental")) {
  schemaFile = "schema.dental.prisma";
} else if (tenant.type === "diagnostic_center") {
  schemaFile = "schema.diagnostic.prisma";
}

// 3. Use determined schema
const schemaPath = path.join(
  process.cwd(),
  "..",
  "..",
  "packages",
  "database",
  "prisma",
  schemaFile, // ✅ Dynamic based on specialty
);
```

### 2. Handle Multiple Specialties

**Question:** What if a tenant has BOTH "Dental" and "General Medicine" specialties?

**Options:**

1. **Primary Specialty:** Use the first/primary specialty to determine schema
2. **Merged Schema:** Create a combined schema (complex, not recommended)
3. **Restriction:** Only allow one specialty per tenant (simplest)

**Recommendation:** For Phase 1, restrict to one specialty per tenant. This matches the current UI (radio buttons, not checkboxes).

### 3. Update Shared Database Setup

**For Shared Deployment:**

- Ensure `DENTAL_DATABASE_URL` environment variable is set
- Ensure shared dental database exists and is migrated
- Update deployment documentation

---

## Testing Requirements

### Test Cases

1. **Shared Deployment - Dental:**
   - Create tenant with specialty="Dental", deploymentModel="shared"
   - Verify `getDentalTenantContext()` returns shared dental DB
   - Verify dental tables exist and are accessible

2. **Isolated Deployment - Dental:**
   - Create tenant with specialty="Dental", deploymentModel="isolated"
   - Provision database
   - Verify `schema.dental.prisma` migrations were run
   - Verify dental tables exist (ToothChart, PeriodontalChart, etc.)
   - Verify `getDentalTenantContext()` returns isolated client
   - Verify dental portal can access tables

3. **Isolated Deployment - Hospital:**
   - Create tenant with type="Hospital", deploymentModel="isolated"
   - Provision database
   - Verify `schema.application.prisma` migrations were run
   - Verify hospital tables exist (Ward, Bed, Admission, etc.)

4. **Isolated Deployment - Diagnostic:**
   - Create tenant with type="Diagnostic Center", deploymentModel="isolated"
   - Provision database
   - Verify `schema.diagnostic.prisma` migrations were run
   - Verify diagnostic tables exist (LabTest, LabOrder, etc.)

---

## Administrator Provisioning

**Question:** Does administrator provisioning work for dental tenants?

**Analysis:**

- Administrator provisioning happens AFTER database provisioning
- It creates a user record in the tenant's database
- Uses the same database connection that was just provisioned

**Conclusion:**

- ✅ If database provisioning is fixed, administrator provisioning will work
- ❌ If database provisioning uses wrong schema, administrator provisioning will fail (User table won't exist or will have wrong structure)

---

## Migration Path

### For Existing Tenants

If any dental tenants have already been created with the wrong schema:

1. **Identify affected tenants:**

   ```sql
   SELECT t.id, t.name, ts.specialty_id
   FROM tenants t
   JOIN tenant_specialties ts ON t.id = ts.tenant_id
   JOIN specialties s ON ts.specialty_id = s.id
   WHERE s.name = 'Dental'
   AND t.deployment_model = 'isolated'
   ```

2. **For each affected tenant:**
   - Drop the incorrectly provisioned database
   - Re-run provisioning with fixed logic
   - Migrate any existing data (if applicable)

---

## Recommendations

### Immediate Actions (Before Dental Portal Launch)

1. ✅ **Fix provisioning API** to detect specialty and use correct schema
2. ✅ **Add validation** to prevent multiple specialties per tenant (for now)
3. ✅ **Test all deployment scenarios** (shared/isolated × hospital/dental/diagnostic)
4. ✅ **Update documentation** with schema selection logic

### Future Enhancements

1. **Multi-specialty support:** Allow tenants to have multiple specialties with merged schemas
2. **Schema versioning:** Track which schema version each tenant is using
3. **Migration tools:** Automated tools to migrate tenants between schemas

---

## Next Steps

1. **User Confirmation:** Confirm understanding of the issue and proposed solution
2. **Implementation:** Update provisioning API with specialty detection
3. **Testing:** Run comprehensive tests for all deployment scenarios
4. **Documentation:** Update deployment guides and architecture docs

---

## Questions for User

1. **Specialty Restriction:** Should we restrict tenants to one specialty for now?
2. **Diagnostic Schema:** Should we also fix diagnostic provisioning (same issue)?
3. **Existing Tenants:** Are there any existing dental tenants that need migration?
4. **Shared Dental DB:** Is `DENTAL_DATABASE_URL` already configured in production?

---

## Files to Modify

1. `apps/super-admin/app/api/tenants/[id]/database/provision/route.ts` - Add specialty detection
2. `apps/super-admin/components/super-admin/wizard-steps/specialties-step.tsx` - Ensure single selection (if restricting)
3. `.env.example` - Document `DENTAL_DATABASE_URL` requirement
4. `documentation/` - Update deployment guides

---

## Conclusion

**The database provisioning system MUST be updated before launching the dental portal.** Without this fix:

- Isolated dental tenants will have the wrong schema
- Dental portal will fail to access required tables
- Administrator provisioning will fail

**Estimated Effort:** 2-4 hours (implementation + testing)  
**Risk Level:** HIGH - Blocks dental portal launch  
**Priority:** CRITICAL - Must fix before any dental tenant creation
