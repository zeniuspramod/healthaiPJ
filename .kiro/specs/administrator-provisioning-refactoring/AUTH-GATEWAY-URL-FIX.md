# Auth Gateway URL Fix

**Date**: 2026-02-02  
**Issue**: Activation and password reset links using wrong URL  
**Status**: ✅ FIXED

---

## Problem

The `AdministratorOrchestratorService` was using `NEXT_PUBLIC_APP_URL` environment variable to build activation and password reset links, instead of using the proper auth gateway URL from `ServiceURLs` configuration.

### Impact

- Activation emails contained incorrect URLs
- Password reset emails contained incorrect URLs
- Links pointed to wrong service (not the auth gateway)
- Users couldn't activate their accounts or reset passwords

### Root Cause

```typescript
// ❌ INCORRECT - Using generic app URL
private static buildActivationLink(
  email: string,
  token: string,
  tenantId: string
): string {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  return `${baseUrl}/activate?email=${encodeURIComponent(email)}&token=${token}&tenantId=${tenantId}`
}
```

**Problems**:

1. Used `NEXT_PUBLIC_APP_URL` instead of `NEXT_PUBLIC_AUTH_GATEWAY_URL`
2. Had fallback to `localhost:3000` (incorrect in production)
3. Didn't use centralized `ServiceURLs` configuration
4. Links didn't point to the auth gateway service

---

## Solution

Updated `AdministratorOrchestratorService` to use `ServiceURLs.authGateway.public` from the centralized configuration.

### Code Changes

**File**: `packages/services/src/platform/administrator/administrator-orchestrator.service.ts`

#### 1. Added Import

```typescript
import { ServiceURLs } from "@healthai/config";
```

#### 2. Updated buildActivationLink()

```typescript
// ✅ CORRECT - Using auth gateway URL from ServiceURLs
private static buildActivationLink(
  email: string,
  token: string,
  tenantId: string
): string {
  const baseUrl = ServiceURLs.authGateway.public
  return `${baseUrl}/activate?email=${encodeURIComponent(email)}&token=${token}&tenantId=${tenantId}`
}
```

#### 3. Updated buildPasswordResetLink()

```typescript
// ✅ CORRECT - Using auth gateway URL from ServiceURLs
private static buildPasswordResetLink(
  email: string,
  token: string,
  tenantId: string
): string {
  const baseUrl = ServiceURLs.authGateway.public
  return `${baseUrl}/reset-password?email=${encodeURIComponent(email)}&token=${token}&tenantId=${tenantId}`
}
```

---

## Why Auth Gateway?

The **auth gateway** (healthai app) is the centralized authentication service that:

1. **Hosts Authentication Pages**:
   - `/activate` - Account activation page
   - `/reset-password` - Password reset page
   - `/login` - Login page

2. **Handles Authentication**:
   - Validates activation tokens
   - Processes password resets
   - Manages authentication flow

3. **Redirects to Portals**:
   - After successful activation → redirects to appropriate portal
   - After password reset → redirects to login page
   - Determines correct portal based on tenant configuration

4. **Centralized Configuration**:
   - Single source of truth for authentication
   - Consistent authentication experience
   - Easier to maintain and update

---

## Configuration

### Required Environment Variable

```bash
# Auth Gateway URL
NEXT_PUBLIC_AUTH_GATEWAY_URL=https://healthai.com
```

### ServiceURLs Configuration

**File**: `packages/config/src/urls.ts`

```typescript
export class ServiceURLs {
  static get authGateway() {
    return {
      get public() {
        return ServiceURLs.getRequired("NEXT_PUBLIC_AUTH_GATEWAY_URL");
      },
      get internal() {
        return ServiceURLs.getRequired("AUTH_GATEWAY_URL");
      },
    };
  }
}
```

### Environment Examples

**Development**:

```bash
NEXT_PUBLIC_AUTH_GATEWAY_URL=http://localhost:3000
```

**Staging**:

```bash
NEXT_PUBLIC_AUTH_GATEWAY_URL=https://staging.healthai.com
```

**Production**:

```bash
NEXT_PUBLIC_AUTH_GATEWAY_URL=https://healthai.com
```

---

## URL Examples

### Before Fix (Incorrect)

**Activation Link**:

```
http://localhost:3000/activate?email=admin@example.com&token=abc123&tenantId=cml5ghpwj000o3qe740nckske
```

**Problems**:

- Always used `localhost:3000` in development
- Used wrong environment variable in production
- Didn't point to auth gateway

### After Fix (Correct)

**Activation Link**:

```
https://healthai.com/activate?email=admin@example.com&token=abc123&tenantId=cml5ghpwj000o3qe740nckske
```

**Benefits**:

- Uses correct auth gateway URL
- Reads from proper environment variable
- Centralized configuration
- No hardcoded fallback

---

## Testing

### Manual Testing

1. **Create Administrator**:

```bash
# Via Super Admin Portal
POST /api/tenants/{tenantId}/administrators
{
  "firstName": "Test",
  "lastName": "Admin",
  "email": "test@example.com",
  "role": "admin"
}
```

2. **Check Email**:

- Verify activation email received
- Check activation link URL
- Should be: `https://healthai.com/activate?...`

3. **Click Activation Link**:

- Should navigate to auth gateway
- Should show activation page
- Should allow password setup

4. **Complete Activation**:

- Set password
- Submit form
- Should redirect to appropriate portal

### Verification Checklist

- [ ] Activation link uses `NEXT_PUBLIC_AUTH_GATEWAY_URL`
- [ ] Password reset link uses `NEXT_PUBLIC_AUTH_GATEWAY_URL`
- [ ] Links point to auth gateway service
- [ ] No hardcoded `localhost:3000` fallback
- [ ] Uses `ServiceURLs` configuration
- [ ] Environment variable is required (no silent fallback)

---

## Architecture Flow

### Complete Authentication Flow

```
1. Super Admin creates administrator
   ↓
2. AdministratorOrchestratorService.createAdministrator()
   ↓
3. Generate activation token
   ↓
4. Build activation link using ServiceURLs.authGateway.public
   - URL: https://healthai.com/activate?email=...&token=...&tenantId=...
   ↓
5. Send email with activation link
   ↓
6. User clicks link → navigates to auth gateway
   ↓
7. Auth gateway shows activation page
   ↓
8. User sets password and submits
   ↓
9. Auth gateway processes activation
   - Validates token
   - Hashes password
   - Updates AuthIdentity
   - Marks token as used
   ↓
10. Auth gateway determines redirect URL
    - Priority: Custom domain → Portal type → Default
    ↓
11. Auth gateway redirects to portal
    ↓
12. User lands on appropriate portal (tenant/diagnostic/super-admin)
```

---

## Benefits of Fix

### 1. Correct Service Routing

- Links now point to the correct service (auth gateway)
- No more broken activation links
- Consistent authentication experience

### 2. Centralized Configuration

- Uses `ServiceURLs` class for URL management
- Single source of truth
- Easier to update and maintain

### 3. Environment-Aware

- Automatically uses correct URL per environment
- No hardcoded fallbacks
- Fails fast if misconfigured

### 4. Production-Ready

- No `localhost` fallbacks in production
- Proper error handling
- Clear configuration requirements

### 5. Maintainable

- Centralized URL configuration
- Easy to add new portals
- Consistent pattern across services

---

## Related Changes

### Files Modified

1. ✅ `packages/services/src/platform/administrator/administrator-orchestrator.service.ts`
   - Added `ServiceURLs` import
   - Updated `buildActivationLink()` method
   - Updated `buildPasswordResetLink()` method

2. ✅ `.kiro/specs/administrator-provisioning-refactoring/URL-GENERATION-ANALYSIS.md`
   - Updated documentation
   - Corrected environment variable references
   - Added auth gateway explanation

### Files Reviewed (No Changes Needed)

- ✅ `packages/config/src/urls.ts` - Already correct
- ✅ `apps/healthai/app/api/auth/activate/route.ts` - Already correct
- ✅ `packages/services/src/platform/tenant-notification-service.ts` - Receives URLs, doesn't generate

---

## Migration Notes

### For Existing Deployments

1. **Add Environment Variable**:

```bash
# Add to .env file
NEXT_PUBLIC_AUTH_GATEWAY_URL=https://your-auth-gateway-url.com
```

2. **Remove Old Variable** (Optional):

```bash
# Can remove if not used elsewhere
# NEXT_PUBLIC_APP_URL=...
```

3. **Restart Services**:

```bash
# Restart all services to pick up new environment variable
npm run dev  # Development
# or
pm2 restart all  # Production
```

4. **Verify Configuration**:

```bash
# Check that ServiceURLs can access the variable
node -e "console.log(process.env.NEXT_PUBLIC_AUTH_GATEWAY_URL)"
```

### For New Deployments

1. **Set Environment Variable**:

```bash
NEXT_PUBLIC_AUTH_GATEWAY_URL=https://healthai.com
```

2. **No Migration Needed**:

- New deployments will use correct configuration from start

---

## Troubleshooting

### Issue: "Missing required environment variable: NEXT_PUBLIC_AUTH_GATEWAY_URL"

**Cause**: Environment variable not set

**Solution**:

```bash
# Add to .env file
NEXT_PUBLIC_AUTH_GATEWAY_URL=https://healthai.com

# Restart application
npm run dev
```

### Issue: Activation links still using old URL

**Cause**: Application not restarted after environment variable change

**Solution**:

```bash
# Restart application
npm run dev  # Development
pm2 restart all  # Production
```

### Issue: Links point to wrong domain

**Cause**: Incorrect environment variable value

**Solution**:

```bash
# Check current value
echo $NEXT_PUBLIC_AUTH_GATEWAY_URL

# Update to correct value
NEXT_PUBLIC_AUTH_GATEWAY_URL=https://correct-domain.com

# Restart application
```

---

## Summary

**Problem**: Activation/reset links used wrong URL (`NEXT_PUBLIC_APP_URL` instead of auth gateway URL)

**Solution**: Updated to use `ServiceURLs.authGateway.public` from centralized configuration

**Benefits**:

- ✅ Correct service routing
- ✅ Centralized configuration
- ✅ Environment-aware
- ✅ Production-ready
- ✅ Maintainable

**Configuration Required**:

```bash
NEXT_PUBLIC_AUTH_GATEWAY_URL=https://healthai.com
```

**Files Modified**: 1 file
**Documentation Updated**: 1 file
**Status**: ✅ Ready for testing
