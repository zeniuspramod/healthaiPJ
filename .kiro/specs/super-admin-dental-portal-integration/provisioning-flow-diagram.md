# Database Provisioning Flow Diagram

**Date:** 2026-02-02

---

## Two Provisioning Paths

```
┌─────────────────────────────────────────────────────────────────┐
│                    SUPER-ADMIN WIZARD                            │
│                  (Create Tenant Button)                          │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         │ Which path does it use?
                         │
         ┌───────────────┴───────────────┐
         │                               │
         ▼                               ▼
┌─────────────────────┐         ┌─────────────────────┐
│   PATH 1: API       │         │  PATH 2: SERVICE    │
│   (LEGACY)          │         │  (ACTIVE)           │
└─────────────────────┘         └─────────────────────┘
         │                               │
         │ ❌ NOT USED                   │ ✅ ACTUALLY USED
         │                               │
         ▼                               ▼
┌─────────────────────┐         ┌─────────────────────┐
│ route.ts            │         │ TenantService       │
│ Line 133:           │         │ .createTenant()     │
│ HARDCODED           │         │                     │
│ application schema  │         │ Passes tenant.type  │
└─────────────────────┘         └──────────┬──────────┘
                                           │
                                           ▼
                                ┌─────────────────────┐
                                │ DatabaseIsolation   │
                                │ Service             │
                                │ .runMigrations()    │
                                │                     │
                                │ ✅ Receives         │
                                │    tenant.type      │
                                └──────────┬──────────┘
                                           │
                                           ▼
                                ┌─────────────────────┐
                                │ Schema Selection    │
                                │ (Line 620)          │
                                │                     │
                                │ if diagnostic_center│
                                │   → diagnostic/     │
                                │ else                │
                                │   → application/    │
                                └──────────┬──────────┘
                                           │
                                           ▼
                                ┌─────────────────────┐
                                │ Prisma Migrations   │
                                │ with CORRECT schema │
                                └─────────────────────┘
```

---

## How Diagnostic Works (Proven)

```
User creates diagnostic tenant in wizard
         │
         ▼
TenantService.createTenant({
  type: "diagnostic_center",
  deploymentModel: "isolated"
})
         │
         ▼
DatabaseIsolationService.runMigrationsOnDatabase(
  connectionString,
  false,
  "diagnostic_center"  ← tenant.type passed here
)
         │
         ▼
Schema Selection:
  organizationType === "diagnostic_center"
  ? { dir: "diagnostic", file: "schema.prisma" }
  : { dir: "application", file: "schema.prisma" }
         │
         ▼
✅ Uses: packages/database/prisma/diagnostic/schema.prisma
         │
         ▼
✅ Creates: LabOrder, TestResult, Sample, etc.
```

---

## How Dental Will Work (After Changes)

```
User creates dental tenant in wizard
         │
         ▼
TenantService.createTenant({
  type: "dental",  ← Need to determine this value
  deploymentModel: "isolated"
})
         │
         ▼
DatabaseIsolationService.runMigrationsOnDatabase(
  connectionString,
  false,
  "dental"  ← tenant.type passed here
)
         │
         ▼
Schema Selection (UPDATED):
  organizationType === "diagnostic_center"
  ? { dir: "diagnostic", file: "schema.prisma" }
  : organizationType === "dental"  ← ADD THIS
  ? { dir: "dental", file: "schema.prisma" }  ← ADD THIS
  : { dir: "application", file: "schema.prisma" }
         │
         ▼
✅ Uses: packages/database/prisma/dental/schema.prisma
         │
         ▼
✅ Creates: ToothChart, PeriodontalChart, TreatmentPlan, etc.
```

---

## Configuration Seeding Flow

```
After migrations complete
         │
         ▼
TenantService.seedTenantConfiguration(tenant)
         │
         ▼
if (tenant.type === "diagnostic_center") {
  ┌─────────────────────────────────────┐
  │ getDiagnosticTenantContext()        │
  │ → diagnosticContext.db.tenantConfig │
  │ → Create diagnostic config          │
  └─────────────────────────────────────┘
} else if (tenant.type === "dental") {  ← ADD THIS
  ┌─────────────────────────────────────┐
  │ getDentalTenantContext()            │  ← ADD THIS
  │ → dentalContext.db.tenantConfig     │  ← ADD THIS
  │ → Create dental config              │  ← ADD THIS
  └─────────────────────────────────────┘
} else {
  ┌─────────────────────────────────────┐
  │ getTenantContext()                  │
  │ → context.db.tenantConfig           │
  │ → Create hospital/clinic config     │
  └─────────────────────────────────────┘
}
```

---

## Shared vs Isolated Deployment

### Shared Deployment

```
┌─────────────────────────────────────────────────────────┐
│                  SHARED DATABASE                         │
│  (e.g., DENTAL_DATABASE_URL)                            │
│                                                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │ Tenant A     │  │ Tenant B     │  │ Tenant C     │ │
│  │ tenantId: 1  │  │ tenantId: 2  │  │ tenantId: 3  │ │
│  │ (Dental)     │  │ (Dental)     │  │ (Dental)     │ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
│                                                          │
│  All queries filtered by tenantId column                │
└─────────────────────────────────────────────────────────┘
```

### Isolated Deployment

```
┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐
│ Database A       │  │ Database B       │  │ Database C       │
│ tenant_abc123    │  │ tenant_def456    │  │ tenant_ghi789    │
│                  │  │                  │  │                  │
│ Tenant A         │  │ Tenant B         │  │ Tenant C         │
│ (Dental)         │  │ (Dental)         │  │ (Dental)         │
│                  │  │                  │  │                  │
│ Physical         │  │ Physical         │  │ Physical         │
│ Isolation        │  │ Isolation        │  │ Isolation        │
└──────────────────┘  └──────────────────┘  └──────────────────┘
```

---

## Summary

**Path 1 (API Endpoint):**

- ❌ Has hardcoded schema bug
- ❌ Not used by super-admin wizard
- ⚠️ Can be fixed later if needed

**Path 2 (Service Layer):**

- ✅ Works correctly
- ✅ Used by super-admin wizard
- ✅ Handles tenant types properly
- ⚠️ Needs dental case added (2 small changes)

**Confidence:** HIGH - Diagnostic proves the pattern works
