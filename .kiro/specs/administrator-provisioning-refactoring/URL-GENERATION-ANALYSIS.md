# Activation & Reset Link URL Generation Analysis

**Date**: 2026-02-02  
**Purpose**: Document how activation and password reset URLs are determined across the platform

---

## Overview

The platform uses multiple services to generate activation and password reset links. The URL generation logic is distributed across different services depending on the user type and context.

---

## URL Generation Services

### 1. AdministratorOrchestratorService

**Location**: `packages/services/src/platform/administrator/administrator-orchestrator.service.ts`

**Purpose**: Generates URLs for tenant administrators

#### Activation Link

```typescript
private static buildActivationLink(
  email: string,
  token: string,
  tenantId: string
): string {
  const baseUrl = ServiceURLs.authGateway.public
  return `${baseUrl}/activate?email=${encodeURIComponent(email)}&token=${token}&tenantId=${tenantId}`
}
```

**URL Format**:

```
{authGatewayUrl}/activate?email={email}&token={token}&tenantId={tenantId}
```

**Example**:

```
https://healthai.com/activate?email=admin@example.com&token=abc123&tenantId=cml5ghpwj000o3qe740nckske
```

**Configuration**:

- Uses `ServiceURLs.authGateway.public`
- Reads from `NEXT_PUBLIC_AUTH_GATEWAY_URL` environment variable
- No fallback - throws error if not configured

#### Password Reset Link

```typescript
private static buildPasswordResetLink(
  email: string,
  token: string,
  tenantId: string
): string {
  const baseUrl = ServiceURLs.authGateway.public
  return `${baseUrl}/reset-password?email=${encodeURIComponent(email)}&token=${token}&tenantId=${tenantId}`
}
```

**URL Format**:

```
{authGatewayUrl}/reset-password?email={email}&token={token}&tenantId={tenantId}
```

**Example**:

```
https://healthai.com/reset-password?email=admin@example.com&token=xyz789&tenantId=cml5ghpwj000o3qe740nckske
```

**Configuration**:

- Uses `ServiceURLs.authGateway.public`
- Reads from `NEXT_PUBLIC_AUTH_GATEWAY_URL` environment variable
- No fallback - throws error if not configured

---

### 2. TenantNotificationService

**Location**: `packages/services/src/platform/tenant-notification-service.ts`

**Purpose**: Sends notification emails with activation/reset links

**Key Functions**:

- `sendTenantAdminWelcomeEmail()` - Sends activation email
- `sendTenantAdminPasswordResetEmail()` - Sends password reset email
- `sendUserWelcomeEmail()` - Sends user activation email
- `sendUserPasswordResetEmail()` - Sends user password reset email
- `sendStaffInvitationEmail()` - Sends staff invitation email

**Note**: This service **receives** the activation/reset links as parameters. It does NOT generate them.

```typescript
export async function sendTenantAdminWelcomeEmail(
  tenantId: string,
  adminEmail: string,
  credentials: {
    email: string;
    activationLink: string; // ← Received as parameter
    tenantName: string;
  },
);
```

---

### 3. AdministratorNotificationService

**Location**: `packages/services/src/platform/administrator/administrator-notification.service.ts`

**Purpose**: Wrapper service that coordinates email sending for administrators

**Key Functions**:

- `sendWelcomeEmail()` - Receives activation link and delegates to TenantNotificationService
- `sendPasswordResetEmail()` - Receives reset link and delegates to TenantNotificationService

**Note**: This service also **receives** links as parameters and delegates to TenantNotificationService.

```typescript
static async sendWelcomeEmail(
  admin: Administrator,
  activationLink: string  // ← Received as parameter
): Promise<void> {
  // Get tenant details
  const tenant = await managementDb.tenant.findUnique({
    where: { id: admin.tenantId }
  })

  // Delegate to TenantNotificationService
  await sendTenantAdminWelcomeEmail(admin.tenantId, admin.email, {
    email: admin.email,
    activationLink,  // ← Passed through
    tenantName: tenant.name
  })
}
```

---

## URL Generation Flow

### Administrator Creation Flow

```
1. Super Admin creates administrator
   ↓
2. AdministratorOrchestratorService.createAdministrator()
   ↓
3. Generate activation token
   ↓
4. Build activation link using buildActivationLink()
   - Uses: NEXT_PUBLIC_APP_URL environment variable
   - Format: {baseUrl}/activate?email={email}&token={token}&tenantId={tenantId}
   ↓
5. Pass link to AdministratorNotificationService.sendWelcomeEmail()
   ↓
6. Delegate to TenantNotificationService.sendTenantAdminWelcomeEmail()
   ↓
7. Email sent with activation link
```

### Password Reset Flow

```
1. Super Admin resets administrator password
   ↓
2. AdministratorOrchestratorService.resetPassword()
   ↓
3. Generate reset token
   ↓
4. Build reset link using buildPasswordResetLink()
   - Uses: NEXT_PUBLIC_APP_URL environment variable
   - Format: {baseUrl}/reset-password?email={email}&token={token}&tenantId={tenantId}
   ↓
5. Pass link to AdministratorNotificationService.sendPasswordResetEmail()
   ↓
6. Delegate to TenantNotificationService.sendTenantAdminPasswordResetEmail()
   ↓
7. Email sent with reset link
```

---

## Base URL Determination

### Environment Variable: `NEXT_PUBLIC_AUTH_GATEWAY_URL`

**Priority**:

1. **ServiceURLs Configuration**: `ServiceURLs.authGateway.public`
2. **Environment Variable**: `NEXT_PUBLIC_AUTH_GATEWAY_URL`
3. **Error**: Throws error if not configured (no fallback)

**Why Auth Gateway?**

- The auth gateway (`healthai` app) handles all authentication operations
- Activation and password reset pages are hosted on the auth gateway
- After successful activation, the auth gateway redirects to the appropriate portal

**Configuration Locations**:

- `.env` file in root
- `.env.local` file in root
- Deployment environment variables

**Example Values**:

```bash
# Development
NEXT_PUBLIC_AUTH_GATEWAY_URL=http://localhost:3000

# Staging
NEXT_PUBLIC_AUTH_GATEWAY_URL=https://staging.healthai.com

# Production
NEXT_PUBLIC_AUTH_GATEWAY_URL=https://healthai.com
```

---

## URL Components

### Activation URL

| Component  | Description                     | Example                     | Required |
| ---------- | ------------------------------- | --------------------------- | -------- |
| `baseUrl`  | Base application URL            | `https://healthai.com`      | Yes      |
| `path`     | Activation endpoint             | `/activate`                 | Yes      |
| `email`    | User email (URL encoded)        | `admin@example.com`         | Yes      |
| `token`    | Activation token (64 chars hex) | `abc123...`                 | Yes      |
| `tenantId` | Tenant CUID                     | `cml5ghpwj000o3qe740nckske` | Yes      |

### Password Reset URL

| Component  | Description                | Example                     | Required |
| ---------- | -------------------------- | --------------------------- | -------- |
| `baseUrl`  | Base application URL       | `https://healthai.com`      | Yes      |
| `path`     | Reset endpoint             | `/reset-password`           | Yes      |
| `email`    | User email (URL encoded)   | `admin@example.com`         | Yes      |
| `token`    | Reset token (64 chars hex) | `xyz789...`                 | Yes      |
| `tenantId` | Tenant CUID                | `cml5ghpwj000o3qe740nckske` | Yes      |

---

## Token Generation

### Activation Token

```typescript
// Generated by AuthIdentityService
const activationToken = AuthIdentityService.generateActivationToken();
// Returns: 64-character hexadecimal string
// Example: "f87c6fe1d5da7d1d03d19ffa586579bb2288a77616c8d527f866df8bcc44966d"
```

**Implementation**:

```typescript
static generateActivationToken(): string {
  return crypto.randomBytes(32).toString("hex");
}
```

### Token Storage

```typescript
// Token is hashed before storage
const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

await AuthIdentityService.storeVerificationToken(
  email,
  activationToken,
  expiresAt,
  "ACTIVATION",
  tenantId,
);
```

---

## Security Considerations

### 1. Token Hashing

- Tokens are hashed using SHA-256 before storage
- Only the hash is stored in the database
- Original token is sent in email link

### 2. Token Expiration

- **Activation tokens**: 24 hours
- **Reset tokens**: 1 hour

### 3. Single Use

- Tokens are marked as "used" after successful activation/reset
- Cannot be reused

### 4. Email Encoding

- Email addresses are URL-encoded in links
- Prevents issues with special characters

---

## API Endpoints

### Activation Endpoint

**Route**: `apps/healthai/app/api/auth/activate/route.ts`

**Method**: POST

**Request Body**:

```typescript
{
  token: string,
  email: string,
  password: string,
  tenantId?: string  // Optional for super admin
}
```

**Process**:

1. Validate request body
2. Verify token (hash and lookup)
3. Hash new password
4. Update AuthIdentity
5. Mark token as used
6. Return redirect URL

### Password Reset Endpoint

**Route**: `apps/healthai/app/api/auth/reset-password/route.ts` (assumed)

**Method**: POST

**Request Body**:

```typescript
{
  token: string,
  email: string,
  newPassword: string,
  tenantId?: string
}
```

---

## Redirect URL Determination

After successful activation, the API determines where to redirect the user:

```typescript
let redirectUrl = "/";

if (verificationRecord.tenantId) {
  // Tenant-specific redirect
  const tenant = await TenantService.getTenant(verificationRecord.tenantId);

  if (tenant) {
    // Priority:
    // 1. Tenant-specific URL (custom domain)
    if (tenant.tenantPortalUrl) {
      redirectUrl = tenant.tenantPortalUrl;
    }
    // 2. Environment variable for portal type
    else if (tenant.type === "diagnostic_center") {
      redirectUrl = ServiceURLs.diagnostic.public;
    }
    // 3. Default tenant portal
    else {
      redirectUrl = ServiceURLs.tenant.public;
    }
  }
} else {
  // Super admin redirect
  redirectUrl = ServiceURLs.superAdmin.public;
}
```

**Redirect Priority**:

1. **Custom Domain**: `tenant.tenantPortalUrl` (if configured)
2. **Portal Type**: Based on `tenant.type` (diagnostic, dental, etc.)
3. **Default Portal**: Generic tenant portal
4. **Super Admin**: Super admin portal (if no tenantId)

---

## Configuration Requirements

### Environment Variables

**Required**:

```bash
# Auth Gateway URL (where activation/reset pages are hosted)
NEXT_PUBLIC_AUTH_GATEWAY_URL=https://healthai.com
```

**Why Auth Gateway?**
The auth gateway (healthai app) is the centralized authentication service that:

- Hosts the `/activate` and `/reset-password` pages
- Handles authentication for all portals
- Redirects users to the appropriate portal after activation

**Optional** (for redirect URLs after activation):

```bash
# Service URLs (from @healthai/config)
NEXT_PUBLIC_TENANT_PORTAL_URL=https://tenant.healthai.com
NEXT_PUBLIC_DIAGNOSTIC_PORTAL_URL=https://diagnostic.healthai.com
NEXT_PUBLIC_SUPER_ADMIN_PORTAL_URL=https://admin.healthai.com
```

---

## Issues & Improvements

### Current Issues

1. **Hardcoded Path**: The `/activate` and `/reset-password` paths are hardcoded
   - **Impact**: Cannot easily change activation/reset URLs
   - **Solution**: Move to configuration

2. **Single Base URL**: Uses same base URL for all portals
   - **Impact**: All activation links point to same domain
   - **Solution**: Use portal-specific URLs based on tenant type

3. **No URL Validation**: No validation that generated URLs are accessible
   - **Impact**: Broken links if environment variable is wrong
   - **Solution**: Add URL validation

### Recommended Improvements

1. **Portal-Specific URLs**:

```typescript
private static buildActivationLink(
  email: string,
  token: string,
  tenantId: string
): string {
  // Determine portal URL based on tenant type
  const tenant = await getTenant(tenantId);
  const baseUrl = determinePortalUrl(tenant);

  return `${baseUrl}/activate?email=${encodeURIComponent(email)}&token=${token}&tenantId=${tenantId}`;
}
```

2. **Configurable Paths**:

```typescript
const ACTIVATION_PATH = process.env.ACTIVATION_PATH || "/activate";
const RESET_PATH = process.env.RESET_PASSWORD_PATH || "/reset-password";
```

3. **URL Validation**:

```typescript
function validateUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}
```

---

## Testing

### Manual Testing

1. **Check Environment Variable**:

```bash
echo $NEXT_PUBLIC_APP_URL
```

2. **Test Activation Link Generation**:

```typescript
const link = AdministratorOrchestratorService.buildActivationLink(
  "test@example.com",
  "test-token-123",
  "cml5ghpwj000o3qe740nckske",
);
console.log(link);
// Expected: https://healthai.com/activate?email=test@example.com&token=test-token-123&tenantId=cml5ghpwj000o3qe740nckske
```

3. **Test Email Delivery**:

- Create administrator
- Check email inbox
- Verify activation link format
- Click link and verify it works

---

## Summary

**URL Generation Responsibility**:

- ✅ **AdministratorOrchestratorService**: Generates activation/reset URLs
- ✅ **AdministratorNotificationService**: Passes URLs to email service
- ✅ **TenantNotificationService**: Sends emails with URLs

**Base URL Source**:

- ✅ Environment variable: `NEXT_PUBLIC_APP_URL`
- ✅ Fallback: `http://localhost:3000`

**URL Format**:

- ✅ Activation: `{baseUrl}/activate?email={email}&token={token}&tenantId={tenantId}`
- ✅ Reset: `{baseUrl}/reset-password?email={email}&token={token}&tenantId={tenantId}`

**Security**:

- ✅ Tokens are hashed before storage
- ✅ Tokens expire (24h for activation, 1h for reset)
- ✅ Tokens are single-use
- ✅ Email addresses are URL-encoded
