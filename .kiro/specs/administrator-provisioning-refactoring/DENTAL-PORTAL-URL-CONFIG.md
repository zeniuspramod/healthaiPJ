# Dental Portal URL Configuration

**Date**: 2026-02-02  
**Purpose**: Add dental portal URL configuration to ServiceURLs  
**Status**: ✅ COMPLETE

---

## Overview

Added dental portal URL configuration to the centralized `ServiceURLs` class to support dental clinic redirects after activation.

---

## Changes Made

### 1. ServiceURLs Configuration

**File**: `packages/config/src/urls.ts`

#### Added Dental Portal Getter

```typescript
/**
 * Dental Portal URLs
 * @returns {object} Public and API URLs for dental portal
 */
static get dental() {
  return {
    get public() {
      return ServiceURLs.getRequired("NEXT_PUBLIC_DENTAL_PORTAL_URL");
    },
    get api() {
      return ServiceURLs.getRequired("DENTAL_API_BASE_URL");
    },
  };
}
```

#### Updated Browser Environment Variable Getter

```typescript
private static getBrowserEnv(key: string): string | undefined {
  switch (key) {
    // ... existing cases
    case "NEXT_PUBLIC_DENTAL_PORTAL_URL":
      return process.env.NEXT_PUBLIC_DENTAL_PORTAL_URL;
    // ... other cases
  }
}
```

#### Updated Validation Method

```typescript
static validate(): void {
  try {
    this.authGateway;
    this.superAdmin;
    this.diagnostic;
    this.tenant;
    this.patient;
    this.dental;  // ← Added
    this.healthai;
    console.log("✅ All service URLs configured correctly");
  } catch (error) {
    console.error("❌ URL validation failed:", error);
    throw error;
  }
}
```

---

### 2. Activation Route Redirect Logic

**File**: `apps/healthai/app/api/auth/activate/route.ts`

#### Updated Redirect Logic

```typescript
if (tenant.tenantPortalUrl) {
  redirectUrl = tenant.tenantPortalUrl;
} else if (tenant.type === "diagnostic_center") {
  redirectUrl = ServiceURLs.diagnostic.public;
} else if (tenant.type === "clinic") {
  // Check if it's a dental clinic
  const specialties = tenant.specialties || [];
  const isDental = specialties.some(
    (ts: any) => ts.specialty?.name === "Dental",
  );

  if (isDental) {
    redirectUrl = ServiceURLs.dental.public; // ← Dental portal
  } else {
    redirectUrl = ServiceURLs.tenant.public; // ← Regular clinic
  }
} else {
  redirectUrl = ServiceURLs.tenant.public;
}
```

---

## Environment Variables

### Required Configuration

```bash
# Dental Portal URLs
NEXT_PUBLIC_DENTAL_PORTAL_URL=http://localhost:3005
DENTAL_PORTAL_URL=http://localhost:3005
DENTAL_API_BASE_URL=http://localhost:3005/api
```

### Environment Examples

**Development**:

```bash
NEXT_PUBLIC_DENTAL_PORTAL_URL=http://localhost:3005
DENTAL_PORTAL_URL=http://localhost:3005
DENTAL_API_BASE_URL=http://localhost:3005/api
```

**Staging**:

```bash
NEXT_PUBLIC_DENTAL_PORTAL_URL=https://dental-staging.healthai.com
DENTAL_PORTAL_URL=https://dental-staging.healthai.com
DENTAL_API_BASE_URL=https://dental-staging.healthai.com/api
```

**Production**:

```bash
NEXT_PUBLIC_DENTAL_PORTAL_URL=https://dental.healthai.com
DENTAL_PORTAL_URL=https://dental.healthai.com
DENTAL_API_BASE_URL=https://dental.healthai.com/api
```

---

## Dental Clinic Detection

### How It Works

1. **Check Tenant Type**: Must be `"clinic"`
2. **Check Specialties**: Look for specialty with name `"Dental"`
3. **Redirect Accordingly**:
   - Dental clinic → `ServiceURLs.dental.public`
   - Regular clinic → `ServiceURLs.tenant.public`

### Database Structure

**Tenant Model**:

```typescript
{
  id: string,
  type: "clinic",  // Must be clinic
  specialties: [
    {
      specialty: {
        id: string,
        name: "Dental"  // Dental specialty
      }
    }
  ]
}
```

---

## Redirect Priority

### For Dental Clinics

**Priority Order**:

1. **Custom Domain** (Highest) → `tenant.tenantPortalUrl`
2. **Dental Portal** → `ServiceURLs.dental.public` (if specialty is Dental)
3. **Default Tenant Portal** (Fallback) → `ServiceURLs.tenant.public`

### Complete Decision Tree

```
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
          └─ No → Is tenant.type === "clinic"?
              ├─ Yes → Check specialties
              │   ↓
              │   Has "Dental" specialty?
              │   ├─ Yes → Use dental portal
              │   │   └─ redirectUrl = ServiceURLs.dental.public
              │   │
              │   └─ No → Use default tenant portal
              │       └─ redirectUrl = ServiceURLs.tenant.public
              │
              └─ No → Use default tenant portal
                  └─ redirectUrl = ServiceURLs.tenant.public
```

---

## Usage Examples

### Example 1: Dental Clinic (No Custom Domain)

**Tenant Configuration**:

```typescript
{
  id: "cml5ghpwj000o3qe740nckske",
  name: "Smile Dental Clinic",
  type: "clinic",
  tenantPortalUrl: null,
  specialties: [
    {
      specialty: {
        id: "specialty-123",
        name: "Dental"
      }
    }
  ]
}
```

**Environment Variable**:

```bash
NEXT_PUBLIC_DENTAL_PORTAL_URL=http://localhost:3005
```

**Result**:

```typescript
redirectUrl = "http://localhost:3005";
```

---

### Example 2: Dental Clinic with Custom Domain

**Tenant Configuration**:

```typescript
{
  id: "cml5ghpwj000o3qe740nckske",
  name: "Premium Dental",
  type: "clinic",
  tenantPortalUrl: "https://premium-dental.healthai.com",
  specialties: [
    {
      specialty: {
        id: "specialty-123",
        name: "Dental"
      }
    }
  ]
}
```

**Result**:

```typescript
redirectUrl = "https://premium-dental.healthai.com";
```

**Note**: Custom domain takes priority over portal type.

---

### Example 3: Regular Clinic (Non-Dental)

**Tenant Configuration**:

```typescript
{
  id: "cml5ghpwj000o3qe740nckske",
  name: "General Health Clinic",
  type: "clinic",
  tenantPortalUrl: null,
  specialties: [
    {
      specialty: {
        id: "specialty-456",
        name: "General Practice"
      }
    }
  ]
}
```

**Environment Variable**:

```bash
NEXT_PUBLIC_TENANT_URL=http://localhost:3002
```

**Result**:

```typescript
redirectUrl = "http://localhost:3002";
```

---

## ServiceURLs API

### Accessing Dental Portal URLs

```typescript
import { ServiceURLs } from "@healthai/config";

// Get public dental portal URL
const dentalPortalUrl = ServiceURLs.dental.public;
// Returns: http://localhost:3005 (development)

// Get dental API base URL
const dentalApiUrl = ServiceURLs.dental.api;
// Returns: http://localhost:3005/api (development)
```

### Error Handling

```typescript
try {
  const dentalUrl = ServiceURLs.dental.public;
  console.log("Dental portal URL:", dentalUrl);
} catch (error) {
  console.error("Dental portal URL not configured:", error);
  // Error: Missing required environment variable: NEXT_PUBLIC_DENTAL_PORTAL_URL
}
```

---

## Testing

### Manual Testing

1. **Create Dental Clinic Tenant**:

```bash
POST /api/tenants
{
  "name": "Test Dental Clinic",
  "type": "clinic",
  "specialtyIds": ["<dental-specialty-id>"],
  // ... other fields
}
```

2. **Create Administrator**:

```bash
POST /api/tenants/{tenantId}/administrators
{
  "firstName": "Dental",
  "lastName": "Admin",
  "email": "dental@example.com",
  "role": "admin"
}
```

3. **Check Activation Email**:

- Verify activation link received
- Link should point to auth gateway

4. **Complete Activation**:

- Click activation link
- Set password
- Submit form
- **Verify redirect to dental portal** (http://localhost:3005)

### Verification Checklist

- [ ] `NEXT_PUBLIC_DENTAL_PORTAL_URL` environment variable set
- [ ] `ServiceURLs.dental.public` returns correct URL
- [ ] Dental clinic tenant created with "Dental" specialty
- [ ] Administrator activation redirects to dental portal
- [ ] Regular clinic activation redirects to tenant portal
- [ ] Custom domain takes priority over portal type

---

## Integration with Existing Portals

### Portal URLs Summary

| Portal       | Type              | Environment Variable                | Port (Dev) |
| ------------ | ----------------- | ----------------------------------- | ---------- |
| Auth Gateway | Authentication    | `NEXT_PUBLIC_AUTH_GATEWAY_URL`      | 3000       |
| Super Admin  | Management        | `NEXT_PUBLIC_SUPER_ADMIN_URL`       | 3003       |
| Tenant       | Hospital/Clinic   | `NEXT_PUBLIC_TENANT_URL`            | 3002       |
| Diagnostic   | Lab               | `NEXT_PUBLIC_DIAGNOSTIC_URL`        | 3001       |
| **Dental**   | **Dental Clinic** | **`NEXT_PUBLIC_DENTAL_PORTAL_URL`** | **3005**   |
| Patient      | Patient Portal    | `NEXT_PUBLIC_PATIENT_URL`           | 3004       |

---

## Benefits

### 1. Specialized Portal for Dental Clinics

- Dental-specific features and workflows
- Tailored UI for dental operations
- Separate from general tenant portal

### 2. Centralized Configuration

- Uses `ServiceURLs` class
- Consistent with other portals
- Easy to maintain and update

### 3. Flexible Routing

- Supports custom domains
- Automatic portal detection
- Fallback to default portal

### 4. Type Safety

- TypeScript support
- Compile-time checks
- Clear API

---

## Migration Notes

### For Existing Dental Clinics

1. **Add Environment Variables**:

```bash
# Add to .env file
NEXT_PUBLIC_DENTAL_PORTAL_URL=http://localhost:3005
DENTAL_PORTAL_URL=http://localhost:3005
DENTAL_API_BASE_URL=http://localhost:3005/api
```

2. **Restart Services**:

```bash
npm run dev  # Development
# or
pm2 restart all  # Production
```

3. **Verify Configuration**:

```bash
# Check environment variable
echo $NEXT_PUBLIC_DENTAL_PORTAL_URL

# Test ServiceURLs
node -e "const { ServiceURLs } = require('./packages/config/src/urls'); console.log(ServiceURLs.dental.public)"
```

4. **Test Activation Flow**:

- Create test dental administrator
- Complete activation
- Verify redirect to dental portal

---

## Troubleshooting

### Issue: "Missing required environment variable: NEXT_PUBLIC_DENTAL_PORTAL_URL"

**Cause**: Environment variable not set

**Solution**:

```bash
# Add to .env file
NEXT_PUBLIC_DENTAL_PORTAL_URL=http://localhost:3005

# Restart application
npm run dev
```

### Issue: Dental clinic redirects to tenant portal instead of dental portal

**Cause**: Tenant doesn't have "Dental" specialty assigned

**Solution**:

```bash
# Verify tenant has Dental specialty
# Check tenant.specialties array
# Ensure specialty.name === "Dental"
```

### Issue: ServiceURLs.dental.public throws error in browser

**Cause**: `NEXT_PUBLIC_DENTAL_PORTAL_URL` not in `getBrowserEnv()` switch

**Solution**: Already fixed in this update

---

## Summary

**Added**:

- ✅ Dental portal configuration to `ServiceURLs`
- ✅ Dental clinic detection in activation route
- ✅ Redirect logic for dental clinics
- ✅ Environment variable support

**Configuration Required**:

```bash
NEXT_PUBLIC_DENTAL_PORTAL_URL=http://localhost:3005
DENTAL_PORTAL_URL=http://localhost:3005
DENTAL_API_BASE_URL=http://localhost:3005/api
```

**Files Modified**:

- ✅ `packages/config/src/urls.ts`
- ✅ `apps/healthai/app/api/auth/activate/route.ts`

**Status**: ✅ Ready for testing
