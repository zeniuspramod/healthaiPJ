# TenantConfig Field Comparison

**Purpose:** Visual comparison of TenantConfig fields across all schemas

---

## Field-by-Field Comparison

| Field Name                 | Diagnostic                        | Application                   | Dental (Current)                      | Dental (After Fix)                    | Notes                           |
| -------------------------- | --------------------------------- | ----------------------------- | ------------------------------------- | ------------------------------------- | ------------------------------- |
| **Core Identity**          |
| `id`                       | ✅ String                         | ✅ String                     | ✅ String                             | ✅ String                             | Primary key                     |
| `tenantId`                 | ✅ String (unique)                | ✅ String (unique)            | ✅ String (unique)                    | ✅ String (unique)                    | Tenant identifier               |
| `tenantName`               | ✅ String                         | ✅ String                     | ❌ **Missing**                        | ✅ String                             | **ADD THIS**                    |
| **Deployment Config**      |
| `deploymentModel`          | ✅ String (default: "shared")     | ✅ String (default: "shared") | ❌ **Missing**                        | ✅ String (default: "shared")         | **ADD THIS**                    |
| `databaseConnectionString` | ✅ String? (encrypted)            | ✅ String? (encrypted)        | ❌ **Missing**                        | ✅ String? (encrypted)                | **ADD THIS**                    |
| **Super Admin API**        |
| `superAdminApiUrl`         | ✅ String                         | ✅ String                     | ❌ **Missing**                        | ✅ String                             | **ADD THIS**                    |
| `superAdminApiKey`         | ✅ String (encrypted)             | ✅ String (encrypted)         | ❌ **Missing**                        | ✅ String (encrypted)                 | **ADD THIS**                    |
| **Working Hours**          |
| `timezone`                 | ✅ String (default: "UTC")        | ✅ String (default: "UTC")    | ✅ String (default: "UTC")            | ✅ String (default: "UTC")            | Already exists                  |
| `workingHoursStart`        | ✅ String (default: "09:00")      | ✅ String (default: "09:00")  | ✅ String (default: "09:00")          | ✅ String (default: "09:00")          | Already exists                  |
| `workingHoursEnd`          | ✅ String (default: "17:00")      | ✅ String (default: "17:00")  | ✅ String (default: "17:00")          | ✅ String (default: "17:00")          | Already exists                  |
| `appointmentDuration`      | ❌ N/A                            | ✅ Int (default: 30)          | ❌ **Missing**                        | ✅ Int (default: 30)                  | **ADD THIS**                    |
| **Localization**           |
| `currency`                 | ✅ String (default: "INR")        | ❌ N/A                        | ✅ String (default: "USD")            | ✅ String (default: "USD")            | Already exists                  |
| `dateFormat`               | ✅ String (default: "DD/MM/YYYY") | ❌ N/A                        | ✅ String (default: "MM/DD/YYYY")     | ✅ String (default: "MM/DD/YYYY")     | Already exists                  |
| `systemOfMeasurement`      | ✅ String (default: "metric")     | ❌ N/A                        | ❌ N/A                                | ❌ N/A                                | Diagnostic-specific             |
| **License Cache**          |
| `cachedLicenses`           | ✅ Json?                          | ✅ Json?                      | ❌ **Missing**                        | ✅ Json?                              | **ADD THIS**                    |
| `cachedIntegrations`       | ✅ Json?                          | ✅ Json?                      | ❌ **Missing**                        | ✅ Json?                              | **ADD THIS**                    |
| `lastLicenseSync`          | ✅ DateTime?                      | ✅ DateTime?                  | ❌ **Missing**                        | ✅ DateTime?                          | **ADD THIS**                    |
| `lastIntegrationSync`      | ✅ DateTime?                      | ✅ DateTime?                  | ❌ **Missing**                        | ✅ DateTime?                          | **ADD THIS**                    |
| **Branding (Diagnostic)**  |
| `legalName`                | ✅ String?                        | ❌ N/A                        | ✅ String?                            | ✅ String?                            | **KEEP OPTIONAL**               |
| `addressLine1`             | ✅ String?                        | ❌ N/A                        | ✅ String                             | ✅ String                             | Already exists                  |
| `addressLine2`             | ✅ String?                        | ❌ N/A                        | ✅ String?                            | ✅ String?                            | Already exists                  |
| `city`                     | ✅ String?                        | ❌ N/A                        | ✅ String                             | ✅ String                             | Already exists                  |
| `state`                    | ✅ String?                        | ❌ N/A                        | ✅ String                             | ✅ String                             | Already exists                  |
| `postalCode`               | ✅ String?                        | ❌ N/A                        | ✅ String                             | ✅ String                             | Already exists                  |
| `gstin`                    | ✅ String?                        | ❌ N/A                        | ✅ String?                            | ✅ String?                            | Already exists                  |
| `phone`                    | ✅ String?                        | ❌ N/A                        | ✅ String                             | ✅ String                             | Already exists                  |
| `email`                    | ✅ String?                        | ❌ N/A                        | ✅ String                             | ✅ String                             | Already exists                  |
| `logoUrl`                  | ✅ String?                        | ❌ N/A                        | ✅ String?                            | ✅ String?                            | Already exists                  |
| **Dental-Specific**        |
| `practiceName`             | ❌ N/A                            | ❌ N/A                        | ✅ String                             | ❌ **REMOVE**                         | **REMOVE THIS** (use legalName) |
| `country`                  | ❌ N/A                            | ❌ N/A                        | ✅ String                             | ✅ String                             | Dental-specific                 |
| `website`                  | ❌ N/A                            | ❌ N/A                        | ✅ String?                            | ✅ String?                            | Dental-specific                 |
| `region`                   | ❌ N/A                            | ❌ N/A                        | ✅ Region                             | ✅ Region                             | Dental-specific                 |
| `language`                 | ❌ N/A                            | ❌ N/A                        | ✅ String (default: "en")             | ✅ String (default: "en")             | Dental-specific                 |
| `hipaaCompliant`           | ❌ N/A                            | ❌ N/A                        | ✅ Boolean (default: true)            | ✅ Boolean (default: true)            | Dental-specific                 |
| `gdprCompliant`            | ❌ N/A                            | ❌ N/A                        | ✅ Boolean (default: false)           | ✅ Boolean (default: false)           | Dental-specific                 |
| `dishaCompliant`           | ❌ N/A                            | ❌ N/A                        | ✅ Boolean (default: false)           | ✅ Boolean (default: false)           | Dental-specific                 |
| `dciCompliant`             | ❌ N/A                            | ❌ N/A                        | ✅ Boolean (default: false)           | ✅ Boolean (default: false)           | Dental-specific                 |
| `operatoryCount`           | ❌ N/A                            | ❌ N/A                        | ✅ Int (default: 1)                   | ✅ Int (default: 1)                   | Dental-specific                 |
| `defaultLanguage`          | ❌ N/A                            | ❌ N/A                        | ✅ String (default: "en")             | ✅ String (default: "en")             | Dental-specific                 |
| `toothNotation`            | ❌ N/A                            | ❌ N/A                        | ✅ ToothNotation (default: universal) | ✅ ToothNotation (default: universal) | Dental-specific                 |
| `taxRate`                  | ❌ N/A                            | ❌ N/A                        | ✅ Float (default: 0.0)               | ✅ Float (default: 0.0)               | Dental-specific                 |
| `gstEnabled`               | ❌ N/A                            | ❌ N/A                        | ✅ Boolean (default: false)           | ✅ Boolean (default: false)           | Dental-specific                 |
| `hsnCode`                  | ❌ N/A                            | ❌ N/A                        | ✅ String?                            | ✅ String?                            | Dental-specific                 |
| `aiEnabled`                | ❌ N/A                            | ❌ N/A                        | ✅ Boolean (default: true)            | ✅ Boolean (default: true)            | Dental-specific                 |
| `voiceDocumentation`       | ❌ N/A                            | ❌ N/A                        | ✅ Boolean (default: true)            | ✅ Boolean (default: true)            | Dental-specific                 |
| `patientPortalEnabled`     | ❌ N/A                            | ❌ N/A                        | ✅ Boolean (default: true)            | ✅ Boolean (default: true)            | Dental-specific                 |
| `onlineBookingEnabled`     | ❌ N/A                            | ❌ N/A                        | ✅ Boolean (default: true)            | ✅ Boolean (default: true)            | Dental-specific                 |
| `teledentalEnabled`        | ❌ N/A                            | ❌ N/A                        | ✅ Boolean (default: false)           | ✅ Boolean (default: false)           | Dental-specific                 |
| **Timestamps**             |
| `createdAt`                | ✅ DateTime                       | ✅ DateTime                   | ✅ DateTime                           | ✅ DateTime                           | Already exists                  |
| `updatedAt`                | ✅ DateTime                       | ✅ DateTime                   | ✅ DateTime                           | ✅ DateTime                           | Already exists                  |

---

## Summary of Changes

### ✅ Fields to Add (9 fields)

1. `tenantName` - String (required)
2. `deploymentModel` - String (default: "shared")
3. `databaseConnectionString` - String? (encrypted, nullable)
4. `superAdminApiUrl` - String (required)
5. `superAdminApiKey` - String (required, encrypted)
6. `appointmentDuration` - Int (default: 30)
7. `cachedLicenses` - Json? (nullable)
8. `cachedIntegrations` - Json? (nullable)
9. `lastLicenseSync` - DateTime? (nullable)
10. `lastIntegrationSync` - DateTime? (nullable)

### ❌ Fields to Remove (1 field)

1. `practiceName` - Redundant with `legalName`

### ✅ Fields to Keep Unchanged

1. `legalName` - Keep optional (not changed)

### ✅ Fields to Keep (All dental-specific fields)

- All compliance fields (HIPAA, GDPR, DISHA, DCI)
- All dental practice fields (operatoryCount, toothNotation, etc.)
- All feature flags (AI, voice, patient portal, etc.)
- All regional settings (region, currency, language, etc.)

---

## Impact Analysis

### Service Layer Expectations

The service layer (`administrator-provisioning-service.ts`) expects these fields:

```typescript
const config = await db.tenantConfig.findUnique({
  where: { tenantId },
  select: {
    id: true,
    tenantId: true,
    tenantName: true, // ❌ Missing in dental schema
    deploymentModel: true, // ❌ Missing in dental schema
    superAdminApiUrl: true, // ❌ Missing in dental schema
    superAdminApiKey: true, // ❌ Missing in dental schema
    timezone: true, // ✅ Already exists
    workingHoursStart: true, // ✅ Already exists
    workingHoursEnd: true, // ✅ Already exists
    appointmentDuration: true, // ❌ Missing in dental schema
    createdAt: true, // ✅ Already exists
    updatedAt: true, // ✅ Already exists
  },
});
```

**Result:** 4 out of 12 expected fields are missing → Prisma validation error

### After Fix

```typescript
const config = await db.tenantConfig.findUnique({
  where: { tenantId },
  select: {
    id: true, // ✅ Exists
    tenantId: true, // ✅ Exists
    tenantName: true, // ✅ Will exist after fix
    deploymentModel: true, // ✅ Will exist after fix
    superAdminApiUrl: true, // ✅ Will exist after fix
    superAdminApiKey: true, // ✅ Will exist after fix
    timezone: true, // ✅ Already exists
    workingHoursStart: true, // ✅ Already exists
    workingHoursEnd: true, // ✅ Already exists
    appointmentDuration: true, // ✅ Will exist after fix
    createdAt: true, // ✅ Already exists
    updatedAt: true, // ✅ Already exists
  },
});
```

**Result:** All 12 fields exist → Success ✅

---

## Alignment Status

### Before Fix

```
Diagnostic Schema: ████████████████████ 100% aligned
Application Schema: ████████████████████ 100% aligned
Dental Schema:      ████████░░░░░░░░░░░░  60% aligned ❌
```

### After Fix

```
Diagnostic Schema: ████████████████████ 100% aligned
Application Schema: ████████████████████ 100% aligned
Dental Schema:      ████████████████████ 100% aligned ✅
```

---

## Conclusion

**The fix is straightforward:** Add 9 missing fields and remove 1 redundant field. `legalName` stays optional.

**Result:** Dental schema will be fully aligned with diagnostic and application schemas, enabling successful tenant creation.
