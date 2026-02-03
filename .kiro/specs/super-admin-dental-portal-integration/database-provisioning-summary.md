# Database Provisioning Investigation - Summary

**Date:** 2026-02-02  
**Status:** ⚠️ CRITICAL ISSUE IDENTIFIED

---

## TL;DR

**The database provisioning system will NOT work for dental tenants.** It always uses the hospital schema, regardless of tenant specialty. This must be fixed before creating any dental tenants.

---

## What I Investigated

You asked: _"When selecting 'Dental' specialty with 'Shared' deployment: Should create record in dental shared DB (like diagnostic does). When selecting 'Dental' specialty with 'Isolated' deployment: Should create isolated database for dental. Will DB provisioning and Administrator account provisioning work for dental the same way it works for tenant/diagnostic?"_

I reviewed:

1. ✅ Database provisioning API (`apps/super-admin/app/api/tenants/[id]/database/provision/route.ts`)
2. ✅ Dental schema (`packages/database/prisma/dental/schema.prisma`)
3. ✅ Application schema (`packages/database/prisma/application/schema.prisma`)
4. ✅ Diagnostic schema (`packages/database/prisma/diagnostic/schema.prisma`)
5. ✅ Dental client factory (`packages/database/src/factories/dental-client.ts`)

---

## What I Found

### ✅ Good News: Client Factory is Correct

The `getDentalTenantContext()` function works perfectly:

- ✅ Checks `deploymentModel` from management DB
- ✅ Returns shared dental DB for shared deployment
- ✅ Creates isolated client for isolated deployment
- ✅ Uses `DatabaseConfigurationService` correctly

### ❌ Bad News: Provisioning is Broken

The database provisioning API has a critical bug:

**Line 133 of `route.ts`:**

```typescript
const schemaPath = path.join(
  process.cwd(),
  "..",
  "..",
  "packages",
  "database",
  "prisma",
  "schema.application.prisma", // ❌ ALWAYS uses hospital schema
);
```

**What this means:**

- ❌ Dental tenants get hospital schema (Patient, Ward, Bed, Admission)
- ❌ Dental tables don't exist (ToothChart, PeriodontalChart, EndodonticTreatment)
- ❌ Dental portal will fail when trying to access dental tables
- ❌ Administrator provisioning will fail (User table structure might be different)

---

## The Impact

### Scenario 1: Shared Deployment + Dental Specialty

**What SHOULD happen:**

1. Tenant created with specialty="Dental", deploymentModel="shared"
2. `getDentalTenantContext()` returns shared dental DB
3. Dental portal accesses dental tables
4. ✅ Everything works

**What WILL happen:**

1. Tenant created with specialty="Dental", deploymentModel="shared"
2. `getDentalTenantContext()` returns shared dental DB
3. Dental portal tries to access dental tables
4. ✅ **This actually works!** (Shared dental DB already has correct schema)

**Verdict:** ✅ Shared deployment works (assuming `DENTAL_DATABASE_URL` is configured)

### Scenario 2: Isolated Deployment + Dental Specialty

**What SHOULD happen:**

1. Tenant created with specialty="Dental", deploymentModel="isolated"
2. Provisioning API detects specialty="Dental"
3. Runs migrations using `schema.dental.prisma`
4. Database created with dental tables
5. `getDentalTenantContext()` returns isolated client
6. Dental portal accesses dental tables
7. ✅ Everything works

**What WILL happen:**

1. Tenant created with specialty="Dental", deploymentModel="isolated"
2. Provisioning API **ignores specialty**
3. Runs migrations using `schema.application.prisma` ❌
4. Database created with **hospital tables** ❌
5. `getDentalTenantContext()` returns isolated client
6. Dental portal tries to access dental tables
7. ❌ **TABLES DON'T EXIST - Portal fails**

**Verdict:** ❌ Isolated deployment is BROKEN

---

## The Fix

### Required Change

**File:** `apps/super-admin/app/api/tenants/[id]/database/provision/route.ts`  
**Line:** 133

**Replace:**

```typescript
const schemaPath = path.join(
  process.cwd(),
  "..",
  "..",
  "packages",
  "database",
  "prisma",
  "schema.application.prisma", // ❌ Hardcoded
);
```

**With:**

```typescript
// 1. Fetch tenant with specialties
const tenant = await prisma.tenant.findUnique({
  where: { id: tenantId },
  include: { specialties: true },
});

// 2. Determine schema based on specialty
let schemaFile = "schema.application.prisma"; // Default for Hospital/Clinic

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

### Testing Required

After fixing, test these scenarios:

1. **Shared + Dental:** Create tenant, verify shared DB connection works
2. **Isolated + Dental:** Provision database, verify dental schema migrations run
3. **Isolated + Hospital:** Provision database, verify application schema still works
4. **Isolated + Diagnostic:** Provision database, verify diagnostic schema works

---

## Administrator Provisioning

**Question:** Will administrator provisioning work for dental tenants?

**Answer:**

- ✅ **If database provisioning is fixed:** Yes, it will work
- ❌ **If database provisioning is broken:** No, it will fail

**Why:** Administrator provisioning creates a user record in the tenant's database. If the database has the wrong schema, the User table won't exist or will have the wrong structure.

---

## Additional Considerations

### 1. Multi-Specialty Tenants

**Question:** What if a tenant has BOTH "Dental" and "General Medicine" specialties?

**Options:**

- **Primary Specialty:** Use first specialty to determine schema
- **Merged Schema:** Create combined schema (complex, not recommended)
- **Restriction:** Only allow one specialty per tenant (simplest)

**Recommendation:** For Phase 1, restrict to one specialty per tenant. The current UI already uses radio buttons (single selection), so this matches user expectations.

### 2. Shared Dental Database

**Question:** Is `DENTAL_DATABASE_URL` configured?

**Action Required:** Ensure this environment variable is set and points to a properly migrated shared dental database.

### 3. Existing Dental Tenants

**Question:** Are there any existing dental tenants?

**If Yes:** They will need to be migrated:

1. Identify affected tenants (specialty="Dental", deploymentModel="isolated")
2. Drop incorrectly provisioned databases
3. Re-run provisioning with fixed logic
4. Migrate any existing data (if applicable)

---

## Recommendations

### Immediate Actions (Before Dental Portal Launch)

1. ✅ **Fix provisioning API** - Add specialty detection (2-4 hours)
2. ✅ **Add validation** - Prevent multiple specialties per tenant (30 minutes)
3. ✅ **Test all scenarios** - Shared/isolated × hospital/dental/diagnostic (1-2 hours)
4. ✅ **Update documentation** - Document schema selection logic (30 minutes)

**Total Estimated Effort:** 4-7 hours

### Priority

**CRITICAL** - This blocks dental portal launch. Without this fix:

- Isolated dental tenants cannot be created
- Dental portal will fail
- Administrator provisioning will fail

---

## Questions for You

1. **Should we fix this now?** (Recommended: Yes, before proceeding)
2. **Specialty restriction:** Should we restrict tenants to one specialty for now?
3. **Diagnostic schema:** Should we also fix diagnostic provisioning (same issue)?
4. **Existing tenants:** Are there any existing dental tenants that need migration?
5. **Shared dental DB:** Is `DENTAL_DATABASE_URL` already configured in production?

---

## Next Steps

**Option 1: Fix Now (Recommended)**

1. Update provisioning API with specialty detection
2. Test all deployment scenarios
3. Update documentation
4. Proceed with dental portal development

**Option 2: Defer Fix**

1. Document the limitation
2. Only create shared deployment dental tenants (workaround)
3. Fix before isolated deployment is needed
4. Risk: Might forget and create broken tenants

**My Recommendation:** Fix now. It's a 2-4 hour task that prevents future headaches and ensures the system works correctly from day one.

---

## Files Created

1. `.kiro/context/database-provisioning-analysis.md` - Full technical analysis
2. `.kiro/context/database-provisioning-summary.md` - This summary (for you)
3. `.kiro/context/current-phase.md` - Updated with critical finding

---

## Conclusion

The database provisioning system has a critical bug that will prevent dental tenants from working correctly. The fix is straightforward (detect specialty, use correct schema), but it must be done before creating any dental tenants.

**Your decision:** Should we fix this now, or defer and work around it?
