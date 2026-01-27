# How to Start the Super Admin Portal

## Problem

Port 3000 is currently running the **Auth Gateway**, not the Super Admin portal.

The tenant portal is trying to call:

```
http://localhost:3000/api/external/tenants/{tenantId}/licenses
```

But it's hitting the Auth Gateway login page instead of the Super Admin API.

## Solution

### Option 1: Run Super Admin on a Different Port (Recommended)

Start the Super Admin portal on port 3003:

```bash
cd apps/super-admin
PORT=3003 npm run dev
```

Then update the tenant configuration to use the correct URL:

```bash
npx tsx apps/tenant/scripts/update-super-admin-url.ts
```

### Option 2: Stop Auth Gateway and Run Super Admin on Port 3000

1. Stop the Auth Gateway (the process on port 3000)
2. Start the Super Admin portal:
   ```bash
   cd apps/super-admin
   npm run dev
   ```

## Verify It's Working

After starting the Super Admin portal, run:

```bash
npx tsx apps/tenant/scripts/check-super-admin-connection.ts
```

This will test:

- ✅ Super Admin portal is running
- ✅ API endpoint exists
- ✅ Authentication works
- ✅ Licenses can be fetched

## Update Tenant Configuration

If you're running Super Admin on port 3003, update the tenant config in the database:

```sql
UPDATE "TenantConfig"
SET "superAdminApiUrl" = 'http://localhost:3003'
WHERE "tenantId" = 'cmkc68spu0002ocuz4svx5zoc';
```

Or use the script (coming next).

## What's Running Where

- **Port 3000**: Auth Gateway (currently running)
- **Port 3001**: Tenant Portal (should be running)
- **Port 3002**: Patient Portal (if running)
- **Port 3003**: Super Admin Portal (needs to be started)

## Quick Start Commands

```bash
# Terminal 1: Super Admin Portal
cd apps/super-admin
PORT=3003 npm run dev

# Terminal 2: Tenant Portal (if not running)
cd apps/tenant
npm run dev

# Terminal 3: Test the connection
npx tsx apps/tenant/scripts/check-super-admin-connection.ts
```
