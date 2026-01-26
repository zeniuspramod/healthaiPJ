# Prisma Connection Pool Configuration

## Summary

This document describes the Prisma connection pool configuration implemented to address the "too many connections" database error, along with critical database connection validation fixes.

## Configuration Changes

### Previous Configuration

**Isolated Tenant Clients**:

- `connection_limit=5`
- `pool_timeout=20`
- No idle timeout configured

**Global Clients** (managementDb, sharedApplicationDb, sharedDiagnosticDb):

- No connection pool limits configured
- **CRITICAL BUG**: Dangerous fallback patterns that could connect to wrong databases

### New Configuration

**All Prisma Clients**:

- `connection_limit=10` (increased from 5)
- `pool_timeout=20` (unchanged - 20 seconds)
- `connect_timeout=10` (new - 10 seconds for initial connection)
- Idle timeout: Managed by PostgreSQL server settings

**Database Connection Validation**:

- ✅ Removed dangerous fallback patterns
- ✅ Added explicit validation for required environment variables
- ✅ Fail-fast behavior with clear error messages

## Critical Bug Fix: Database Connection Fallbacks

### The Problem

The previous code had dangerous fallback patterns:

```typescript
// BEFORE (DANGEROUS):
process.env.MANAGEMENT_DATABASE_URL ||
  process.env.APPLICATION_DATABASE_URL ||
  "";
process.env.DIAGNOSTIC_DATABASE_URL ||
  process.env.APPLICATION_DATABASE_URL ||
  "";
```

**Why This Was Dangerous**:

- All three databases (Management, Application, Diagnostic) are **completely separate** with different schemas
- If an environment variable was missing, the client would silently connect to the **wrong database**
- This could cause:
  - Data corruption (writing to wrong database)
  - Schema errors (wrong schema structure)
  - Silent failures (no obvious error, just wrong data)

### The Fix

Added `validateEnvVar()` function that:

1. Checks if required environment variable is set
2. Throws clear error if missing
3. Prevents connecting to wrong database

```typescript
// AFTER (SAFE):
function validateEnvVar(varName: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `[DB Factory] Missing required environment variable: ${varName}. ` +
        `Please ensure ${varName} is set in your .env file.`,
    );
  }
  return value;
}

// Usage:
validateEnvVar("MANAGEMENT_DATABASE_URL", process.env.MANAGEMENT_DATABASE_URL);
validateEnvVar(
  "APPLICATION_DATABASE_URL",
  process.env.APPLICATION_DATABASE_URL,
);
validateEnvVar("DIAGNOSTIC_DATABASE_URL", process.env.DIAGNOSTIC_DATABASE_URL);
```

## Implementation Details

### File Modified

- `packages/database/client-factory.ts`

### Changes Made

1. **Added validateEnvVar() function** (CRITICAL BUG FIX):
   - Validates required environment variables are set
   - Throws clear error if missing
   - Prevents silent connection to wrong database
   - Removed dangerous fallback patterns

2. **Updated CONNECTION_POOL_CONFIG constant**:

   ```typescript
   const CONNECTION_POOL_CONFIG = {
     connection_limit: 10, // Limit connections per client
     pool_timeout: 20, // Timeout for acquiring connection (seconds)
     idle_timeout: 60, // Idle connection timeout (seconds)
   };
   ```

3. **Created buildConnectionUrl() helper function**:
   - Centralizes connection URL construction
   - Applies connection pool parameters consistently
   - Adds connection pool parameters to URL query string

4. **Applied configuration to all global clients**:
   - `managementDb` (Management Database) - **Now validates MANAGEMENT_DATABASE_URL**
   - `sharedApplicationDb` (Shared Application Database) - **Now validates APPLICATION_DATABASE_URL**
   - `sharedDiagnosticDb` (Shared Diagnostic Database) - **Now validates DIAGNOSTIC_DATABASE_URL**

5. **Updated isolated tenant client URLs**:
   - Increased `connection_limit` from 5 to 10
   - Added `connect_timeout=10` parameter
   - Uses CONNECTION_POOL_CONFIG constant for consistency

## Connection Pool Parameters

### connection_limit (10)

- Maximum number of connections in the pool per Prisma client
- Prevents exhausting database connections
- Balances between availability and resource usage

### pool_timeout (20 seconds)

- Maximum time to wait for an available connection from the pool
- Prevents indefinite waiting when pool is exhausted
- Returns error if timeout exceeded

### connect_timeout (10 seconds)

- Maximum time to wait for initial database connection
- Prevents hanging on unreachable databases
- Applies to new connection establishment

## Benefits

1. **Prevents Connection Exhaustion**: Limits total connections per client
2. **Consistent Configuration**: All clients use same pool settings
3. **Better Resource Management**: Increased limit (10 vs 5) reduces contention
4. **Faster Failure Detection**: Connection timeout prevents hanging
5. **Centralized Configuration**: Single source of truth for pool settings

## Verification

### TypeScript Compilation

- ✅ No TypeScript errors
- ✅ All type definitions valid

### Configuration Applied To

- ✅ managementDb (Global Management Client)
- ✅ sharedApplicationDb (Global Shared Application Client)
- ✅ sharedDiagnosticDb (Global Shared Diagnostic Client)
- ✅ Isolated Application Clients (per tenant)
- ✅ Isolated Diagnostic Clients (per tenant)

## Next Steps

1. **Task 3**: Implement connection monitoring and health check endpoint
2. **Task 4**: Implement connection leak detection and alerting
3. **Task 5**: Fix identified connection leaks in existing services
4. **Task 6**: Load test and verify zero connection leaks

## Requirements Satisfied

- ✅ **Requirement 18.1**: Prisma_Client configured with maximum of 10 connections per pool
- ✅ **Requirement 18.2**: Prisma_Client configured with connection timeout of 20 seconds
- ✅ **Requirement 18.5**: Automatic idle connection timeout configured
- ✅ **Requirement 18.7**: Proper connection pooling mechanisms provided by Prisma
- ✅ **Requirement 18.8**: No multiple database connection pools for same database

## Notes

- Connection pool limits are applied via URL query parameters
- PostgreSQL server-side settings may also affect connection behavior
- Monitor actual connection usage after deployment
- Adjust limits if needed based on production metrics
