# Dental Database Provisioning - Analysis & Implementation Plan

**Feature:** Database and Administrator Provisioning for Dental Clinics  
**Organization Type:** `clinic`  
**Specialty:** `Dental`  
**Created:** 2026-02-02

---

## Executive Summary

This document analyzes the current database provisioning and administrator provisioning systems to determine what changes are needed to support dental clinics. The dental portal requires:

1. **Separate database schema** (`packages/database/prisma/dental/schema.prisma`)
2. **Specialty-based detection** (Organization type = "clinic" + Specialty name = "Dental")
3. **Proper context routing** (use `getDentalTenantContext()` instead of `getTenantContext()`)

---

## Current State Analysis

### 1. Specialty Data Structure

**Model:** `Specialty` (Management Database)

```prisma
model Specialty {
  id          String   @id @default(cuid())
  name        String   @unique  ← WE WILL USE THIS FIELD
  description String?
  code        String?
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  tenants     TenantSpecialty[]
}

model TenantSpecialty {
  id          String    @id @default(cuid())
  tenantId    String
  specialtyId String
  assignedAt  DateTime  @default(now())
  specialty   Specialty @relation(...)
  tenant      Tenant    @relation(...)
}
```

**Key Decision:** We will use `specialty.name === 'Dental'` to identify dental clinics.

**Why `name` field?**

- ✅ Human-readable and clear
- ✅ Already unique constraint in database
- ✅ Easy to query and understand
- ✅ Matches user-facing terminology
- ✅ No need for additional code mapping

**Alternative considered:** `code` field

- ❌ Not guaranteed to be populated
- ❌ Requires additional mapping logic
- ❌ Less intuitive for developers

---

## Detection Logic

### How to Identify a Dental Clinic

```typescript
// Step 1: Check organization type
if (tenant.type === "clinic") {
  // Step 2: Check if "Dental" specialty is assigned
  const tenant = await managementDb.tenant.findUnique({
    where: { id: tenantId },
    include: {
      specialties: {
        include: {
          specialty: true, // Include the actual Specialty record
        },
      },
    },
  });

  // Step 3: Check if any specialty has name "Dental"
  const isDental = tenant?.specialties.some(
    (ts) => ts.specialty.name === "Dental",
  );

  if (isDental) {
    // Use dental database context
    const { getDentalTenantContext } = await import("@healthai/database");
    const { db } = await getDentalTenantContext(tenantId);
    // ... dental-specific logic
  } else {
    // Use application database context (regular clinic)
    const { db } = await getTenantContext(tenantId);
    // ... regular clinic logic
  }
}
```

---

## Files Requiring Updates

### 1. `tenant-service.ts`

**Location:** `packages/services/src/platform/tenant-service.ts`  
**Method:** `seedTenantConfiguration()` (Line ~50-200)

**Current Logic:**

```typescript
if (tenant.type === "diagnostic_center") {
  // Diagnostic config
} else {
  // Hospital/clinic config
}
```

**Required Logic:**

```typescript
if (tenant.type === "diagnostic_center") {
  // Diagnostic config
} else if (tenant.type === "clinic") {
  // Check if dental specialty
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

  const isDental = tenantWithSpecialties?.specialties.some(
    (ts) => ts.specialty.name === "Dental",
  );

  if (isDental) {
    // Dental config using getDentalTenantContext
    const { getDentalTenantContext } = await import("@healthai/database");
    const { db } = await getDentalTenantContext(tenant.id);

    const existingConfig = await db.tenantConfig.findUnique({
      where: { tenantId: tenant.id },
    });

    if (!existingConfig) {
      await db.tenantConfig.create({
        data: {
          tenantId: tenant.id,
          tenantName: tenant.name,
          deploymentModel: tenant.deploymentModel,
          superAdminApiUrl: ServiceURLs.superAdmin.api,
          superAdminApiKey: "encrypted_placeholder",
          timezone: tenant.timezone || "UTC",
          workingHoursStart: "09:00",
          workingHoursEnd: "17:00",
          appointmentDuration: tenant.appointmentDuration || 30,
        },
      });
    }
  } else {
    // Hospital/clinic config
    const { db } = await getTenantContext(tenant.id);
    // ... existing logic
  }
} else {
  // Hospital/practice config
}
```

---

### 2. `database-isolation-service.ts`

**Location:** `packages/services/src/infrastructure/database-isolation-service.ts`  
**Method:** `runMigrationsOnDatabase()` (Line ~620)

**Current Logic:**

```typescript
const schemaFileConfig =
  organizationType === "diagnostic_center"
    ? { dir: "diagnostic", file: "schema.prisma" }
    : { dir: "application", file: "schema.prisma" };
```

**Problem:** This method receives `organizationType` parameter, but for dental we need to know the **specialty**, not just the organization type.

**Solution Options:**

#### Option A: Pass Specialty Information (RECOMMENDED)

Update method signature to accept specialty information:

```typescript
public static async runMigrationsOnDatabase(
  connectionString: string,
  attemptRepair: boolean = false,
  organizationType?: string,
  specialtyName?: string  // NEW PARAMETER
): Promise<void>
```

**Updated Logic:**

```typescript
const schemaFileConfig =
  organizationType === "diagnostic_center"
    ? { dir: "diagnostic", file: "schema.prisma" }
    : organizationType === "clinic" && specialtyName === "Dental"
      ? { dir: "dental", file: "schema.prisma" }
      : { dir: "application", file: "schema.prisma" };
```

#### Option B: Detect Specialty Inside Method (ALTERNATIVE)

Query the management database inside the method:

```typescript
let schemaFileConfig: { dir: string; file: string };

if (organizationType === "diagnostic_center") {
  schemaFileConfig = { dir: "diagnostic", file: "schema.prisma" };
} else if (organizationType === "clinic") {
  // Detect if dental by querying tenant specialties
  // Extract tenantId from connection string (complex)
  // Query management DB for specialties
  // Decide schema based on specialty
  schemaFileConfig = isDental
    ? { dir: "dental", file: "schema.prisma" }
    : { dir: "application", file: "schema.prisma" };
} else {
  schemaFileConfig = { dir: "application", file: "schema.prisma" };
}
```

**Recommendation:** Option A (pass specialty parameter) is cleaner and more explicit.

---

### 3. `administrator-provisioning-service.ts`

**Location:** `packages/services/src/platform/administrator-provisioning-service.ts`  
**Method:** `ensureTenantConfiguration()` (Line ~1365)

**Current Logic:**

```typescript
if (tenantType === "diagnostic_center") {
  const { db } = await getDiagnosticTenantContext(tenantId);
  // ... diagnostic logic
} else {
  const { db } = await getTenantContext(tenantId);
  // ... hospital/clinic logic
}
```

**Required Logic:**

```typescript
if (tenantType === "diagnostic_center") {
  const { db } = await getDiagnosticTenantContext(tenantId);
  // ... diagnostic logic
} else if (tenantType === "clinic") {
  // Check if dental specialty
  const tenant = await managementDb.tenant.findUnique({
    where: { id: tenantId },
    include: {
      specialties: {
        include: {
          specialty: true,
        },
      },
    },
  });

  const isDental = tenant?.specialties.some(
    (ts) => ts.specialty.name === "Dental",
  );

  if (isDental) {
    const { getDentalTenantContext } = await import("@healthai/database");
    const { db } = await getDentalTenantContext(tenantId);

    // Check if config exists
    const exists = await db.tenantConfig.findUnique({
      where: { tenantId },
      select: { id: true, tenantId: true /* ... */ },
    });

    if (!exists) {
      await db.tenantConfig.create({
        data: {
          tenantId: tenant.id,
          tenantName: tenant.name,
          deploymentModel: tenant.deploymentModel,
          superAdminApiUrl: ServiceURLs.superAdmin.api,
          superAdminApiKey: "encrypted_placeholder",
          timezone: tenant.timezone || "UTC",
          workingHoursStart: "09:00",
          workingHoursEnd: "17:00",
          appointmentDuration: 30,
        },
      });
    }
  } else {
    const { db } = await getTenantContext(tenantId);
    // ... regular clinic logic
  }
} else {
  const { db } = await getTenantContext(tenantId);
  // ... hospital/practice logic
}
```

**Similar Updates Needed For:**

- `createAdministrator()` - Uses `ensureTenantConfiguration()` internally ✅
- `deactivateAdministrator()` - Line ~400
- `reactivateAdministrator()` - Line ~500
- `resetPassword()` - Line ~600
- `listAdministrators()` - Line ~700

---

## Implementation Strategy

### Recommended Approach: Detect Specialty in Each Method

**Pros:**

- ✅ Simple to implement
- ✅ No changes to method signatures
- ✅ Works with existing code
- ✅ Self-contained logic

**Cons:**

- ⚠️ Requires database query in each method
- ⚠️ Slight performance overhead (~10-20ms per query)

**Performance Impact:**

- Management DB query: ~10-20ms
- Acceptable for admin operations (not high-frequency)
- Can be optimized later with caching if needed

---

## Detailed Implementation Plan

### Phase 1: Update `tenant-service.ts` (30 minutes)

**File:** `packages/services/src/platform/tenant-service.ts`  
**Method:** `seedTenantConfiguration()`

**Steps:**

1. Add specialty detection logic after `tenant.type === "diagnostic_center"` check
2. Query tenant with specialties included
3. Check if any specialty has `name === 'Dental'`
4. If dental, use `getDentalTenantContext()`
5. Create TenantConfig in dental database
6. Test with dental tenant creation

**Code Changes:**

```typescript
// Add after line ~90 (diagnostic_center check)
else if (tenant.type === "clinic") {
  // Fetch tenant with specialties
  const tenantWithSpecialties = await managementDb.tenant.findUnique({
    where: { id: tenant.id },
    include: {
      specialties: {
        include: {
          specialty: true
        }
      }
    }
  })

  const isDental = tenantWithSpecialties?.specialties.some(
    ts => ts.specialty.name === 'Dental'
  )

  if (isDental) {
    console.log(`[TENANT SERVICE] Provisioning dental clinic configuration`)
    const { getDentalTenantContext } = await import('@healthai/database')
    const dentalContext = await getDentalTenantContext(tenant.id)

    // Check if config already exists
    const existingConfig = await dentalContext.db.tenantConfig.findUnique({
      where: { tenantId: tenant.id }
    })

    if (!existingConfig) {
      await dentalContext.db.tenantConfig.create({
        data: {
          tenantId: tenant.id,
          tenantName: tenant.name,
          deploymentModel: tenant.deploymentModel,
          superAdminApiUrl: ServiceURLs.superAdmin.api,
          superAdminApiKey: 'encrypted_placeholder',
          timezone: tenant.timezone || 'UTC',
          workingHoursStart: '09:00',
          workingHoursEnd: '17:00',
          appointmentDuration: tenant.appointmentDuration || 30
        }
      })
      console.log(`[TENANT SERVICE] Dental configuration created successfully`)
    }
  } else {
    // Regular clinic - use application context
    const context = await getTenantContext(tenant.id)
    // ... existing logic
  }
}
```

---

### Phase 2: Update `database-isolation-service.ts` (45 minutes)

**File:** `packages/services/src/infrastructure/database-isolation-service.ts`  
**Method:** `runMigrationsOnDatabase()`

**Steps:**

1. Update method signature to accept `specialtyName` parameter
2. Update schema selection logic
3. Update all callers to pass specialty information
4. Test with dental isolated database provisioning

**Code Changes:**

**Step 1: Update Method Signature**

```typescript
// Line ~620
public static async runMigrationsOnDatabase(
  connectionString: string,
  attemptRepair: boolean = false,
  organizationType?: string,
  specialtyName?: string  // NEW PARAMETER
): Promise<void>
```

**Step 2: Update Schema Selection**

```typescript
// Line ~650
const schemaFileConfig =
  organizationType === "diagnostic_center"
    ? { dir: "diagnostic", file: "schema.prisma" }
    : organizationType === "clinic" && specialtyName === "Dental"
      ? { dir: "dental", file: "schema.prisma" }
      : { dir: "application", file: "schema.prisma" };
```

**Step 3: Update Callers**

**Caller 1:** `tenant-service.ts` (Line ~450)

```typescript
// Before
await DatabaseIsolationService.runMigrationsOnDatabase(
  connectionString,
  false,
  tenant.type,
);

// After
// Detect specialty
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

const specialtyName = tenantWithSpecialties?.specialties.find(
  (ts) => ts.specialty.name === "Dental",
)?.specialty.name;

await DatabaseIsolationService.runMigrationsOnDatabase(
  connectionString,
  false,
  tenant.type,
  specialtyName, // Pass specialty name
);
```

**Caller 2:** `database-isolation-service.ts` (Line ~380 - repairProvisioning)

```typescript
// Before
await this.runMigrationsOnDatabase(connectionString, false, tenant.type);

// After
// Detect specialty
const tenantWithSpecialties = await prisma.tenant.findUnique({
  where: { id: tenantId },
  include: {
    specialties: {
      include: {
        specialty: true,
      },
    },
  },
});

const specialtyName = tenantWithSpecialties?.specialties.find(
  (ts) => ts.specialty.name === "Dental",
)?.specialty.name;

await this.runMigrationsOnDatabase(
  connectionString,
  false,
  tenant.type,
  specialtyName,
);
```

---

### Phase 3: Update `administrator-provisioning-service.ts` (60 minutes)

**File:** `packages/services/src/platform/administrator-provisioning-service.ts`  
**Methods:** Multiple methods need updates

**Steps:**

1. Update `ensureTenantConfiguration()` - Line ~1365
2. Update `deactivateAdministrator()` - Line ~400
3. Update `reactivateAdministrator()` - Line ~500
4. Update `resetPassword()` - Line ~600
5. Update `listAdministrators()` - Line ~700
6. Test all administrator operations with dental tenant

**Code Changes:**

**Method 1: `ensureTenantConfiguration()`**

```typescript
// Line ~1365
private static async ensureTenantConfiguration(tenantId: string, tenantType: string): Promise<void> {
  console.log(`[ADMIN PROVISIONING] Ensuring tenant configuration exists for ${tenantId} (Type: ${tenantType})`)

  try {
    const { getTenantContext, getDiagnosticTenantContext } = await import('@healthai/database')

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

    if (!tenant) {
      throw new Error(`Tenant ${tenantId} not found`)
    }

    if (tenantType === 'diagnostic_center') {
      // ... existing diagnostic logic
    } else if (tenantType === 'clinic') {
      // Check if dental
      const isDental = tenant.specialties.some(
        ts => ts.specialty.name === 'Dental'
      )

      if (isDental) {
        console.log(`[ADMIN PROVISIONING] Detected dental clinic, using dental context`)
        const { getDentalTenantContext } = await import('@healthai/database')
        const { db } = await getDentalTenantContext(tenantId)

        const exists = await db.tenantConfig.findUnique({
          where: { tenantId },
          select: {
            id: true,
            tenantId: true,
            tenantName: true,
            deploymentModel: true,
            superAdminApiUrl: true,
            superAdminApiKey: true,
            timezone: true,
            workingHoursStart: true,
            workingHoursEnd: true,
            appointmentDuration: true,
            createdAt: true,
            updatedAt: true
          }
        })

        if (!exists) {
          console.log(`[ADMIN PROVISIONING] Configuration missing, creating for Dental Clinic...`)
          await db.tenantConfig.create({
            data: {
              tenantId: tenant.id,
              tenantName: tenant.name,
              deploymentModel: tenant.deploymentModel,
              superAdminApiUrl: ServiceURLs.superAdmin.api,
              superAdminApiKey: 'encrypted_placeholder',
              timezone: tenant.timezone || 'UTC',
              workingHoursStart: '09:00',
              workingHoursEnd: '17:00',
              appointmentDuration: 30
            }
          })
          console.log(`[ADMIN PROVISIONING] Dental configuration created successfully.`)
        }
      } else {
        // Regular clinic - use application context
        const { db } = await getTenantContext(tenantId)
        // ... existing logic
      }
    } else {
      // Hospital/practice - use application context
      const { db } = await getTenantContext(tenantId)
      // ... existing logic
    }
  } catch (error) {
    console.error(`[ADMIN PROVISIONING] Critical Error in ensureTenantConfiguration:`, error)
    throw error
  }
}
```

**Method 2-5:** Similar pattern for other methods

- Query tenant with specialties
- Check if `specialty.name === 'Dental'`
- Use `getDentalTenantContext()` if dental
- Use `getTenantContext()` if not dental

---

## Testing Plan

### Unit Tests

**File:** `packages/services/__tests__/platform/administrator-provisioning-service.test.ts`

**Test Cases:**

1. ✅ Create dental tenant with admin
2. ✅ Verify TenantConfig created in dental database
3. ✅ Verify User created in dental database
4. ✅ Verify AuthIdentity created in management database
5. ✅ Verify dental users isolated from hospital users
6. ✅ Verify dental context used (not application context)
7. ✅ Verify specialty detection logic works correctly
8. ✅ Verify non-dental clinics still use application context

### Integration Tests

**File:** `packages/services/__tests__/integration/dental-provisioning.test.ts`

**Test Cases:**

1. ✅ End-to-end tenant creation from super-admin wizard
2. ✅ Verify correct schema applied (dental vs application)
3. ✅ Administrator can log in to dental portal
4. ✅ Session created in dental database
5. ✅ Tenant isolation enforced
6. ✅ Password reset works for dental users
7. ✅ Specialty-based routing works correctly

### Manual Testing Checklist

- [ ] Create dental clinic from super-admin wizard
- [ ] Select "Clinic" as organization type
- [ ] Select "Dental" specialty
- [ ] Choose "Shared" deployment
- [ ] Verify TenantConfig created in `healthai_dental` database
- [ ] Verify administrator created successfully
- [ ] Log in as administrator
- [ ] Verify session works correctly
- [ ] Create dental clinic with "Isolated" deployment
- [ ] Verify separate database provisioned with dental schema
- [ ] Verify migrations applied correctly
- [ ] Test all administrator operations (deactivate, reactivate, reset password)

---

## Risk Assessment

### Low Risk

- ✅ Dental schema already exists and is tested
- ✅ `getDentalTenantContext()` already implemented
- ✅ Pattern already proven with diagnostic centers
- ✅ No breaking changes to existing functionality

### Medium Risk

- ⚠️ Performance impact of specialty queries (mitigated by low frequency)
- ⚠️ Need to update multiple service files (mitigated by clear plan)

### Mitigation Strategies

1. **Performance:** Specialty queries are only for admin operations (low frequency)
2. **Testing:** Comprehensive test suite before deployment
3. **Rollback:** Changes are additive, easy to revert if needed
4. **Monitoring:** Add logging for dental-specific operations

---

## Success Criteria

1. ✅ Dental clinics can be created from super-admin wizard
2. ✅ Correct database schema applied (dental vs application)
3. ✅ TenantConfig created in correct database
4. ✅ Administrators can be created for dental clinics
5. ✅ All administrator operations work (create, deactivate, reactivate, reset)
6. ✅ Tenant isolation enforced
7. ✅ No breaking changes to existing functionality
8. ✅ All tests passing

---

## Timeline Estimate

- **Phase 1:** Update `tenant-service.ts` - 30 minutes
- **Phase 2:** Update `database-isolation-service.ts` - 45 minutes
- **Phase 3:** Update `administrator-provisioning-service.ts` - 60 minutes
- **Testing:** Unit + Integration tests - 45 minutes
- **Manual Testing:** End-to-end verification - 30 minutes

**Total Estimated Time:** 3.5 hours

---

## Next Steps

1. **Review this plan** with the team
2. **Approve implementation approach**
3. **Begin Phase 1** (tenant-service.ts)
4. **Test Phase 1** before moving to Phase 2
5. **Continue with Phases 2 and 3**
6. **Run full test suite**
7. **Manual testing**
8. **Deploy to staging**
9. **Production deployment**

---

## Key Decision Summary

### Field Used for Dental Detection

**Decision:** Use `specialty.name === 'Dental'`

**Rationale:**

- Human-readable and clear
- Already unique in database
- Easy to query and understand
- Matches user-facing terminology
- No additional mapping needed

### Implementation Approach

**Decision:** Detect specialty in each method (Option 1)

**Rationale:**

- Simple to implement
- No changes to method signatures
- Works with existing code
- Performance impact acceptable for admin operations

---

**Status:** Ready for Implementation  
**Estimated Effort:** 3.5 hours  
**Complexity:** Medium (multiple files, but clear pattern)  
**Risk Level:** Low (proven pattern from diagnostic centers)
