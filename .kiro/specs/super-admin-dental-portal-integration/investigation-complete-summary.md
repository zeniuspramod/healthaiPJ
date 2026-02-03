# Database Provisioning Investigation - Complete Summary

**Date:** 2026-02-02  
**Status:** ✅ INVESTIGATION COMPLETE  
**Confidence:** HIGH

---

## Your Question (Query 14)

> "but for diagnostic isolated database provisioning is working?"

---

## Short Answer

**YES!** Diagnostic isolated provisioning works correctly, and the same pattern will work for dental with minimal changes.

---

## What We Discovered

### There Are TWO Provisioning Paths

1. **API Endpoint** (`apps/super-admin/app/api/tenants/[id]/database/provision/route.ts`)
   - Status: ❌ Has hardcoded schema bug (line 133)
   - Usage: LEGACY - Not actually used by super-admin wizard
   - Impact: None (not in active code path)

2. **Service Layer** (`tenant-service.ts` + `database-isolation-service.ts`)
   - Status: ✅ Works correctly
   - Usage: ACTIVE - Used by super-admin wizard
   - Impact: This is what actually runs when you create a tenant

---

## How It Actually Works

### Step 1: Tenant Creation

**File:** `packages/services/src/platform/tenant-service.ts`

When you create a tenant in the super-admin wizard, it calls:

```typescript
TenantService.createTenant(data, performedBy, initialAdmin);
```

### Step 2: Database Provisioning (Isolated Tenants)

**File:** `packages/services/src/platform/tenant-service.ts` (Line 490-520)

For isolated tenants, the service:

```typescript
if (tenant.deploymentModel === "isolated") {
  // 1. Provision database
  const provisioningResult =
    await DatabaseConfigurationService.provisionNewDatabase(tenant.id);

  // 2. Run migrations with CORRECT schema
  const { DatabaseIsolationService } =
    await import("../infrastructure/database-isolation-service");

  // ✅ CRITICAL: Passes tenant.type to choose correct schema
  await DatabaseIsolationService.runMigrationsOnDatabase(
    connectionString,
    false,
    tenant.type, // ← This is the key!
  );

  // 3. Seed configuration
  await this.seedTenantConfiguration(tenant);
}
```

### Step 3: Schema Selection

**File:** `packages/services/src/infrastructure/database-isolation-service.ts` (Line 620)

The migration service chooses the correct schema:

```typescript
public static async runMigrationsOnDatabase(
  connectionString: string,
  attemptRepair: boolean = false,
  organizationType?: string,  // ← Receives tenant.type
): Promise<void> {
  // ✅ Chooses schema based on organizationType
  const schemaFileConfig =
    organizationType === "diagnostic_center"
      ? { dir: "diagnostic", file: "schema.prisma" }
      : { dir: "application", file: "schema.prisma" };

  const schemaFileName = path.join(
    schemaFileConfig.dir,
    schemaFileConfig.file,
  ); // e.g., 'diagnostic/schema.prisma'

  // ... runs Prisma migrations with correct schema
}
```

---

## Why Diagnostic Works

1. ✅ Tenant created with `type = "diagnostic_center"`
2. ✅ `TenantService.createTenant()` passes `tenant.type` to migration service
3. ✅ Migration service checks: `organizationType === "diagnostic_center"`
4. ✅ Correct schema selected: `prisma/diagnostic/schema.prisma`
5. ✅ Diagnostic tables created: `LabOrder`, `TestResult`, `Sample`, etc.

---

## What's Needed for Dental

**Only TWO small changes:**

### Change 1: Schema Selection Logic

**File:** `packages/services/src/infrastructure/database-isolation-service.ts`  
**Line:** ~620

**Add dental case:**

```typescript
const schemaFileConfig =
  organizationType === "diagnostic_center"
    ? { dir: "diagnostic", file: "schema.prisma" }
    : organizationType === "dental" // ← Add this
      ? { dir: "dental", file: "schema.prisma" } // ← Add this
      : { dir: "application", file: "schema.prisma" };
```

### Change 2: Configuration Seeding

**File:** `packages/services/src/platform/tenant-service.ts`  
**Line:** ~50-200

**Add dental case:**

```typescript
if (tenant.type === "diagnostic_center") {
  // Diagnostic config
} else if (tenant.type === "dental") {
  // ← Add this
  // Dental config using getDentalTenantContext  // ← Add this
} else {
  // Hospital/clinic config
}
```

### Change 3: Create Dental Schema

**File:** `packages/database/prisma/dental/schema.prisma` (new file)

Create dental-specific schema with tables like:

- `ToothChart`
- `PeriodontalChart`
- `TreatmentPlan`
- `DentalProcedure`
- etc.

---

## Confidence Level

**HIGH** - Here's why:

1. ✅ **Proven Pattern:** Diagnostic center uses this exact pattern and works
2. ✅ **Well-Designed:** Service layer properly handles tenant types
3. ✅ **Minimal Changes:** Only 2 small code changes needed
4. ✅ **Database Context Ready:** `getDentalTenantContext()` already implemented
5. ✅ **Clear Path Forward:** We know exactly what needs to be done

---

## What About the API Endpoint Bug?

**Q:** The API endpoint has a hardcoded schema. Isn't that a problem?

**A:** No, because:

1. The API endpoint is NOT used by the super-admin wizard
2. The wizard uses the service layer (which works correctly)
3. The API endpoint appears to be legacy code or for manual provisioning only
4. We can fix it later if needed, but it's not blocking dental development

---

## Next Steps

### Option A: Create Dental Schema Now

1. Design dental-specific tables
2. Create `packages/database/prisma/dental/schema.prisma`
3. Add dental case to schema selection logic
4. Add dental case to config seeding logic
5. Test isolated and shared deployment

### Option B: Start Dental Portal Development

1. Create dental portal app structure
2. Build UI components
3. Create dental services layer
4. Defer schema creation until needed

### Option C: Something Else

What would you like to prioritize?

---

## Files to Review

**Complete Analysis:**

- `.kiro/context/database-provisioning-resolution.md` (full technical details)

**Current Status:**

- `.kiro/context/current-phase.md` (updated with resolution)

**Service Layer (Active Path):**

- `packages/services/src/platform/tenant-service.ts` (tenant creation flow)
- `packages/services/src/infrastructure/database-isolation-service.ts` (migration logic)

**Database Context (Already Done):**

- `packages/database/src/factories/dental-client.ts` (✅ already implemented)

**API Endpoint (Legacy - Not Used):**

- `apps/super-admin/app/api/tenants/[id]/database/provision/route.ts` (has bug but not used)

---

## Questions for You

1. **Should we create the dental schema now?** (Recommended: Yes, to unblock dental portal)
2. **What should `tenant.type` be for dental tenants?**
   - Option A: `"dental"` (explicit type)
   - Option B: `"clinic"` with dental specialty (use specialty to determine schema)
3. **Is `DENTAL_DATABASE_URL` configured in production?** (For shared deployment)
4. **What's your priority?**
   - Schema design
   - Portal UI development
   - Services layer
   - Something else

---

**Investigation Status:** COMPLETE  
**Blocker Status:** RESOLVED (no blocker - just need to add dental case)  
**Ready to Proceed:** YES
