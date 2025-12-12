# Database Provisioning Recovery Guide

## Issue: Failed Database Provisioning with "Invalid initialization vector" Error

### What Happened
When database provisioning fails partway through, it can leave the tenant in an inconsistent state with:
- Partial database configuration data
- Corrupted encrypted data
- Missing or incomplete audit trails
- Database created in PostgreSQL but not properly configured in the system

### Symptoms
- Error: `{"success": false,"error": "Invalid initialization vector","timestamp": "..."}`
- Database tab shows provisioning wizard even though database exists in PostgreSQL
- Tenant has some database fields set but not others
- Unable to complete database configuration

## Recovery Process

### Step 1: Identify Problematic Tenants
Run the diagnostic script to find tenants with database configuration issues:

```bash
cd super-admin-portal
node scripts/check-tenant-database-state.js
```

This will show you all tenants with partial database configurations.

### Step 2: Check Specific Tenant State
To get detailed information about a specific tenant:

```bash
node scripts/check-tenant-database-state.js <tenant-id>
```

Example:
```bash
node scripts/check-tenant-database-state.js cmizohm9q0002h5573lffn6zy
```

### Step 3: Clean Up Failed Provisioning
Run the cleanup script to reset the tenant to a clean state:

```bash
node scripts/cleanup-failed-database-provisioning.js <tenant-id>
```

Example:
```bash
node scripts/cleanup-failed-database-provisioning.js cmizohm9q0002h5573lffn6zy
```

### Step 4: Verify Clean State
Confirm the tenant is now ready for reprovisioning:

```bash
node scripts/check-tenant-database-state.js <tenant-id>
```

You should see: `✅ Clean state - ready for database provisioning`

### Step 5: Reconfigure Database
1. Go to the Super Admin Portal
2. Navigate to the tenant details page
3. Click on the "Database" tab
4. You should now see the database provisioning wizard
5. Choose "Use Existing PostgreSQL Instance"
6. Fill in the correct connection details
7. Test the connection
8. Complete the provisioning

## What the Cleanup Script Does

The cleanup script performs the following operations:

1. **Clears Database Configuration Fields:**
   - `databaseHost` → `null`
   - `databasePort` → `null`
   - `databaseName` → `null`
   - `databaseUsername` → `null`
   - `databasePassword` → `null`
   - `dedicatedDatabaseUrl` → `null`
   - `databaseSSL` → `true` (reset to default)

2. **Removes Configuration History:**
   - Deletes all `DatabaseConfigHistory` entries for the tenant

3. **Cleans Up Related Records:**
   - Removes `DatabaseInstance` records if they exist
   - Removes `DatabaseBackupSchedule` records if they exist

## Manual Database Cleanup (If Needed)

If you also need to clean up the actual PostgreSQL database that was created, you can connect to your PostgreSQL instance and run:

```sql
-- Replace with the actual database and user names that were created
DROP DATABASE IF EXISTS "tenant_cmizohm9q0002h5573lffn6zy";
DROP USER IF EXISTS "user_cmizohm9";
```

**Note:** Only do this if you're sure you want to completely start over with the database.

## Prevention

To prevent this issue in the future:

1. **Test Connection First:** Always test the database connection before proceeding with provisioning
2. **Check Logs:** Monitor the application logs during provisioning for any errors
3. **Verify Credentials:** Ensure the PostgreSQL admin user has proper privileges
4. **Network Connectivity:** Confirm the PostgreSQL instance is accessible from the application server

## Troubleshooting Common Issues

### Issue: "Connection refused"
- **Cause:** PostgreSQL server is not running or not accessible
- **Solution:** Check PostgreSQL service status and firewall settings

### Issue: "Authentication failed"
- **Cause:** Incorrect username or password
- **Solution:** Verify PostgreSQL admin credentials

### Issue: "Database does not exist"
- **Cause:** Trying to connect to a non-existent database
- **Solution:** Use 'postgres' as the database name for admin connections

### Issue: "Permission denied"
- **Cause:** User doesn't have privileges to create databases/users
- **Solution:** Grant CREATEDB and CREATEROLE privileges to the admin user

## Scripts Reference

### check-tenant-database-state.js
- **Purpose:** Diagnose tenant database configuration state
- **Usage:** `node scripts/check-tenant-database-state.js [tenant-id]`
- **Output:** Detailed tenant state analysis and recommendations

### cleanup-failed-database-provisioning.js
- **Purpose:** Clean up failed database provisioning attempts
- **Usage:** `node scripts/cleanup-failed-database-provisioning.js <tenant-id>`
- **Output:** Resets tenant to clean state for reprovisioning

## Recovery Success Indicators

After running the cleanup script, you should see:

1. **In the diagnostic script:**
   ```
   🔍 Analysis:
      ✅ Clean state - ready for database provisioning
   ```

2. **In the UI:**
   - Database tab shows the provisioning wizard
   - No existing configuration displayed
   - All form fields are empty and ready for input

3. **In the database:**
   - All database configuration fields are null
   - No configuration history entries
   - No database instance records

## Support

If you continue to experience issues after following this guide:

1. Check the application logs for detailed error messages
2. Verify PostgreSQL server accessibility and permissions
3. Ensure the foreign key fix has been applied (see DATABASE_PROVISIONING_FOREIGN_KEY_FIX.md)
4. Contact the development team with specific error messages and tenant IDs

---

**Last Updated:** December 10, 2025
**Related Documents:** 
- DATABASE_PROVISIONING_FOREIGN_KEY_FIX.md
- DATABASE_TAB_ENHANCEMENT.md