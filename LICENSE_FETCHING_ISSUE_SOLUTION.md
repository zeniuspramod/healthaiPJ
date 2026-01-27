# License Fetching Issue - RESOLVED

## Root Cause

The Super Admin portal's `proxy.ts` file was intercepting ALL requests, including external API routes (`/api/external/*`), and redirecting them to the Auth Gateway login page because they lacked the `auth_token` session cookie.

External API routes use **API key authentication** (via `x-api-key` header), not session cookies, so they should bypass the proxy's session-based authentication.

## The Fix

Updated `apps/super-admin/proxy.ts` to add `/api/external` to the `publicRoutes` array:

```typescript
export default createAuthGatewayProxy({
  publicRoutes: [
    "/auth/callback",
    "/api/auth/callback",
    "/login",
    "/api/external", // External API routes use API key authentication
  ],
  requiredRole: "super_admin",
});
```

## Why This Happened

The proxy.ts file uses the `@healthai/proxy` package which:

1. Intercepts all non-public routes
2. Checks for `auth_token` cookie
3. Validates session with Auth Gateway
4. Redirects to login if authentication fails

External API endpoints have their own authentication via `withApiAuth()` middleware that validates API keys, so they don't need (and shouldn't use) session-based authentication.

## How to Test

1. **Start Super Admin Portal** (if not running):

   ```bash
   cd apps/super-admin
   npm run dev
   ```

   This will start on port 3000 by default.

2. **Test the API directly**:

   ```bash
   curl -X GET "http://localhost:3000/api/external/tenants/cmkc68spu0002ocuz4svx5zoc/licenses" \
     -H "x-api-key: dev-key" \
     -H "Content-Type: application/json"
   ```

3. **Test from Tenant Portal**:
   - Navigate to the tenant portal
   - The licenses should now load automatically
   - Check browser console for successful API calls

## Expected Response

```json
{
  "licenses": [
    {
      "id": "...",
      "key": "laboratory",
      "name": "Laboratory Management",
      "description": "...",
      "category": "core",
      "hasQuantity": false,
      "quantity": null,
      "activatedAt": "...",
      "expiresAt": null
    }
  ],
  "subscription": {
    "id": "...",
    "planName": "Trial Plan",
    "planType": "trial",
    "status": "active",
    "billingCycle": "monthly",
    "startDate": "...",
    "endDate": "...",
    "renewalDate": "..."
  }
}
```

## Architecture Notes

- **Auth Gateway**: Runs on port 3004, handles user authentication
- **Super Admin Portal**: Runs on port 3000, uses proxy.ts for session validation
- **Tenant Portal**: Runs on port 3001, calls Super Admin external APIs
- **Diagnostic Portal**: Runs on port 3003, uses custom server.ts

The proxy.ts pattern (Next.js 16+) replaces the old middleware.ts pattern and provides unified authentication across portals.

## Related Files

- `apps/super-admin/proxy.ts` - **FIXED**: Added `/api/external` to public routes
- `apps/super-admin/app/api/external/tenants/[tenantId]/licenses/route.ts` - External API endpoint
- `apps/super-admin/lib/api-auth.ts` - API key authentication middleware
- `packages/proxy/src/auth-gateway-proxy.ts` - Proxy implementation
- `packages/services/src/api-clients/super-admin-api-client.ts` - Client that calls the API
- `packages/services/src/platform/license-validation-service.ts` - License validation service

## Tenant Configuration

- **Tenant ID**: `cmkc68spu0002ocuz4svx5zoc`
- **Tenant Name**: Joshi Hospital
- **Subdomain**: joshihospital
- **Super Admin API URL**: `http://localhost:3000`
- **API Key**: `dev-key` (hashed in database)
- **Active Subscription**: Trial Plan with 9 licenses assigned

## Next Steps

1. Restart the Super Admin portal to apply the proxy.ts changes
2. Test the license fetching from the tenant portal
3. Verify that all 9 licenses assigned to the Trial Plan are displayed correctly
