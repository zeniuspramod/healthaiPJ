# Manual Login Flow Testing Guide

This guide walks you through manually testing the complete login flow for both shared and isolated database deployments.

## Prerequisites

1. **Super Admin Portal** running on `http://localhost:3000`
2. **Tenant Portal** code ready (this portal)
3. **PostgreSQL databases** set up:
   - `healthai_super_admin` (Super Admin Portal)
   - `healthai_tenant_patient` (Tenant Portal - Shared Database)

## Automated Test First

Before manual testing, run the automated integration test to verify everything works:

```bash
cd tenant-portal
npx tsx scripts/test-e2e-login-flow.ts
```

This will test both scenarios automatically and confirm the setup is correct.

## Scenario 1: Shared Database Deployment

### Step 1: Create Tenant in Super Admin Portal

1. Open Super Admin Portal: `http://localhost:3000`
2. Login as super admin
3. Navigate to **Tenants** → **Create New Tenant**
4. Fill in tenant details:
   - **Name:** Test Shared Hospital
   - **Type:** Hospital
   - **Email:** shared@test.com
   - **Deployment Model:** **Shared Database** ✅
5. Click **Create Tenant**
6. **Note the Tenant ID** (e.g., `clx1234567890`)

### Step 2: Create Tenant Administrator

1. In Super Admin Portal, go to the tenant details page
2. Navigate to **Administrators** tab
3. Click **Create Administrator**
4. Fill in administrator details:
   - **First Name:** John
   - **Last Name:** Admin
   - **Email:** john.admin@sharedhospital.com
   - **Password:** Admin@123456
   - **Role:** Admin
5. Click **Create**

### Step 3: Create TenantConfig (Manual Method)

If the Super Admin Portal doesn't automatically create TenantConfig, create it manually:

```bash
cd tenant-portal
npx tsx
```

Then in the Node REPL:

```typescript
const { TenantConfigService } = require('./lib/services/tenant-config-service')

await TenantConfigService.createConfig({
  tenantId: 'clx1234567890', // Use actual tenant ID from Step 1
  tenantName: 'Test Shared Hospital',
  deploymentModel: 'shared',
  superAdminApiUrl: 'http://localhost:3000',
  superAdminApiKey: 'your-api-key-here',
  timezone: 'America/New_York',
})

console.log('TenantConfig created!')
```

### Step 4: Configure Tenant Portal

1. Open `tenant-portal/.env`
2. Set the TENANT_ID:

```bash
TENANT_ID="clx1234567890"  # Use actual tenant ID from Step 1
```

3. Verify DATABASE_URL points to shared database:

```bash
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/healthai_tenant_patient"
```

### Step 5: Start Tenant Portal

```bash
cd tenant-portal
npm run dev
```

The portal should start on `http://localhost:3001`

### Step 6: Test Login

1. Open browser: `http://localhost:3001`
2. You should see the login page
3. Enter credentials:
   - **Email:** john.admin@sharedhospital.com
   - **Password:** Admin@123456
4. Click **Sign In**

### Expected Results ✅

- ✅ Login successful
- ✅ Redirected to dashboard
- ✅ User name displayed in header
- ✅ Can access tenant features
- ✅ Database queries use shared database with tenantId filtering

### Verification

Check the console logs - you should see:
```
Deployment Model: shared
Requires Tenant Filter: true
```

---

## Scenario 2: Isolated Database Deployment

### Step 1: Create Tenant in Super Admin Portal

1. Open Super Admin Portal: `http://localhost:3000`
2. Login as super admin
3. Navigate to **Tenants** → **Create New Tenant**
4. Fill in tenant details:
   - **Name:** Test Isolated Hospital
   - **Type:** Hospital
   - **Email:** isolated@test.com
   - **Deployment Model:** **Isolated Database** ✅
5. Click **Create Tenant**
6. **Note the Tenant ID** (e.g., `clx9876543210`)
7. **Note the Database Connection String** (if provided)

### Step 2: Create Tenant Administrator

1. In Super Admin Portal, go to the tenant details page
2. Navigate to **Administrators** tab
3. Click **Create Administrator**
4. Fill in administrator details:
   - **First Name:** Jane
   - **Last Name:** Admin
   - **Email:** jane.admin@isolatedhospital.com
   - **Password:** Admin@123456
   - **Role:** Admin
5. Click **Create**

### Step 3: Create TenantConfig (Manual Method)

```bash
cd tenant-portal
npx tsx
```

Then in the Node REPL:

```typescript
const { TenantConfigService } = require('./lib/services/tenant-config-service')

await TenantConfigService.createConfig({
  tenantId: 'clx9876543210', // Use actual tenant ID from Step 1
  tenantName: 'Test Isolated Hospital',
  deploymentModel: 'isolated',
  databaseConnectionString: 'postgresql://postgres:postgres@localhost:5432/healthai_tenant_patient', // For testing, use same DB
  superAdminApiUrl: 'http://localhost:3000',
  superAdminApiKey: 'your-api-key-here',
  timezone: 'America/New_York',
})

console.log('TenantConfig created!')
```

**Note:** For testing purposes, we're using the same database. In production, this would be a separate dedicated database.

### Step 4: Configure Tenant Portal

1. Open `tenant-portal/.env`
2. Set the TENANT_ID:

```bash
TENANT_ID="clx9876543210"  # Use actual tenant ID from Step 1
```

3. DATABASE_URL can remain the same (for testing):

```bash
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/healthai_tenant_patient"
```

### Step 5: Start Tenant Portal

```bash
cd tenant-portal
npm run dev
```

The portal should start on `http://localhost:3001`

### Step 6: Test Login

1. Open browser: `http://localhost:3001`
2. You should see the login page
3. Enter credentials:
   - **Email:** jane.admin@isolatedhospital.com
   - **Password:** Admin@123456
4. Click **Sign In**

### Expected Results ✅

- ✅ Login successful
- ✅ Redirected to dashboard
- ✅ User name displayed in header
- ✅ Can access tenant features
- ✅ Database queries use isolated database (no tenantId filtering needed)

### Verification

Check the console logs - you should see:
```
Deployment Model: isolated
Requires Tenant Filter: false
```

---

## Troubleshooting

### Issue: "TENANT_ID environment variable is not set"

**Solution:** Make sure you've set `TENANT_ID` in `tenant-portal/.env`

### Issue: "Tenant configuration not found"

**Solution:** Create TenantConfig using the manual method in Step 3

### Issue: "User not found" or "Invalid password"

**Solution:** 
1. Verify the administrator was created in Super Admin Portal
2. Check the email and password are correct
3. Verify the user exists in the database:

```sql
SELECT * FROM users WHERE email = 'john.admin@sharedhospital.com';
```

### Issue: "Database connection failed"

**Solution:**
1. Verify PostgreSQL is running
2. Check DATABASE_URL in `.env` is correct
3. Test connection:

```bash
npx tsx scripts/test-db-connection.ts
```

### Issue: "Patients should use the Patient Portal"

**Solution:** The user has role 'patient'. Create a user with role 'admin', 'doctor', or 'nurse'.

---

## Verification Checklist

### Shared Database Deployment
- [ ] Tenant created in Super Admin Portal with "shared" deployment model
- [ ] Administrator created for tenant
- [ ] TenantConfig created with deploymentModel='shared'
- [ ] TENANT_ID set in tenant-portal/.env
- [ ] Login successful
- [ ] Dashboard loads correctly
- [ ] Database connection uses shared database
- [ ] Queries include tenantId filtering

### Isolated Database Deployment
- [ ] Tenant created in Super Admin Portal with "isolated" deployment model
- [ ] Administrator created for tenant
- [ ] TenantConfig created with deploymentModel='isolated' and databaseConnectionString
- [ ] TENANT_ID set in tenant-portal/.env
- [ ] Login successful
- [ ] Dashboard loads correctly
- [ ] Database connection uses isolated database
- [ ] Queries do NOT include tenantId filtering (physical isolation)

---

## Next Steps

Once both scenarios work:

1. ✅ **Proceed with Task 5.5:** Implement Super Admin API client
2. ✅ **Proceed with Task 5.6:** Implement license validation service
3. ✅ **Proceed with Task 5.7:** Implement integration configuration service

The foundation is solid and you can now build the remaining features with confidence!

---

## Quick Test Commands

```bash
# Run automated integration test
npx tsx scripts/test-e2e-login-flow.ts

# Test database connection
npx tsx scripts/test-db-connection.ts

# Test authentication
npx tsx scripts/test-auth.ts

# Test TenantConfig service
npx tsx scripts/test-tenant-config-service.ts
```

---

## Architecture Notes

### Current Setup (Single-Tenant Instance)
- Each Tenant Portal instance serves ONE tenant
- Tenant is determined by TENANT_ID environment variable
- This is the correct architecture for isolated deployments
- For shared deployments, multiple tenant instances can share the same database

### Future Enhancement (Multi-Tenant Instance)
- Single Tenant Portal instance could serve multiple tenants
- Tenant determined by subdomain or URL parameter
- Would require additional routing logic
- Not needed for MVP

---

## Support

If you encounter issues:

1. Check the console logs for detailed error messages
2. Run the automated test: `npx tsx scripts/test-e2e-login-flow.ts`
3. Verify database connections
4. Check that all environment variables are set correctly
5. Review the implementation documentation in `TASK_5_4_TENANT_CONFIG_IMPLEMENTATION.md`
