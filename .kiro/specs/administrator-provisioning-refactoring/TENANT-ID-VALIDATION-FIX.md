# Tenant ID Validation Fix

## Date

2026-02-02

## Problem

User activation was failing for dental clinic administrators with error:

```
{"success":false,"error":"Invalid tenant ID format"}
```

Request data:

```json
{
  "token": "f87c6fe1d5da7d1d03d19ffa586579bb2288a77616c8d527f866df8bcc44966d",
  "email": "itzenius@gmail.com",
  "password": "Admin@123",
  "tenantId": "cml5ghpwj000o3qe740nckske"
}
```

## Root Cause

The validation schemas in the healthai app were expecting **UUID format** for tenant IDs, but the database uses **CUID format**.

### Format Comparison

**UUID Format** (what the validator expected):

```
550e8400-e29b-41d4-a716-446655440000
- 36 characters
- Contains dashes
- Hexadecimal characters
```

**CUID Format** (what the database uses):

```
cml5ghpwj000o3qe740nckske
- 25 characters
- Starts with 'c'
- Lowercase alphanumeric
```

### Affected Files

1. **apps/healthai/lib/validation/activation-schemas.ts** (line 52-53)

   ```typescript
   export const TenantIdSchema = z
     .string()
     .uuid("Invalid tenant ID format") // ❌ Only accepts UUID
     .optional();
   ```

2. **apps/healthai/lib/validation/auth-schemas.ts** (line 44)
   ```typescript
   export const TenantIdSchema = z.string().uuid("Invalid tenant ID format"); // ❌ Only accepts UUID
   ```

## Solution

Changed the validation regex to accept CUID format instead of UUID format.

### After Fix

**activation-schemas.ts:**

```typescript
/**
 * Tenant ID field validator
 * Used for multi-tenant account activation
 * Optional as super admin accounts don't have tenantId
 * Accepts CUID format (e.g., cml5ghpwj000o3qe740nckske)
 */
export const TenantIdSchema = z
  .string()
  .regex(/^c[a-z0-9]{24}$/, "Invalid tenant ID format") // ✅ Accepts CUID
  .optional();
```

**auth-schemas.ts:**

```typescript
/**
 * Tenant ID field validator
 * Used for multi-tenant operations
 * Accepts CUID format (e.g., cml5ghpwj000o3qe740nckske)
 */
export const TenantIdSchema = z
  .string()
  .regex(/^c[a-z0-9]{24}$/, "Invalid tenant ID format"); // ✅ Accepts CUID
```

### CUID Regex Explanation

```regex
/^c[a-z0-9]{24}$/
```

- `^` - Start of string
- `c` - Must start with lowercase 'c'
- `[a-z0-9]{24}` - Exactly 24 lowercase alphanumeric characters
- `$` - End of string

Total: 25 characters (1 + 24)

## Files Changed

1. **apps/healthai/lib/validation/activation-schemas.ts**
   - Updated `TenantIdSchema` to accept CUID format
   - Added comment explaining CUID format

2. **apps/healthai/lib/validation/auth-schemas.ts**
   - Updated `TenantIdSchema` to accept CUID format
   - Added comment explaining CUID format

## Impact

This fix affects:

- ✅ User activation flow (activation link from email)
- ✅ Any authentication operations that validate tenant ID
- ✅ Dental clinic administrator activation
- ✅ Diagnostic center administrator activation
- ✅ Hospital/clinic administrator activation

## Testing

To verify the fix:

1. Create a new dental clinic tenant with initial administrator
2. Check email for activation link
3. Click activation link and set password
4. Verify activation succeeds without "Invalid tenant ID format" error
5. Verify user can log in successfully

## Why This Wasn't Caught Earlier

The validation schemas were likely created before the database schema was finalized, or were copied from another project that used UUIDs. The issue only surfaced when testing the complete activation flow after the administrator provisioning refactoring.

## Related Issues

This is part of the initial administrator creation fix chain:

1. ✅ Parameter mismatch - Fixed
2. ✅ Non-existent method - Fixed
3. ✅ Return type handling - Fixed
4. ✅ Schema mismatch (patientId) - Fixed
5. ✅ **Tenant ID validation** - Fixed (this document)

## Status

🟢 **READY TO TEST**

User activation should now work correctly for all tenant types (dental, diagnostic, hospital, clinic).
