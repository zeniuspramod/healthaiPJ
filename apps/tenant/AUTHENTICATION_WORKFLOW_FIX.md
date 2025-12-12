# Authentication Workflow Fix

## Issue Identified
The subdomain authentication workflow was not following the intended design pattern.

## Original (Incorrect) Workflow
1. Extract subdomain from host
2. Call `getTenantBySubdomain(subdomain)` - gets full tenant config directly
3. Use that config to create database client
4. Authenticate user

## Corrected Workflow (Now Implemented)
1. Extract subdomain from host
2. Call `getTenantIdBySubdomain(subdomain)` - gets **only tenant ID**
3. Call `getTenantConfig(tenantId)` - gets full tenant configuration
4. Based on deployment model, determine where to authenticate
5. Authenticate user in appropriate database

## Changes Made

### 1. Fixed `tenant-portal/auth.ts`
- Renamed `getTenantBySubdomain()` to `getTenantIdBySubdomain()`
- Modified it to return only the tenant ID instead of full config
- Updated the authorize function to use the correct two-step workflow
- Now properly uses the existing `getTenantConfig()` function

### 2. Workflow Steps
```typescript
// Step 1: Get tenant ID from subdomain
const tenantId = await getTenantIdBySubdomain(subdomain)

// Step 2: Get tenant configuration using tenant ID  
const tenantConfig = await getTenantConfig(tenantId)

// Step 3: Create database client based on tenant configuration
const prisma = createDatabaseClient(tenantConfig)
```

## Current Status
✅ **Authentication workflow is now correct**
❌ **"appollo" tenant does not exist in super-admin portal**

## Solution for "appollo" Subdomain Error

The error `"Tenant not found for subdomain: appollo"` occurs because:
1. ✅ Authentication workflow is working correctly
2. ❌ No tenant with subdomain "appollo" exists in the system

### To Fix:
1. **Start super-admin portal**: `cd super-admin-portal && npm run dev`
2. **Visit**: http://localhost:3000
3. **Create tenant** with:
   - Name: Apollo Hospital (or preferred name)
   - Subdomain: `appollo`
   - Deployment Model: `shared` (recommended for testing)
4. **Create tenant administrator** for the new tenant
5. **Test login** at: http://appollo.localhost:3001

### Alternative Solutions:
1. **Use fallback auth**: Visit http://localhost:3001/login (bypasses subdomain)
2. **Use existing tenant**: Check what tenants exist and use their subdomains
3. **Create different tenant**: Create tenant with different subdomain

## Testing
Use the test script to verify the workflow:
```bash
cd tenant-portal
npx dotenv-cli -e .env -- npx tsx scripts/test-corrected-auth-workflow.ts
```

## Benefits of Corrected Workflow
1. **Proper separation of concerns**: Subdomain lookup vs tenant configuration
2. **Better caching**: Tenant configs can be cached separately
3. **Clearer debugging**: Can identify if issue is subdomain lookup or config retrieval
4. **Follows intended design**: Matches the original architecture specification
5. **More maintainable**: Easier to modify either step independently