# License Management Guide

This guide explains how to manage licenses for your HealthAI tenant portal.

## Overview

The HealthAI platform uses a license-based system to control access to different modules and features. Each tenant must have the appropriate licenses activated to access specific functionality.

## Available Licenses

The following licenses are available:

| License Key  | Name                  | Description                                         | Category  |
| ------------ | --------------------- | --------------------------------------------------- | --------- |
| `laboratory` | Laboratory Management | Lab test orders, results, and diagnostic imaging    | Clinical  |
| `pharmacy`   | Pharmacy Management   | Medication management and dispensing                | Clinical  |
| `inpatient`  | Inpatient Management  | Hospital admission and ward management              | Clinical  |
| `surgery`    | Surgery Management    | Operation theater and surgical procedure management | Clinical  |
| `billing`    | Billing & Invoicing   | Financial management and invoicing                  | Financial |
| `telehealth` | Telehealth            | Video consultations and remote care                 | Digital   |
| `analytics`  | Advanced Analytics    | Reporting and business intelligence                 | Analytics |

## Quick Start

### 1. List All Tenants

To see all available tenants in your system:

```bash
npm run license:list-tenants
```

This will display:

- Tenant names
- Subdomains
- Tenant IDs
- Active status

### 2. View Tenant Licenses

To see what licenses a tenant currently has:

```bash
npm run license:list <tenant-id>
```

Example:

```bash
npm run license:list cm5abc123xyz
```

### 3. Add a Single License

To add a specific license to a tenant:

```bash
npm run license:add <tenant-id> <license-key>
```

Example - Add laboratory license:

```bash
npm run license:add cm5abc123xyz laboratory
```

### 4. Add All Licenses

To add all available licenses to a tenant (useful for development):

```bash
npm run license:add-all <tenant-id>
```

Example:

```bash
npm run license:add-all cm5abc123xyz
```

### 5. Remove a License

To deactivate a license for a tenant:

```bash
npm run license:remove <tenant-id> <license-key>
```

Example:

```bash
npm run license:remove cm5abc123xyz laboratory
```

## Quick Fix for Laboratory License Error

If you're seeing the error:

```json
{
  "error": {
    "code": "LICENSE_REQUIRED",
    "message": "This feature requires the laboratory license..."
  }
}
```

**Quick Solution:**

1. First, find your tenant ID:

```bash
npm run license:list-tenants
```

2. Then add the laboratory license:

```bash
npm run license:add <your-tenant-id> laboratory
```

Or use the dedicated laboratory script:

```bash
npm run license:add-lab <your-tenant-id>
```

3. Verify the license was added:

```bash
npm run license:list <your-tenant-id>
```

4. Refresh your browser and try accessing the laboratory module again.

## Development Mode Bypass

For development purposes, you can bypass license checks by setting environment variables:

```env
NODE_ENV=development
```

Some modules (like inpatient) have development bypasses built-in. Check the `license-validation.ts` middleware for details.

## Understanding the License System

### License Structure

Each license consists of:

- **License Type**: Defines the module/feature (e.g., "laboratory")
- **Subscription License**: Links the license type to a tenant's subscription
- **Status**: Active or Inactive
- **Expiration**: Optional expiration date (null = lifetime)
- **Quantity**: Optional quantity limit for capacity-based licenses

### How Licenses Work

1. **API Route Protection**: API routes use the `withLicense()` middleware wrapper
2. **License Check**: When a request comes in, the system checks if the tenant has an active license
3. **Access Control**: If the license is active and not expired, access is granted
4. **Error Response**: If no valid license exists, a 403 error is returned

### Example API Route with License

```typescript
import { withLicense } from "@/lib/middleware/license-validation"

export const GET = withLicense("laboratory", async (request) => {
  // Your API logic here
  // This code only runs if the tenant has the laboratory license
})
```

## Troubleshooting

### License Not Working After Adding

1. **Clear browser cache**: Hard refresh (Ctrl+Shift+R or Cmd+Shift+R)
2. **Check license status**: Run `npm run license:list <tenant-id>`
3. **Verify tenant ID**: Make sure you're logged in with the correct tenant
4. **Check subscription**: Ensure the tenant has an active subscription

### Script Errors

If you encounter errors running the scripts:

1. **Database connection**: Ensure your database is running and accessible
2. **Environment variables**: Check that your `.env` file is properly configured
3. **Dependencies**: Run `npm install` to ensure all packages are installed

### Finding Your Tenant ID

Your tenant ID can be found in several ways:

1. **From the URL**: When logged in, check the subdomain or URL parameters
2. **From the database**: Query the `tenants` table in your management database
3. **From the script**: Run `npm run license:list-tenants`

## Advanced Usage

### Creating Custom Licenses

To create a custom license type:

1. Add it to the `COMMON_LICENSES` array in `scripts/manage-licenses.ts`
2. Run the add command - the script will automatically create the license type if it doesn't exist

### Batch Operations

You can create a custom script to add licenses to multiple tenants:

```bash
# Add laboratory license to multiple tenants
for tenant_id in cm5abc123 cm5def456 cm5ghi789; do
  npm run license:add $tenant_id laboratory
done
```

### Checking License in Code

To check if a tenant has a license in your application code:

```typescript
import { checkFeatureAccess } from "@/lib/middleware/license-validation"

const hasLab = await checkFeatureAccess(tenantId, "laboratory")
if (hasLab) {
  // Show laboratory features
}
```

## Support

If you continue to experience issues with licenses:

1. Check the console logs for detailed error messages
2. Verify your database schema is up to date
3. Ensure the license validation service is properly configured
4. Contact your system administrator or development team

## Related Files

- `apps/tenant/lib/middleware/license-validation.ts` - License validation logic
- `apps/tenant/scripts/manage-licenses.ts` - License management script
- `apps/tenant/scripts/add-laboratory-license.ts` - Laboratory-specific script
- `packages/database/prisma/management/schema.prisma` - Database schema
