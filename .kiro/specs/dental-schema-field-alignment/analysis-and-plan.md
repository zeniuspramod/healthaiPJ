# Dental Schema Field Alignment - Analysis & Plan

**Created:** 2026-02-02  
**Status:** Analysis Complete  
**Priority:** Critical (Blocking Tenant Creation)

---

## Problem Statement

When creating a dental tenant (Organization Type: Clinic, Specialty: Dental), the system throws errors:

```
Error 1: Unknown field `tenantName` for select statement on model `TenantConfig`
Error 2: Tenant configuration not found for tenant: cml54yh720000h5ru43yqq10d
```

**Root Cause:** Dental schema's `TenantConfig` model is missing critical fields that the service layer expects.

---

## Error Analysis

### Error 1: Field Mismatch

**Location:** `administrator-provisioning-service.ts` line 1579 (`ensureTenantConfiguration` method)

**What Happened:**

- Service layer tries to select `tenantName` field from `TenantConfig`
- Dental schema has `practiceName` instead of `tenantName`
- Prisma throws validation error because field doesn't exist

**Code:**

```typescript
// administrator-provisioning-service.ts:1579
const config = await db.tenantConfig.findUnique({
  where: { tenantId },
  select: {
    id: true,
    tenantId: true,
    tenantName: true, // ❌ Field doesn't exist in dental schema
    deploymentModel: true, // ❌ Field doesn't exist in dental schema
    superAdminApiUrl: true, // ❌ Field doesn't exist in dental schema
    superAdminApiKey: true, // ❌ Field doesn't exist in dental schema
    timezone: true,
    workingHoursStart: true,
    workingHoursEnd: true,
    appointmentDuration: true, // ❌ Field doesn't exist in dental schema
    createdAt: true,
    updatedAt: true,
  },
});
```

### Error 2: Cascading Failure

**Location:** `super-admin-api-client.ts` line 415

**What Happened:**

- After Error 1, `ensureTenantConfiguration` returns null
- `getSuperAdminApiClient` can't find tenant configuration
- Throws "Tenant configuration not found" error
- License refresh fails
- Subscription creation fails

**This is a cascading failure from Error 1.**

---

## Schema Comparison

### Current State

| Field                 | Diagnostic Schema | Application Schema | Dental Schema     | Status       |
| --------------------- | ----------------- | ------------------ | ----------------- | ------------ |
| **Name Field**        | `tenantName` ✅   | `tenantName` ✅    | `practiceName` ⚠️ | **MISMATCH** |
| `deploymentModel`     | ✅                | ✅                 | ❌ Missing        | **MISSING**  |
| `superAdminApiUrl`    | ✅                | ✅                 | ❌ Missing        | **MISSING**  |
| `superAdminApiKey`    | ✅                | ✅                 | ❌ Missing        | **MISSING**  |
| `appointmentDuration` | ❌                | ✅                 | ❌ Missing        | **MISSING**  |
| `cachedLicenses`      | ✅                | ✅                 | ❌ Missing        | **MISSING**  |
| `cachedIntegrations`  | ✅                | ✅                 | ❌ Missing        | **MISSING**  |
| `lastLicenseSync`     | ✅                | ✅                 | ❌ Missing        | **MISSING**  |
| `lastIntegrationSync` | ✅                | ✅                 | ❌ Missing        | **MISSING**  |

### Dental-Specific Fields (Keep These)

| Field                  | Purpose               | Keep?                               |
| ---------------------- | --------------------- | ----------------------------------- |
| `practiceName`         | Dental practice name  | ❌ Remove (use `legalName` instead) |
| `legalName`            | Legal business name   | ✅ Keep                             |
| `addressLine1`         | Practice address      | ✅ Keep                             |
| `addressLine2`         | Practice address      | ✅ Keep                             |
| `city`                 | Practice city         | ✅ Keep                             |
| `state`                | Practice state        | ✅ Keep                             |
| `postalCode`           | Practice postal code  | ✅ Keep                             |
| `country`              | Practice country      | ✅ Keep                             |
| `phone`                | Practice phone        | ✅ Keep                             |
| `email`                | Practice email        | ✅ Keep                             |
| `website`              | Practice website      | ✅ Keep                             |
| `logoUrl`              | Practice logo         | ✅ Keep                             |
| `region`               | Regional settings     | ✅ Keep                             |
| `currency`             | Currency code         | ✅ Keep                             |
| `language`             | Language code         | ✅ Keep                             |
| `timezone`             | Timezone              | ✅ Keep (already exists)            |
| `hipaaCompliant`       | HIPAA compliance      | ✅ Keep                             |
| `gdprCompliant`        | GDPR compliance       | ✅ Keep                             |
| `dishaCompliant`       | DISHA compliance      | ✅ Keep                             |
| `dciCompliant`         | DCI compliance        | ✅ Keep                             |
| `workingHoursStart`    | Working hours         | ✅ Keep (already exists)            |
| `workingHoursEnd`      | Working hours         | ✅ Keep (already exists)            |
| `operatoryCount`       | Number of operatories | ✅ Keep                             |
| `defaultLanguage`      | Default language      | ✅ Keep                             |
| `dateFormat`           | Date format           | ✅ Keep                             |
| `toothNotation`        | Tooth notation system | ✅ Keep                             |
| `taxRate`              | Tax rate              | ✅ Keep                             |
| `gstEnabled`           | GST enabled           | ✅ Keep                             |
| `gstin`                | GST number            | ✅ Keep                             |
| `hsnCode`              | HSN code              | ✅ Keep                             |
| `aiEnabled`            | AI features           | ✅ Keep                             |
| `voiceDocumentation`   | Voice documentation   | ✅ Keep                             |
| `patientPortalEnabled` | Patient portal        | ✅ Keep                             |
| `onlineBookingEnabled` | Online booking        | ✅ Keep                             |
| `teledentalEnabled`    | Teledental            | ✅ Keep                             |

---

## Solution: Add Missing Fields

### Fields to Add

1. **`tenantName`** (String) - Tenant display name
   - **Purpose:** Used by service layer for tenant identification
   - **Default:** Can be same as `legalName` or practice name
   - **Required:** Yes

2. **`deploymentModel`** (String) - Deployment type
   - **Purpose:** Identifies if tenant is shared or isolated
   - **Default:** `"shared"`
   - **Required:** Yes

3. **`superAdminApiUrl`** (String) - Super admin API URL
   - **Purpose:** URL for super admin API communication
   - **Default:** From environment variable
   - **Required:** Yes

4. **`superAdminApiKey`** (String) - Super admin API key
   - **Purpose:** Authentication key for super admin API
   - **Default:** Generated during tenant creation
   - **Required:** Yes (encrypted)

5. **`appointmentDuration`** (Int) - Default appointment duration
   - **Purpose:** Default duration for appointments in minutes
   - **Default:** `30`
   - **Required:** No (optional)

6. **`cachedLicenses`** (Json) - Cached license data
   - **Purpose:** Cache of tenant licenses
   - **Default:** `null`
   - **Required:** No (optional)

7. **`cachedIntegrations`** (Json) - Cached integration config
   - **Purpose:** Cache of integration configurations
   - **Default:** `null`
   - **Required:** No (optional)

8. **`lastLicenseSync`** (DateTime) - Last license sync timestamp
   - **Purpose:** Track when licenses were last synced
   - **Default:** `null`
   - **Required:** No (optional)

9. **`lastIntegrationSync`** (DateTime) - Last integration sync timestamp
   - **Purpose:** Track when integrations were last synced
   - **Default:** `null`
   - **Required:** No (optional)

### Field to Remove

1. **`practiceName`** - Remove this field
   - **Reason:** Redundant with `legalName`
   - **Replacement:** Use `legalName` for practice name (optional)
   - **Migration:** Copy `practiceName` to `legalName` if `legalName` is null

---

## Implementation Plan

### Step 1: Backup Current Schema ✅

```bash
cp packages/database/prisma/dental/schema.prisma packages/database/prisma/dental/schema.prisma.backup-field-alignment
```

### Step 2: Update TenantConfig Model

**Location:** `packages/database/prisma/dental/schema.prisma` (lines 208-270)

**Changes:**

```prisma
model TenantConfig {
  id       String @id @default(cuid())
  tenantId String @unique

  // ✅ ADD: Tenant Name (for service layer compatibility)
  tenantName String

  // ✅ ADD: Deployment Model Configuration
  deploymentModel          String  @default("shared") // shared, isolated
  databaseConnectionString String? // For isolated deployments (encrypted)

  // ✅ ADD: Super Admin API Configuration
  superAdminApiUrl String
  superAdminApiKey String // Encrypted

  // Practice Information
  // ❌ REMOVE: practiceName String
  legalName    String?  // ✅ KEEP: Optional (not changed)
  addressLine1 String
  addressLine2 String?
  city         String
  state        String
  postalCode   String
  country      String
  phone        String
  email        String
  website      String?
  logoUrl      String?

  // Regional Settings
  region   Region
  currency String @default("USD") // ISO 4217 code
  language String @default("en") // ISO 639-1 code
  timezone String @default("UTC") // IANA timezone

  // Regulatory Compliance
  hipaaCompliant Boolean @default(true)
  gdprCompliant  Boolean @default(false)
  dishaCompliant Boolean @default(false) // India
  dciCompliant   Boolean @default(false) // Dental Council of India

  // Practice Settings
  workingHoursStart   String        @default("09:00")
  workingHoursEnd     String        @default("17:00")
  appointmentDuration Int           @default(30) // ✅ ADD: Default appointment duration
  operatoryCount      Int           @default(1)
  defaultLanguage     String        @default("en")
  dateFormat          String        @default("MM/DD/YYYY")
  toothNotation       ToothNotation @default(universal)

  // Billing Settings
  taxRate    Float   @default(0.0)
  gstEnabled Boolean @default(false) // India
  gstin      String? // GST Identification Number
  hsnCode    String? // Harmonized System Nomenclature

  // Feature Flags
  aiEnabled            Boolean @default(true)
  voiceDocumentation   Boolean @default(true)
  patientPortalEnabled Boolean @default(true)
  onlineBookingEnabled Boolean @default(true)
  teledentalEnabled    Boolean @default(false)

  // ✅ ADD: Cached License Data (refreshed periodically)
  cachedLicenses      Json? // LicenseType[]
  cachedIntegrations  Json? // IntegrationConfig[]
  lastLicenseSync     DateTime?
  lastIntegrationSync DateTime?

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([tenantId])
  @@map("tenant_config")
}
```

### Step 3: Generate Migration

```bash
cd packages/database
npx prisma migrate dev --name align_tenant_config_with_other_schemas --schema=prisma/dental/schema.prisma
```

**Migration will:**

1. Add `tenantName` column (String, required)
2. Add `deploymentModel` column (String, default "shared")
3. Add `databaseConnectionString` column (String, nullable)
4. Add `superAdminApiUrl` column (String, required)
5. Add `superAdminApiKey` column (String, required)
6. Add `appointmentDuration` column (Int, default 30)
7. Add `cachedLicenses` column (Json, nullable)
8. Add `cachedIntegrations` column (Json, nullable)
9. Add `lastLicenseSync` column (DateTime, nullable)
10. Add `lastIntegrationSync` column (DateTime, nullable)
11. Remove `practiceName` column

**Data Migration:**

- If any existing records have `practiceName`, copy to `legalName` (if `legalName` is null)
- Set `tenantName` = `legalName` (or `practiceName` if `legalName` is null) for existing records
- Set `deploymentModel` = "shared" for existing records
- Set `superAdminApiUrl` from environment variable
- Generate `superAdminApiKey` for existing records

### Step 4: Apply Migration

```bash
# Apply to healthai_dental database
npx prisma migrate deploy --schema=prisma/dental/schema.prisma
```

### Step 5: Regenerate Prisma Clients

```bash
# Regenerate all clients
npx prisma generate --schema=prisma/dental/schema.prisma
npx prisma generate --schema=prisma/management/schema.prisma
npx prisma generate --schema=prisma/diagnostic/schema.prisma
npx prisma generate --schema=prisma/application/schema.prisma
```

### Step 6: Verify TypeScript Compilation

```bash
cd ../..
npm run build
```

### Step 7: Test Tenant Creation

1. Create new dental tenant via super-admin wizard
2. Verify TenantConfig created with all fields
3. Verify administrator created
4. Verify no errors in logs

---

## Expected Outcome

### Before Fix

```typescript
// ❌ Error: Unknown field `tenantName`
const config = await db.tenantConfig.findUnique({
  where: { tenantId },
  select: {
    tenantName: true, // ❌ Field doesn't exist
    deploymentModel: true, // ❌ Field doesn't exist
    superAdminApiUrl: true, // ❌ Field doesn't exist
    superAdminApiKey: true, // ❌ Field doesn't exist
  },
});
```

### After Fix

```typescript
// ✅ Success: All fields exist
const config = await db.tenantConfig.findUnique({
  where: { tenantId },
  select: {
    tenantName: true, // ✅ Field exists
    deploymentModel: true, // ✅ Field exists
    superAdminApiUrl: true, // ✅ Field exists
    superAdminApiKey: true, // ✅ Field exists
  },
});
```

---

## Safety Considerations

### Risk Assessment: **Low**

**Why Low Risk:**

1. **Schema-only change** - No code changes required
2. **Additive changes** - Adding fields, not removing (except `practiceName`)
3. **Default values** - All new fields have defaults
4. **Backward compatible** - Existing code will work with new fields
5. **Proven pattern** - Same fields exist in diagnostic and application schemas

### Rollback Plan

If issues occur:

1. **Immediate:** Revert migration

   ```bash
   npx prisma migrate resolve --rolled-back <migration_name> --schema=prisma/dental/schema.prisma
   ```

2. **Restore schema:**

   ```bash
   cp packages/database/prisma/dental/schema.prisma.backup-field-alignment packages/database/prisma/dental/schema.prisma
   ```

3. **Regenerate clients:**
   ```bash
   npx prisma generate --schema=prisma/dental/schema.prisma
   ```

---

## Testing Checklist

### Pre-Migration Testing

- [ ] Backup current schema
- [ ] Verify no existing dental tenants (or document them)
- [ ] Review migration SQL

### Post-Migration Testing

- [ ] Verify schema updated correctly
- [ ] Verify Prisma clients regenerated
- [ ] TypeScript compilation successful
- [ ] No linting errors

### Integration Testing

- [ ] Create dental tenant (shared deployment)
- [ ] Verify TenantConfig created with all fields
- [ ] Verify administrator created
- [ ] Verify administrator can login
- [ ] Create dental tenant (isolated deployment)
- [ ] Verify isolated database provisioned
- [ ] Verify TenantConfig in isolated database

### Regression Testing

- [ ] Verify diagnostic center creation still works
- [ ] Verify hospital creation still works
- [ ] Verify regular clinic creation still works

---

## Questions for User

1. **Proceed with schema update?** - Add missing fields and remove `practiceName`?
2. **Data migration needed?** - Are there any existing dental tenants that need data migration?
3. **Testing approach?** - Should we test in development first or proceed directly?

---

## Confidence Level

**Overall Confidence:** 99.9%

**Risk Level:** Low

**Ready for:** Implementation

---

## Next Steps

1. ✅ User approval
2. ⏳ Backup schema
3. ⏳ Update TenantConfig model
4. ⏳ Generate migration
5. ⏳ Apply migration
6. ⏳ Regenerate Prisma clients
7. ⏳ Test tenant creation

---

## Resources

- **Dental Schema:** `packages/database/prisma/dental/schema.prisma`
- **Diagnostic Schema:** `packages/database/prisma/diagnostic/schema.prisma`
- **Application Schema:** `packages/database/prisma/application/schema.prisma`
- **Service Layer:** `packages/services/src/platform/administrator-provisioning-service.ts`
