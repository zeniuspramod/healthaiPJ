# TenantConfig Schema Comparison - Diagnostic vs Application vs Dental

**Date:** 2026-02-02  
**Purpose:** Compare TenantConfig models across all three schemas

---

## Schema Comparison

### Common Fields (All Three Schemas)

| Field                      | Diagnostic | Application | Dental | Notes             |
| -------------------------- | ---------- | ----------- | ------ | ----------------- |
| `id`                       | ✅         | ✅          | ✅     | Primary key       |
| `tenantId`                 | ✅         | ✅          | ✅     | Unique            |
| `tenantName`               | ✅         | ✅          | ✅     | Required          |
| `deploymentModel`          | ✅         | ✅          | ✅     | Default: "shared" |
| `databaseConnectionString` | ✅         | ✅          | ✅     | Nullable          |
| `superAdminApiUrl`         | ✅         | ✅          | ✅     | Required          |
| `superAdminApiKey`         | ✅         | ✅          | ✅     | Required          |
| `timezone`                 | ✅         | ✅          | ✅     | Default: "UTC"    |
| `workingHoursStart`        | ✅         | ✅          | ✅     | Default: "09:00"  |
| `workingHoursEnd`          | ✅         | ✅          | ✅     | Default: "17:00"  |
| `cachedLicenses`           | ✅         | ✅          | ✅     | Nullable JSON     |
| `cachedIntegrations`       | ✅         | ✅          | ✅     | Nullable JSON     |
| `lastLicenseSync`          | ✅         | ✅          | ✅     | Nullable DateTime |
| `lastIntegrationSync`      | ✅         | ✅          | ✅     | Nullable DateTime |
| `createdAt`                | ✅         | ✅          | ✅     | Auto-generated    |
| `updatedAt`                | ✅         | ✅          | ✅     | Auto-updated      |

---

## Address Fields Comparison

### Diagnostic Schema

**Address fields are OPTIONAL (nullable):**

```prisma
model TenantConfig {
  // ... common fields ...

  // Branding Configuration (for reports)
  legalName     String? // Optional
  addressLine1  String? // Optional
  addressLine2  String? // Optional
  city          String? // Optional
  state         String? // Optional
  postalCode    String? // Optional
  gstin         String? // Optional
  phone         String? // Optional
  email         String? // Optional
  logoUrl       String? // Optional
}
```

**Status:** ✅ No issues - all address fields are optional

---

### Application Schema (Hospital/Clinic)

**NO address fields in schema:**

```prisma
model TenantConfig {
  // ... common fields ...

  appointmentDuration Int @default(30)

  // NO address fields
}
```

**Status:** ✅ No issues - no address fields needed

---

### Dental Schema

**Address fields are REQUIRED (non-nullable):**

```prisma
model TenantConfig {
  // ... common fields ...

  // Practice Information - REQUIRED
  legalName    String? // Optional
  addressLine1 String  // ❌ REQUIRED
  addressLine2 String? // Optional
  city         String  // ❌ REQUIRED
  state        String  // ❌ REQUIRED
  postalCode   String  // ❌ REQUIRED
  country      String  // ❌ REQUIRED
  phone        String  // ❌ REQUIRED
  email        String  // ❌ REQUIRED
  website      String? // Optional
  logoUrl      String? // Optional

  // Regional Settings - REQUIRED
  region       Region  // ❌ REQUIRED (enum)
  currency     String  // Default: "USD"
  language     String  // Default: "en"

  // ... other dental-specific fields ...
}
```

**Status:** ❌ **WAS BROKEN** - required fields were missing in code (now fixed)

---

## Why Dental Schema is Different

### Design Philosophy

**Diagnostic Schema:**

- Address fields are optional because they're primarily for **report branding**
- Not all diagnostic centers need to print reports with full address
- Can be added later if needed

**Application Schema (Hospital/Clinic):**

- No address fields because hospitals/clinics manage their own configuration
- Address information is stored in the management database only
- TenantConfig is minimal - just operational settings

**Dental Schema:**

- Address fields are required because dental practices need them for:
  - **Patient communication** (appointment reminders, recall notices)
  - **Insurance claims** (provider address required)
  - **Treatment plans** (printed documents with practice address)
  - **Regulatory compliance** (practice location tracking)
  - **Regional settings** (different regulations by region)

---

## Code Impact

### Diagnostic Center Configuration

**Current Code (Lines 115-130):**

```typescript
const configData = {
  tenantId: tenant.id,
  tenantName: tenant.name,
  deploymentModel: tenant.deploymentModel,
  superAdminApiUrl: ServiceURLs.superAdmin.api,
  superAdminApiKey: "encrypted_placeholder",
  timezone,
  workingHoursStart: "09:00",
  workingHoursEnd: "17:00",
};
```

**Status:** ✅ Works fine - no address fields required

---

### Hospital/Clinic Configuration

**Current Code (Lines 310-320 and 370-380):**

```typescript
const configData = {
  tenantId: tenant.id,
  tenantName: tenant.name,
  deploymentModel: tenant.deploymentModel,
  superAdminApiUrl: ServiceURLs.superAdmin.api,
  superAdminApiKey: "encrypted_placeholder",
  timezone,
  workingHoursStart: "09:00",
  workingHoursEnd: "17:00",
  appointmentDuration: tenant.appointmentDuration || 30,
};
```

**Status:** ✅ Works fine - no address fields in schema

---

### Dental Clinic Configuration

**OLD Code (Lines 207-216) - BROKEN:**

```typescript
const configData = {
  tenantId: tenant.id,
  tenantName: tenant.name,
  deploymentModel: tenant.deploymentModel,
  superAdminApiUrl: ServiceURLs.superAdmin.api,
  superAdminApiKey: "encrypted_placeholder",
  timezone,
  workingHoursStart: "09:00",
  workingHoursEnd: "17:00",
  appointmentDuration: tenant.appointmentDuration || 30,
};
// ❌ Missing: addressLine1, city, state, postalCode, country, phone, email, region
```

**NEW Code (Lines 207-260) - FIXED:**

```typescript
const configData = {
  tenantId: tenant.id,
  tenantName: tenant.name,
  deploymentModel: tenant.deploymentModel,
  superAdminApiUrl: ServiceURLs.superAdmin.api,
  superAdminApiKey: "encrypted_placeholder",
  // ✅ ADDED: Required address fields
  addressLine1: tenant.street || "Not provided",
  addressLine2: null,
  city: tenant.city || "Not provided",
  state: tenant.state || "Not provided",
  postalCode: tenant.zipCode || "00000",
  country: tenant.country || "USA",
  phone: tenant.phone,
  email: tenant.email,
  // ✅ ADDED: Regional settings
  region: region as any,
  currency: tenant.currency || "USD",
  language: "en",
  timezone,
  // Practice settings
  workingHoursStart: tenant.workingHoursStart || "09:00",
  workingHoursEnd: tenant.workingHoursEnd || "17:00",
  appointmentDuration: tenant.appointmentDuration || 30,
};
```

**Status:** ✅ Fixed - all required fields now included

---

## Summary

### Question: "Are we not saving address fields for diagnostic and hospitals as well?"

**Answer:**

1. **Diagnostic Centers:**
   - ✅ Address fields exist in schema but are **optional**
   - ✅ Current code works fine (doesn't pass address fields, but that's OK)
   - 💡 Could be enhanced to pass address fields if available (optional improvement)

2. **Hospitals/Clinics:**
   - ✅ No address fields in schema at all
   - ✅ Current code works fine (no address fields needed)
   - ℹ️ Address information stays in management database only

3. **Dental Clinics:**
   - ❌ Address fields are **required** in schema
   - ✅ Now fixed - code passes all required address fields
   - ✅ Ready for testing

---

## Optional Enhancement (Future)

### Diagnostic Centers

We could optionally enhance diagnostic center configuration to include address fields:

```typescript
// Optional enhancement for diagnostic centers
const configData = {
  tenantId: tenant.id,
  tenantName: tenant.name,
  deploymentModel: tenant.deploymentModel,
  superAdminApiUrl: ServiceURLs.superAdmin.api,
  superAdminApiKey: "encrypted_placeholder",
  timezone,
  workingHoursStart: "09:00",
  workingHoursEnd: "17:00",
  // Optional: Add address fields for report branding
  legalName: tenant.name,
  addressLine1: tenant.street,
  addressLine2: null,
  city: tenant.city,
  state: tenant.state,
  postalCode: tenant.zipCode,
  phone: tenant.phone,
  email: tenant.email,
};
```

**Benefits:**

- Better report branding
- Complete practice information in diagnostic database
- Consistency across all tenant types

**Drawbacks:**

- Not required by schema (optional fields)
- Adds complexity
- May not be needed for all diagnostic centers

**Recommendation:** Leave as-is for now. Add later if needed.

---

## Conclusion

- **Diagnostic:** Works fine (address fields optional)
- **Hospital/Clinic:** Works fine (no address fields in schema)
- **Dental:** Now fixed (all required address fields included)

Only dental schema required the fix because it's the only one with **required** address fields.
