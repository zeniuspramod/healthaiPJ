# Dental Provisioning - Action Plan

**Date:** 2026-02-02  
**Status:** Ready to Implement  
**Estimated Effort:** 1-2 hours

---

## User Clarification

**Organization Type:** `"clinic"`  
**Specialty:** `"Dental"`  
**Schema:** ✅ Already exists at `packages/database/prisma/dental/schema.prisma`

---

## Required Changes

### Change 1: Schema Selection Logic

**File:** `packages/services/src/infrastructure/database-isolation-service.ts`  
**Line:** ~620  
**Estimated Time:** 30 minutes

**Current Code:**

```typescript
const schemaFileConfig =
  organizationType === "diagnostic_center"
    ? { dir: "diagnostic", file: "schema.prisma" }
    : { dir: "application", file: "schema.prisma" };
```

**Required Change:**

Since organization type is `"clinic"` and we need to detect dental specialty, we need to:

**Option A: Pass specialty information to the function**

```typescript
public static async runMigrationsOnDatabase(
  connectionString: string,
  attemptRepair: boolean = false,
  organizationType?: string,
  specialties?: string[],  // ← Add this parameter
): Promise<void> {
  // Schema selection
  const schemaFileConfig =
    organizationType === "diagnostic_center"
      ? { dir: "diagnostic", file: "schema.prisma" }
      : specialties?.includes("Dental")  // ← Check for dental specialty
      ? { dir: "dental", file: "schema.prisma" }
      : { dir: "application", file: "schema.prisma" };

  // ... rest of code
}
```

**Option B: Fetch tenant specialties inside the function**

```typescript
public static async runMigrationsOnDatabase(
  connectionString: string,
  attemptRepair: boolean = false,
  organizationType?: string,
  tenantId?: string,  // ← Add tenantId parameter
): Promise<void> {
  // Fetch tenant with specialties if tenantId provided
  let specialties: string[] = [];
  if (tenantId) {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        specialties: {
          include: {
            specialty: true
          }
        }
      }
    });
    specialties = tenant?.specialties.map(ts => ts.specialty.name) || [];
  }

  // Schema selection
  const schemaFileConfig =
    organizationType === "diagnostic_center"
      ? { dir: "diagnostic", file: "schema.prisma" }
      : specialties.includes("Dental")  // ← Check for dental specialty
      ? { dir: "dental", file: "schema.prisma" }
      : { dir: "application", file: "schema.prisma" };

  // ... rest of code
}
```

**Recommendation:** Option B (fetch inside function) - cleaner API, less parameter passing

---

### Change 2: Update Caller to Pass tenantId

**File:** `packages/services/src/platform/tenant-service.ts`  
**Line:** ~520  
**Estimated Time:** 5 minutes

**Current Code:**

```typescript
await DatabaseIsolationService.runMigrationsOnDatabase(
  connectionString,
  false,
  tenant.type,
);
```

**Required Change:**

```typescript
await DatabaseIsolationService.runMigrationsOnDatabase(
  connectionString,
  false,
  tenant.type,
  tenant.id, // ← Add tenantId parameter
);
```

---

### Change 3: Configuration Seeding

**File:** `packages/services/src/platform/tenant-service.ts`  
**Line:** ~50-200  
**Estimated Time:** 30 minutes

**Current Code:**

```typescript
if (tenant.type === "diagnostic_center") {
  // Diagnostic config
  const { getDiagnosticTenantContext } = await import("@healthai/database");
  const diagnosticContext = await getDiagnosticTenantContext(tenant.id);
  // ... create config
} else {
  // Hospital/clinic config
  const context = await getTenantContext(tenant.id);
  // ... create config
}
```

**Required Change:**

Need to check if clinic has dental specialty:

```typescript
// Fetch tenant with specialties
const tenantWithSpecialties = await managementDb.tenant.findUnique({
  where: { id: tenant.id },
  include: {
    specialties: {
      include: {
        specialty: true,
      },
    },
  },
});

const specialtyNames =
  tenantWithSpecialties?.specialties.map((ts) => ts.specialty.name) || [];
const isDental = specialtyNames.includes("Dental");

if (tenant.type === "diagnostic_center") {
  // Diagnostic config
  const { getDiagnosticTenantContext } = await import("@healthai/database");
  const diagnosticContext = await getDiagnosticTenantContext(tenant.id);
  // ... create diagnostic config
} else if (isDental) {
  // ← Add this check
  // Dental config
  const { getDentalTenantContext } = await import("@healthai/database");
  const dentalContext = await getDentalTenantContext(tenant.id);
  // ... create dental config
} else {
  // Hospital/clinic config
  const context = await getTenantContext(tenant.id);
  // ... create hospital/clinic config
}
```

---

### Change 4: Update repairProvisioning (Optional but Recommended)

**File:** `packages/services/src/infrastructure/database-isolation-service.ts`  
**Line:** ~350  
**Estimated Time:** 5 minutes

**Current Code:**

```typescript
await this.runMigrationsOnDatabase(connectionString, false, tenant.type);
```

**Required Change:**

```typescript
await this.runMigrationsOnDatabase(
  connectionString,
  false,
  tenant.type,
  tenant.id,
);
```

---

## Implementation Steps

### Step 1: Update runMigrationsOnDatabase Method

1. Open `packages/services/src/infrastructure/database-isolation-service.ts`
2. Find `runMigrationsOnDatabase` method (line ~600)
3. Add `tenantId?: string` parameter
4. Add logic to fetch tenant specialties
5. Update schema selection to check for "Dental" specialty

### Step 2: Update Callers

1. Open `packages/services/src/platform/tenant-service.ts`
2. Find call to `runMigrationsOnDatabase` (line ~520)
3. Add `tenant.id` as fourth parameter
4. Find `repairProvisioning` call (if exists)
5. Add `tenant.id` as fourth parameter

### Step 3: Update Configuration Seeding

1. Stay in `packages/services/src/platform/tenant-service.ts`
2. Find `seedTenantConfiguration` method (line ~50)
3. Add logic to fetch tenant specialties
4. Add dental case to if/else chain

### Step 4: Test

1. Create isolated clinic tenant with dental specialty
2. Verify dental schema migrations run
3. Verify dental config is created
4. Create shared clinic tenant with dental specialty
5. Verify dental config is created in shared DB

---

## Testing Checklist

### Isolated Deployment - Dental Clinic

- [ ] Create clinic tenant with "Dental" specialty and "isolated" deployment
- [ ] Verify database is created (e.g., `tenant_abc123`)
- [ ] Verify dental schema migrations run (check for ToothChart, PeriodontalChart tables)
- [ ] Verify TenantConfig is created in dental database
- [ ] Verify administrator can be created
- [ ] Verify dental portal can connect and query data

### Shared Deployment - Dental Clinic

- [ ] Create clinic tenant with "Dental" specialty and "shared" deployment
- [ ] Verify TenantConfig is created in shared dental database
- [ ] Verify administrator can be created
- [ ] Verify dental portal can connect and query data

### Isolated Deployment - Regular Clinic (Non-Dental)

- [ ] Create clinic tenant WITHOUT dental specialty and "isolated" deployment
- [ ] Verify application schema migrations run (not dental schema)
- [ ] Verify TenantConfig is created in application database

### Diagnostic Center (Regression Test)

- [ ] Create diagnostic center tenant with "isolated" deployment
- [ ] Verify diagnostic schema migrations still run correctly
- [ ] Verify diagnostic config is created

---

## Code Changes Summary

**Files to Modify:**

1. `packages/services/src/infrastructure/database-isolation-service.ts`
   - Add `tenantId` parameter to `runMigrationsOnDatabase()`
   - Add logic to fetch tenant specialties
   - Update schema selection to check for "Dental" specialty

2. `packages/services/src/platform/tenant-service.ts`
   - Update `runMigrationsOnDatabase()` calls to pass `tenant.id`
   - Update `seedTenantConfiguration()` to check for dental specialty
   - Add dental case to config seeding logic

**Estimated Lines of Code:** ~50 lines added/modified  
**Estimated Time:** 1-2 hours (including testing)

---

## Rollback Plan

If issues occur:

1. Revert changes to both files
2. Dental tenants will fall back to application schema (hospital tables)
3. Can manually fix affected tenants using `repairProvisioning()`

---

## Success Criteria

- [ ] Isolated dental clinic tenants get dental schema
- [ ] Shared dental clinic tenants get dental config in shared DB
- [ ] Non-dental clinic tenants still get application schema
- [ ] Diagnostic center tenants still work correctly
- [ ] All tests passing
- [ ] No breaking changes to existing functionality

---

## Next Steps After Implementation

1. **Test thoroughly** - All deployment scenarios
2. **Update documentation** - Document dental provisioning flow
3. **Create dental portal app** - Now that backend is ready
4. **Build dental services layer** - Patient, appointment, tooth chart, etc.
5. **Build dental UI** - Patient list, appointment calendar, tooth chart, etc.

---

## Questions?

If you encounter issues:

1. Check tenant specialties are correctly saved in database
2. Verify `getDentalTenantContext()` works correctly
3. Check database connection string is correct
4. Verify dental schema file exists and is valid
5. Check Prisma migrations output for errors

---

**Status:** Ready to Implement  
**Blocker:** None  
**Risk:** Low (proven pattern with diagnostic center)  
**Estimated Time:** 1-2 hours
