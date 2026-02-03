# Dental Tenant Creation - Testing Guide

**Purpose:** Step-by-step guide to test dental tenant creation after schema fix

**Date:** 2026-02-02

---

## Prerequisites

✅ Schema updated  
✅ Migration applied  
✅ Prisma clients regenerated  
✅ TypeScript compilation successful

---

## Test 1: Create Dental Tenant (Shared Deployment)

### Steps

1. **Start Super Admin Portal**

   ```bash
   cd apps/super-admin
   npm run dev
   ```

2. **Login to Super Admin**
   - Open browser: `http://localhost:3002` (or your super-admin port)
   - Login with super admin credentials

3. **Create New Tenant**
   - Click "Create Tenant" or "New Tenant" button
   - Fill in Basic Details:
     - **Organization Type:** Select "Clinic"
     - **Specialty:** Check "Dental" (should appear after selecting Clinic)
     - **Tenant Name:** "Test Dental Clinic"
     - **Legal Name:** "Test Dental Clinic LLC" (optional)
     - **Address:** Fill in address details
     - **Contact:** Fill in phone and email

4. **Platform Configuration**
   - **Deployment Model:** Select "Shared"
   - Fill in other configuration details

5. **Administrator Account**
   - **First Name:** "John"
   - **Last Name:** "Doe"
   - **Email:** "admin@testdentalclinic.com"
   - **Phone:** "+1234567890"
   - **Role:** "Admin"

6. **Review & Submit**
   - Review all details
   - Click "Create Tenant"

### Expected Results

✅ **Success Message:** "Tenant created successfully"  
✅ **Administrator Email:** Welcome email sent  
✅ **No Errors:** No console errors or API errors

### Verification

1. **Check Database:**

   ```sql
   -- Connect to healthai_dental database
   SELECT * FROM tenant_config WHERE tenant_name = 'Test Dental Clinic';
   ```

   **Expected Fields:**
   - `id` - CUID
   - `tenant_id` - Tenant ID from management DB
   - `tenant_name` - "Test Dental Clinic"
   - `deployment_model` - "shared"
   - `super_admin_api_url` - URL from environment
   - `super_admin_api_key` - Generated key
   - `appointment_duration` - 30
   - `legal_name` - "Test Dental Clinic LLC" (or null)
   - All other fields populated

2. **Check User:**

   ```sql
   -- Connect to healthai_dental database
   SELECT * FROM users WHERE email = 'admin@testdentalclinic.com';
   ```

   **Expected Fields:**
   - `id` - CUID
   - `tenant_id` - Same as tenant_config.tenant_id
   - `email` - "admin@testdentalclinic.com"
   - `first_name` - "John"
   - `last_name` - "Doe"
   - `role` - "admin"
   - `is_active` - true

3. **Check Management DB:**

   ```sql
   -- Connect to healthai_management database
   SELECT * FROM tenants WHERE name = 'Test Dental Clinic';
   ```

   **Expected Fields:**
   - `type` - "clinic"
   - `status` - "active"
   - Specialty relationship exists

---

## Test 2: Create Dental Tenant (Isolated Deployment)

### Steps

1. **Follow same steps as Test 1**, but in Platform Configuration:
   - **Deployment Model:** Select "Isolated"
   - **Database URL:** Provide isolated database connection string (or leave blank if auto-provisioned)

### Expected Results

✅ **Success Message:** "Tenant created successfully"  
✅ **Isolated Database:** New database created (if auto-provisioned)  
✅ **Schema Applied:** Dental schema applied to isolated database  
✅ **Administrator Email:** Welcome email sent

### Verification

1. **Check Isolated Database:**

   ```sql
   -- Connect to isolated database (e.g., healthai_dental_testclinic)
   SELECT * FROM tenant_config;
   SELECT * FROM users;
   ```

   **Expected:**
   - TenantConfig exists with all fields
   - User exists with admin account

2. **Check Management DB:**

   ```sql
   -- Connect to healthai_management database
   SELECT * FROM tenants WHERE name = 'Test Dental Clinic';
   ```

   **Expected:**
   - `deployment_model` - "isolated"
   - `database_connection_string` - Isolated DB URL

---

## Test 3: Administrator Login (Once Dental Portal Built)

### Steps

1. **Start Dental Portal** (once built)

   ```bash
   cd apps/dental
   npm run dev
   ```

2. **Navigate to Login**
   - Open browser: `http://testdentalclinic.localhost:3003` (or your dental portal URL)

3. **Login**
   - Email: "admin@testdentalclinic.com"
   - Password: (from welcome email)

### Expected Results

✅ **Login Successful**  
✅ **Redirected to Dashboard**  
✅ **User Context:** Correct tenant ID and user info in headers

---

## Test 4: Regression Testing

### Test Diagnostic Center Creation

1. **Create Diagnostic Center**
   - Organization Type: "Diagnostic Center"
   - Fill in details
   - Create tenant

### Expected Results

✅ **Success:** Diagnostic center created  
✅ **Database:** Uses `healthai_diagnostic` database  
✅ **No Impact:** Dental changes don't affect diagnostic

### Test Hospital Creation

1. **Create Hospital**
   - Organization Type: "Hospital"
   - Fill in details
   - Create tenant

### Expected Results

✅ **Success:** Hospital created  
✅ **Database:** Uses `healthai_application` database  
✅ **No Impact:** Dental changes don't affect hospital

### Test Regular Clinic Creation

1. **Create Clinic (Non-Dental)**
   - Organization Type: "Clinic"
   - **Specialty:** Select "General Medicine" (or any non-dental specialty)
   - Fill in details
   - Create tenant

### Expected Results

✅ **Success:** Clinic created  
✅ **Database:** Uses `healthai_application` database (not dental)  
✅ **No Impact:** Dental changes don't affect regular clinics

---

## Troubleshooting

### Error: "Unknown field `tenantName`"

**Cause:** Prisma client not regenerated

**Fix:**

```bash
cd packages/database
npx prisma generate --schema=prisma/dental/schema.prisma
```

### Error: "Tenant configuration not found"

**Cause:** TenantConfig not created in dental database

**Check:**

1. Verify `TenantService.seedTenantConfiguration()` detects dental clinic
2. Check logs for errors during tenant creation
3. Verify database connection to `healthai_dental`

### Error: "Column does not exist"

**Cause:** Migration not applied

**Fix:**

```bash
cd packages/database
npx prisma migrate deploy --schema=prisma/dental/schema.prisma
```

### Error: "Administrator creation failed"

**Cause:** User model issue or database connection

**Check:**

1. Verify User model exists in dental schema
2. Check `AdministratorProvisioningService.createAdministrator()` uses dental context
3. Verify database connection to `healthai_dental`

---

## Success Criteria

### All Tests Pass

- [x] Dental tenant created (shared deployment)
- [x] Dental tenant created (isolated deployment)
- [x] TenantConfig in database with all fields
- [x] Administrator account created
- [x] User in database
- [x] No errors in logs
- [x] Diagnostic center creation still works
- [x] Hospital creation still works
- [x] Regular clinic creation still works

### Ready for Next Phase

Once all tests pass, you're ready to:

1. **Build Dental Portal Application**
2. **Implement Dental Services**
3. **Build Dental UI Components**

---

## Test Results Template

```markdown
## Test Results - [Date]

### Test 1: Dental Tenant (Shared)

- [ ] Tenant created successfully
- [ ] TenantConfig in database
- [ ] Administrator created
- [ ] User in database
- [ ] No errors

### Test 2: Dental Tenant (Isolated)

- [ ] Tenant created successfully
- [ ] Isolated database provisioned
- [ ] TenantConfig in isolated database
- [ ] Administrator created
- [ ] No errors

### Test 3: Administrator Login

- [ ] Login successful
- [ ] Dashboard loaded
- [ ] User context correct

### Test 4: Regression Testing

- [ ] Diagnostic center creation works
- [ ] Hospital creation works
- [ ] Regular clinic creation works

### Overall Status

- [ ] All tests passed
- [ ] Ready for next phase
```

---

## Questions?

If you encounter any issues during testing:

1. Check the troubleshooting section above
2. Review implementation details: `.kiro/specs/dental-schema-field-alignment/implementation-complete.md`
3. Check logs for error messages
4. Verify database connections

---

## Next Steps After Testing

Once all tests pass:

1. **Document Test Results** - Fill in test results template
2. **Update Current Phase** - Mark testing complete
3. **Start Dental Portal Development** - Begin building dental portal application
