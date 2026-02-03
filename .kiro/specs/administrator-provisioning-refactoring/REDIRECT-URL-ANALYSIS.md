# Redirect URL Building Analysis

**Date**: 2026-02-02  
**Purpose**: Document how redirect URLs are determined after successful activation

---

## Overview

After a user successfully activates their account, the system determines where to redirect them based on their tenant configuration and type. This analysis documents the complete redirect URL building logic.

---

## Redirect URL Building Location

**File**: `apps/healthai/app/api/auth/activate/route.ts`  
**Section**: Step 7 - DETERMINE REDIRECT URL

---

## Redirect URL Logic

### Complete Flow

```typescript
// Step 7: DETERMINE REDIRECT URL
let redirectUrl = "/";

if (verificationRecord.tenantId) {
  // Tenant-specific redirect
  const tenant = await TenantService.getTenant(verificationRecord.tenantId);

  if (tenant) {
    // Priority:
    // 1. Tenant-specific URL (custom domain)
    // 2. Environment variable for portal type
    // 3. Hardcoded fallback (last resort)
    if (tenant.tenantPortalUrl) {
      redirectUrl = tenant.tenantPortalUrl;
    } else if (tenant.type === "diagnostic_center") {
      redirectUrl = ServiceURLs.diagnostic.public;
    } else {
      redirectUrl = ServiceURLs.tenant.public;
    }
  }
} else {
  // Super admin redirect
  redirectUrl = ServiceURLs.superAdmin.public;
}

return NextResponse.json({
  success: true,
  redirectUrl,
});
```

---

## Redirect Priority

### For Tenant Administrators

**Priority Order**:

1. **Custom Domain** (Highest Priority)
2. **Portal Type-Specific URL**
3. **Default Tenant Portal** (Fallback)

### For Super Administrators

**Priority Order**:

1. **Super Admin Portal URL** (Only option)

---

## Detailed Breakdown

### 1. Check if Tenant or Super Admin

```typescript
if (verificationRecord.tenantId) {
  // Tenant administrator
} else {
  // Super administrator
}
```

**Determination**:

- **Tenant Admin**: `verificationRecord.tenantId` exists
- **Super Admin**: `verificationRecord.tenantId` is null/undefined

---

### 2. Fetch Tenant Details

```typescript
const tenant = await TenantService.getTenant(verificationRecord.tenantId);
```

**Service**: `TenantOrchestratorService.getTenant()`  
**Delegates to**: `TenantQueryService.findById()`

**Returns**: `TenantWithDetails` object containing:

```typescript
{
  id: string,
  name: string,
  type: string,  // 'diagnostic_center', 'hospital', 'clinic', etc.
  tenantPortalUrl: string | null,  // Custom domain
  patientPortalUrl: string | null,
  // ... other fields
}
```

---

### 3. Priority 1: Custom Domain (tenantPortalUrl)

```typescript
if (tenant.tenantPortalUrl) {
  redirectUrl = tenant.tenantPortalUrl;
}
```

**Field**: `tenant.tenantPortalUrl`  
**Type**: `string | null`  
**Source**: Prisma `Tenant` model in management database

**Example Values**:

```typescript
// Custom domain
"https://apollo-mumbai.healthai.com";

// Subdomain
"https://apollo.healthai.com";

// Completely custom domain
"https://hospital.example.com";
```

**When Used**:

- Tenant has a custom portal URL configured
- Typically for large organizations with custom branding
- Set during tenant creation or via tenant settings

---

### 4. Priority 2: Portal Type-Specific URL

```typescript
else if (tenant.type === "diagnostic_center") {
  redirectUrl = ServiceURLs.diagnostic.public;
}
```

**Field**: `tenant.type`  
**Type**: `string`  
**Possible Values**:

- `"diagnostic_center"` → Diagnostic portal
- `"hospital"` → Tenant portal
- `"clinic"` → Tenant portal
- `"practice"` → Tenant portal
- `"dental"` → Tenant portal (future: dental-specific portal)

**ServiceURLs Mapping**:

| Tenant Type         | ServiceURL                      | Environment Variable         |
| ------------------- | ------------------------------- | ---------------------------- |
| `diagnostic_center` | `ServiceURLs.diagnostic.public` | `NEXT_PUBLIC_DIAGNOSTIC_URL` |
| Others              | `ServiceURLs.tenant.public`     | `NEXT_PUBLIC_TENANT_URL`     |

---

### 5. Priority 3: Default Tenant Portal

```typescript
else {
  redirectUrl = ServiceURLs.tenant.public;
}
```

**Fallback**: If no custom domain and not a diagnostic center, use default tenant portal.

**ServiceURL**: `ServiceURLs.tenant.public`  
**Environment Variable**: `NEXT_PUBLIC_TENANT_URL`

---

### 6. Super Admin Redirect

```typescript
else {
  // Super admin redirect
  redirectUrl = ServiceURLs.superAdmin.public;
}
```

**ServiceURL**: `ServiceURLs.superAdmin.public`  
**Environment Variable**: `NEXT_PUBLIC_SUPER_ADMIN_URL`

---

## ServiceURLs Configuration

### Location

**File**: `packages/config/src/urls.ts`

### Implementation

```typescript
export class ServiceURLs {
  static get diagnostic() {
    return {
      get public() {
        return ServiceURLs.getRequired("NEXT_PUBLIC_DIAGNOSTIC_URL");
      },
    };
  }

  static get tenant() {
    return {
      get public() {
        return ServiceURLs.getRequired("NEXT_PUBLIC_TENANT_URL");
      },
    };
  }

  static get superAdmin() {
    return {
      get public() {
        return ServiceURLs.getRequired("NEXT_PUBLIC_SUPER_ADMIN_URL");
      },
    };
  }

  private static getRequired(key: string): string {
    const value = process.env[key];
    if (!value) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
    return value;
  }
}
```

---

## Environment Variables

### Required Configuration

```bash
# Diagnostic Center Portal
NEXT_PUBLIC_DIAGNOSTIC_URL=https://diagnostic.healthai.com

# Tenant Portal (Hospital/Clinic/Practice)
NEXT_PUBLIC_TENANT_URL=https://tenant.healthai.com

# Super Admin Portal
NEXT_PUBLIC_SUPER_ADMIN_URL=https://admin.healthai.com
```

### Example Configurations

**Development**:

```bash
NEXT_PUBLIC_DIAGNOSTIC_URL=http://localhost:3001
NEXT_PUBLIC_TENANT_URL=http://localhost:3002
NEXT_PUBLIC_SUPER_ADMIN_URL=http://localhost:3003
```

**Staging**:

```bash
NEXT_PUBLIC_DIAGNOSTIC_URL=https://diagnostic-staging.healthai.com
NEXT_PUBLIC_TENANT_URL=https://tenant-staging.healthai.com
NEXT_PUBLIC_SUPER_ADMIN_URL=https://admin-staging.healthai.com
```

**Production**:

```bash
NEXT_PUBLIC_DIAGNOSTIC_URL=https://diagnostic.healthai.com
NEXT_PUBLIC_TENANT_URL=https://tenant.healthai.com
NEXT_PUBLIC_SUPER_ADMIN_URL=https://admin.healthai.com
```

---

## Tenant Portal URL Field

### Database Schema

**Model**: `Tenant` (Management Database)  
**Field**: `tenantPortalUrl`  
**Type**: `String?` (nullable)

```prisma
model Tenant {
  id                     String    @id @default(cuid())
  name                   String
  type                   String
  tenantPortalUrl        String?   // Custom portal URL
  patientPortalUrl       String?   // Custom patient portal URL
  // ... other fields
}
```

### Setting Custom Portal URL

**Method 1: During Tenant Creation**

```typescript
await TenantService.createTenant(
  {
    name: "Apollo Hospital Mumbai",
    type: "hospital",
    tenantPortalUrl: "https://apollo-mumbai.healthai.com",
    // ... other fields
  },
  performedBy,
);
```

**Method 2: Update Existing Tenant**

```typescript
await TenantService.updateTenant(
  tenantId,
  {
    tenantPortalUrl: "https://custom-domain.example.com",
  },
  performedBy,
);
```

---

## Redirect URL Examples

### Example 1: Diagnostic Center (No Custom Domain)

**Tenant Configuration**:

```typescript
{
  id: "cml5ghpwj000o3qe740nckske",
  name: "City Lab",
  type: "diagnostic_center",
  tenantPortalUrl: null
}
```

**Environment Variable**:

```bash
NEXT_PUBLIC_DIAGNOSTIC_URL=https://diagnostic.healthai.com
```

**Result**:

```typescript
redirectUrl = "https://diagnostic.healthai.com";
```

---

### Example 2: Hospital with Custom Domain

**Tenant Configuration**:

```typescript
{
  id: "cml5ghpwj000o3qe740nckske",
  name: "Apollo Hospital",
  type: "hospital",
  tenantPortalUrl: "https://apollo.healthai.com"
}
```

**Result**:

```typescript
redirectUrl = "https://apollo.healthai.com";
```

**Note**: Custom domain takes priority over environment variable.

---

### Example 3: Clinic (No Custom Domain)

**Tenant Configuration**:

```typescript
{
  id: "cml5ghpwj000o3qe740nckske",
  name: "Dental Clinic",
  type: "clinic",
  tenantPortalUrl: null
}
```

**Environment Variable**:

```bash
NEXT_PUBLIC_TENANT_URL=https://tenant.healthai.com
```

**Result**:

```typescript
redirectUrl = "https://tenant.healthai.com";
```

---

### Example 4: Super Administrator

**Verification Record**:

```typescript
{
  email: "superadmin@healthai.com",
  tenantId: null  // No tenant
}
```

**Environment Variable**:

```bash
NEXT_PUBLIC_SUPER_ADMIN_URL=https://admin.healthai.com
```

**Result**:

```typescript
redirectUrl = "https://admin.healthai.com";
```

---

## Decision Tree

```
Start: User activates account
  ↓
Is tenantId present?
  ├─ No → Super Admin
  │   └─ redirectUrl = ServiceURLs.superAdmin.public
  │
  └─ Yes → Tenant Admin
      ↓
      Fetch tenant details
      ↓
      Does tenant.tenantPortalUrl exist?
      ├─ Yes → Use custom domain
      │   └─ redirectUrl = tenant.tenantPortalUrl
      │
      └─ No → Check tenant type
          ↓
          Is tenant.type === "diagnostic_center"?
          ├─ Yes → Use diagnostic portal
          │   └─ redirectUrl = ServiceURLs.diagnostic.public
          │
          └─ No → Use default tenant portal
              └─ redirectUrl = ServiceURLs.tenant.public
```

---

## Frontend Handling

After receiving the redirect URL, the frontend should:

1. **Store activation success state**
2. **Redirect to the provided URL**
3. **Show success message** (optional)

**Example Frontend Code**:

```typescript
const response = await fetch("/api/auth/activate", {
  method: "POST",
  body: JSON.stringify({ token, email, password, tenantId }),
});

const data = await response.json();

if (data.success) {
  // Redirect to the portal
  window.location.href = data.redirectUrl;
} else {
  // Show error
  setError(data.error);
}
```

---

## Security Considerations

### 1. URL Validation

**Current**: No validation of redirect URLs  
**Risk**: Potential open redirect vulnerability if custom URLs are not validated

**Recommendation**:

```typescript
function isValidRedirectUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    // Only allow HTTPS in production
    if (process.env.NODE_ENV === "production" && parsed.protocol !== "https:") {
      return false;
    }
    // Whitelist allowed domains
    const allowedDomains = ["healthai.com", "localhost"];
    return allowedDomains.some((domain) => parsed.hostname.endsWith(domain));
  } catch {
    return false;
  }
}
```

### 2. Tenant Isolation

- Redirect URL is determined by `verificationRecord.tenantId`
- Verification token is tied to specific tenant
- Cannot activate for different tenant than token was issued for

### 3. Custom Domain Verification

**Current**: No verification that custom domain is actually owned by tenant  
**Risk**: Tenant could set redirect to malicious domain

**Recommendation**:

- Verify domain ownership before allowing custom portal URL
- Use DNS TXT record verification
- Require HTTPS for custom domains

---

## Testing

### Manual Testing

1. **Test Diagnostic Center Redirect**:

```bash
# Create diagnostic center tenant
# Activate administrator
# Verify redirect to NEXT_PUBLIC_DIAGNOSTIC_URL
```

2. **Test Custom Domain Redirect**:

```bash
# Create tenant with custom tenantPortalUrl
# Activate administrator
# Verify redirect to custom domain
```

3. **Test Default Tenant Redirect**:

```bash
# Create hospital/clinic without custom URL
# Activate administrator
# Verify redirect to NEXT_PUBLIC_TENANT_URL
```

4. **Test Super Admin Redirect**:

```bash
# Create super admin
# Activate account
# Verify redirect to NEXT_PUBLIC_SUPER_ADMIN_URL
```

### Automated Testing

```typescript
describe("Redirect URL Building", () => {
  it("should redirect to custom domain if configured", async () => {
    const tenant = {
      id: "tenant-123",
      type: "hospital",
      tenantPortalUrl: "https://custom.example.com",
    };

    const redirectUrl = determineRedirectUrl(tenant, false);
    expect(redirectUrl).toBe("https://custom.example.com");
  });

  it("should redirect to diagnostic portal for diagnostic centers", async () => {
    const tenant = {
      id: "tenant-123",
      type: "diagnostic_center",
      tenantPortalUrl: null,
    };

    const redirectUrl = determineRedirectUrl(tenant, false);
    expect(redirectUrl).toBe(process.env.NEXT_PUBLIC_DIAGNOSTIC_URL);
  });

  it("should redirect to super admin portal for super admins", async () => {
    const redirectUrl = determineRedirectUrl(null, true);
    expect(redirectUrl).toBe(process.env.NEXT_PUBLIC_SUPER_ADMIN_URL);
  });
});
```

---

## Issues & Improvements

### Current Issues

1. **No URL Validation**: Custom portal URLs are not validated
   - **Impact**: Potential security vulnerability
   - **Solution**: Add URL validation and domain whitelisting

2. **No Fallback for Missing Environment Variables**: If environment variable is missing, error is thrown
   - **Impact**: Activation fails completely
   - **Solution**: Add graceful fallback to default URL

3. **No Tenant Type Validation**: Assumes tenant type is valid
   - **Impact**: Unexpected behavior for unknown tenant types
   - **Solution**: Add tenant type validation

4. **Hardcoded Tenant Type Check**: Only checks for "diagnostic_center"
   - **Impact**: Cannot easily add new portal types
   - **Solution**: Use configuration mapping

### Recommended Improvements

1. **Portal Type Mapping**:

```typescript
const PORTAL_TYPE_MAPPING = {
  diagnostic_center: ServiceURLs.diagnostic.public,
  dental_clinic: ServiceURLs.dental.public, // Future
  default: ServiceURLs.tenant.public,
};

const portalUrl =
  PORTAL_TYPE_MAPPING[tenant.type] || PORTAL_TYPE_MAPPING.default;
```

2. **URL Validation**:

```typescript
if (tenant.tenantPortalUrl) {
  if (isValidRedirectUrl(tenant.tenantPortalUrl)) {
    redirectUrl = tenant.tenantPortalUrl;
  } else {
    console.warn(`Invalid custom portal URL for tenant ${tenant.id}`);
    // Fall through to default logic
  }
}
```

3. **Graceful Fallback**:

```typescript
try {
  redirectUrl = ServiceURLs.diagnostic.public;
} catch (error) {
  console.error("Failed to get diagnostic portal URL:", error);
  redirectUrl = "/"; // Fallback to relative URL
}
```

---

## Summary

**Redirect URL Priority**:

1. ✅ **Custom Domain** (`tenant.tenantPortalUrl`)
2. ✅ **Portal Type** (diagnostic → `NEXT_PUBLIC_DIAGNOSTIC_URL`)
3. ✅ **Default Portal** (`NEXT_PUBLIC_TENANT_URL`)
4. ✅ **Super Admin** (`NEXT_PUBLIC_SUPER_ADMIN_URL`)

**Configuration Sources**:

- ✅ Database: `tenant.tenantPortalUrl` field
- ✅ Environment Variables: `NEXT_PUBLIC_*_URL`
- ✅ ServiceURLs class: Centralized URL management

**Key Files**:

- ✅ `apps/healthai/app/api/auth/activate/route.ts` - Redirect logic
- ✅ `packages/config/src/urls.ts` - ServiceURLs configuration
- ✅ `packages/database/prisma/management/schema.prisma` - Tenant model

**Security**:

- ⚠️ No URL validation (needs improvement)
- ✅ Tenant isolation enforced
- ⚠️ No custom domain verification (needs improvement)
