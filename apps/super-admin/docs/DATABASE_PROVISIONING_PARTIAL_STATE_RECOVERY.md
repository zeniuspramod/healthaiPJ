# Database Provisioning Partial State Recovery

## Issue Description

When attempting to provision a database for tenant `cmizorgwe000hh557a42ni064`, the PostgreSQL database and user were successfully created, but the frontend showed an error and the configuration was not saved to the super-admin database. This results in a "partial provisioning" state where:

- ✅ PostgreSQL database exists with tables
- ✅ PostgreSQL user exists with proper permissions
- ❌ Database configuration not saved to super-admin database
- ❌ Frontend shows provisioning as failed

## Root Cause Analysis

### The Problem
This partial provisioning state can occur when:

1. **PostgreSQL Operations Succeed:** Database and user creation completes successfully
2. **Migration Succeeds:** Schema is applied and tables are created
3. **Configuration Save Fails:** The `DatabaseConfigurationService.saveConfiguration()` call fails
4. **Frontend Error Handling:** The error is caught and displayed to the user

### Common Causes
- **Foreign Key Constraint Errors:** Issues with `changedBy` field in audit log
- **Database Connection Issues:** Temporary connection problems during save
- **Encryption Errors:** Issues with encrypting the configuration
- **Transaction Failures:** Database transaction rollback during save

### Error Location
The issue occurs after successful PostgreSQL provisioning but during the configuration save step:

```typescript
// This succeeds
await createTenantDatabaseInExistingInstance({...})

// This fails
await DatabaseConfigurationService.saveConfiguration(
  tenantId,
  tenantConfig,
  context.session.user.id
)
```

## Diagnostic Tools

### 1. Check Tenant State
```bash
node scripts/check-tenant-database-state.js cmizorgwe000hh557a42ni064
```

**Expected Output for Partial State:**
```
🗄️ Database Configuration:
   Host: Not set
   Port: Not set
   Database: Not set
   Username: Not set
   Password: Not set
   SSL: true
   Dedicated URL: Not set

🔍 Analysis:
   ✅ Clean state - ready for database provisioning
```

### 2. Diagnose Partial Provisioning
```bash
node scripts/diagnose-partial-provisioning.js cmizorgwe000hh557a42ni064 localhost 5432 postgres [password] false
```

**Expected Output for Partial State:**
```
📋 Checking tenant state in super-admin database...
   Name: HealthAI Clinic
   Deployment Model: isolated
   Database Config Saved: No
   Dedicated URL Saved: No

🗄️ Checking PostgreSQL for tenant resources...
   Expected database name: tenant_cmizorgwe000hh557a42ni064
   Expected username: user_cmizorgw
   Database exists: Yes
   User exists: Yes

🔍 Analysis:
   ✅ PARTIAL PROVISIONING DETECTED
   📝 PostgreSQL resources exist but configuration not saved to super-admin DB
   🔧 This suggests the provisioning process failed after creating PostgreSQL resources
```

## Recovery Options

### Option 1: Clean Up and Retry (Recommended)
This is the safest approach for production systems:

1. **Clean up PostgreSQL resources:**
   ```bash
   node scripts/force-cleanup-tenant-postgresql.js
   ```

2. **Verify clean state:**
   ```bash
   node scripts/check-tenant-database-state.js cmizorgwe000hh557a42ni064
   ```

3. **Retry provisioning from UI:**
   - Go to Super Admin Portal
   - Navigate to tenant "HealthAI Clinic"
   - Click Database tab
   - Use the provisioning wizard

### Option 2: Recover Existing Resources (Advanced)
This approach attempts to save the existing PostgreSQL resources:

⚠️ **Warning:** This approach generates a new password for the tenant database user.

```bash
node scripts/recover-partial-provisioning.js cmizorgwe000hh557a42ni064 localhost 5432 postgres [password] [super-admin-user-id] false
```

**What this does:**
1. Verifies partial provisioning state
2. Generates new password for tenant database user
3. Updates PostgreSQL user with new password
4. Saves configuration to super-admin database
5. Creates audit log entry
6. Tests the recovered connection

## Prevention Measures

### 1. Enhanced Error Handling
The provisioning process should be wrapped in a transaction to ensure atomicity:

```typescript
// Pseudo-code for improved provisioning
try {
  await prisma.$transaction(async (tx) => {
    // Create PostgreSQL resources
    await createTenantDatabaseInExistingInstance({...})
    
    // Save configuration (within transaction)
    await saveConfigurationWithTransaction(tx, tenantId, config, userId)
  })
} catch (error) {
  // Clean up PostgreSQL resources if transaction fails
  await cleanupPostgreSQLResources(tenantId)
  throw error
}
```

### 2. Improved Frontend Error Handling
The frontend should distinguish between different types of errors:

```typescript
// Enhanced error handling in provisioning wizard
try {
  const response = await fetch('/api/tenants/[id]/database/provision', {...})
  
  if (!response.ok) {
    const errorData = await response.json()
    
    // Check if this might be a partial provisioning state
    if (errorData.error?.code === 'PROVISIONING_ERROR') {
      // Suggest checking for partial state
      setError({
        message: errorData.error.message,
        suggestion: 'The database may have been partially created. Please check the Database tab or contact support.'
      })
    }
  }
} catch (error) {
  // Handle network errors, etc.
}
```

### 3. Monitoring and Alerting
- **Audit Log Monitoring:** Track failed provisioning attempts
- **Resource Monitoring:** Monitor for orphaned PostgreSQL resources
- **Health Checks:** Regular validation of tenant database states

## Files Created

### Diagnostic Tools
1. **`scripts/diagnose-partial-provisioning.js`**
   - Diagnoses partial provisioning states
   - Compares super-admin DB state with PostgreSQL resources
   - Provides recovery recommendations

2. **`scripts/recover-partial-provisioning.js`**
   - Attempts to recover from partial provisioning
   - Generates new passwords and saves configuration
   - Creates audit trail for recovery actions

### Documentation
3. **`docs/DATABASE_PROVISIONING_PARTIAL_STATE_RECOVERY.md`** - This document

## Usage Instructions

### For the Current Situation (cmizorgwe000hh557a42ni064)

Since you mentioned the database was created, let's first diagnose the exact state:

1. **Diagnose the current state:**
   ```bash
   node scripts/diagnose-partial-provisioning.js cmizorgwe000hh557a42ni064 localhost 5432 postgres [your-postgres-password] false
   ```

2. **Choose recovery approach based on diagnosis:**

   **If partial provisioning is confirmed:**
   - **Option A (Recommended):** Clean up and retry
     ```bash
     node scripts/force-cleanup-tenant-postgresql.js
     # Then retry from UI
     ```
   
   - **Option B (Advanced):** Recover existing resources
     ```bash
     node scripts/recover-partial-provisioning.js cmizorgwe000hh557a42ni064 localhost 5432 postgres [password] [super-admin-user-id] false
     ```

3. **Verify recovery:**
   ```bash
   node scripts/check-tenant-database-state.js cmizorgwe000hh557a42ni064
   ```

4. **Test in UI:**
   - Refresh the Database tab in Super Admin Portal
   - Configuration should now be visible
   - Database health metrics should be accessible

### For Future Prevention

1. **Monitor Audit Logs:**
   - Check for failed provisioning attempts
   - Look for partial state indicators

2. **Regular Health Checks:**
   - Run diagnostic scripts periodically
   - Identify and resolve partial states quickly

3. **Improved Error Messages:**
   - Frontend should provide clearer guidance
   - Include links to diagnostic tools

## Expected Outcomes

### After Successful Recovery
- ✅ Database configuration visible in Super Admin Portal
- ✅ Database health metrics accessible
- ✅ Tenant can connect to dedicated database
- ✅ Audit trail shows recovery action
- ✅ No orphaned PostgreSQL resources

### After Clean Up and Retry
- ✅ Clean tenant state ready for provisioning
- ✅ No conflicting PostgreSQL resources
- ✅ Fresh provisioning attempt should succeed
- ✅ Complete configuration saved properly

## Conclusion

Partial provisioning states are recoverable through proper diagnostic and recovery tools. The key is to:

1. **Diagnose accurately** using the provided scripts
2. **Choose appropriate recovery method** based on risk tolerance
3. **Verify successful recovery** through testing
4. **Implement prevention measures** to avoid future occurrences

The tenant `cmizorgwe000hh557a42ni064` can be successfully recovered using either approach, with the clean-up-and-retry method being recommended for production environments.

---

**Last Updated:** December 10, 2025  
**Related Documents:**
- DATABASE_PROVISIONING_ROLE_EXISTS_FIX.md
- DATABASE_PROVISIONING_PRISMA_MIGRATION_FIX.md
- DATABASE_PROVISIONING_RECOVERY_GUIDE.md
- DATABASE_PROVISIONING_COMPLETE_FIX_SUMMARY.md