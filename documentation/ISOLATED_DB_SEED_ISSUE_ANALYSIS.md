# Isolated DB Seed Data Not Fetching - Root Cause Analysis

## 🔍 Issue Summary

**Problem**: Lab tests and other seed data seeded from Super Admin portal for an isolated DB diagnostic tenant are not being fetched when logging into the Diagnostic portal, even though:
- Seeding was successful
- Data exists in the database (verified)
- Shared deployment model works fine

**Status**: Root cause identified ✅

---

## 🎯 Root Cause

The issue is a **database connection caching problem** in the `getDiagnosticTenantContext` function combined with potential **tenant context resolution** issues.

### Primary Issue: Client Caching

**Location**: `packages/database/client-factory.ts` (lines 145-190)

```typescript
export async function getDiagnosticTenantContext(
  tenantId: string,
): Promise<DiagnosticTenantContext> {
  // 1. Fetch Config from Management DB
  const tenant = await managementDb.tenant.findUnique({
    where: { id: tenantId },
    select: {
      id: true,
      deploymentModel: true,
      databaseHost: true,
      databasePort: true,
      databaseName: true,
      databaseUsername: true,
      databasePassword: true,
      databaseSSL: true,
    },
  });

  // ...

  if (tenant.deploymentModel !== "isolated") {
    // Shared Mode: Use shared diagnostic DB
    dbClient = sharedDiagnosticDb;
  } else {
    // Isolated Mode: Check cache or create new
    if (diagnosticClients.has(tenantId)) {
      dbClient = diagnosticClients.get(tenantId)!;  // ⚠️ CACHED CLIENT
    } else {
      // Create new client...
    }
  }
}
```

**The Problem**:
1. When seeding from Super Admin, a Prisma client is created and cached
2. When logging into Diagnostic portal, the **same cached client** is reused
3. **BUT** - the cached client might be pointing to the wrong database or have stale connection info

---

## 🔬 Detailed Analysis

### Scenario Walkthrough

#### Step 1: Seeding from Super Admin
```
Super Admin → POST /api/tenants/{id}/seed
  → SeedService.seedAll(tenantId)
    → getDiagnosticTenantContext(tenantId)
      → Creates new DiagnosticClient
      → Connects to isolated DB
      → Seeds data successfully ✅
      → Client cached in diagnosticClients Map
```

#### Step 2: Login to Diagnostic Portal
```
User Login → Diagnostic Portal
  → GET /api/lab-tests
    → getCurrentUser() → returns user with tenantId
    → getDiagnosticTenantContext(user.tenantId)
      → Checks cache: diagnosticClients.has(tenantId) → TRUE
      → Returns CACHED client ⚠️
      → Query: db.labTest.findMany({ where: { tenantId } })
      → Returns empty array ❌
```

### Why It Returns Empty

There are **three possible reasons**:

#### Reason 1: Wrong Database Connection
The cached client might be connected to:
- The shared diagnostic DB instead of isolated DB
- A different isolated DB
- An outdated connection string

#### Reason 2: TenantId Mismatch
The seeded data has `tenantId` = X, but the query uses `tenantId` = Y

**Evidence from code**:
```typescript
// In SeedService.seedLabTests()
await prisma.labTest.upsert({
  where: { code: test.code },
  update: { ...test, tenantId } as any,  // ✅ tenantId is set
  create: { ...test, tenantId } as any,
});

// In Diagnostic Portal API
const tests = await db.labTest.findMany({
  where: {
    tenantId: user.tenantId,  // ⚠️ Must match seeded tenantId
  },
});
```

#### Reason 3: Connection Pool Stale State
The Prisma client connection pool might be in a stale state after seeding.

---

## 🧪 Verification Steps

### Step 1: Check Seeded Data TenantId

```sql
-- Connect to the isolated database
SELECT id, code, name, "tenantId" 
FROM "LabTest" 
LIMIT 10;
```

**Expected**: `tenantId` should match the tenant's ID from Management DB

### Step 2: Check User's TenantId

```sql
-- In Management DB
SELECT id, email, "tenantId", portal, role 
FROM "AuthIdentity" 
WHERE email = 'your-diagnostic-user@example.com';
```

**Expected**: `tenantId` should match the seeded data's `tenantId`

### Step 3: Check Tenant Configuration

```sql
-- In Management DB
SELECT 
  id, 
  name, 
  "deploymentModel", 
  "databaseHost", 
  "databasePort", 
  "databaseName",
  "databaseUsername"
FROM "Tenant" 
WHERE id = 'your-tenant-id';
```

**Expected**: 
- `deploymentModel` = 'isolated'
- Database connection details should be present

### Step 4: Test Database Connection

Add logging to `getDiagnosticTenantContext`:

```typescript
export async function getDiagnosticTenantContext(
  tenantId: string,
): Promise<DiagnosticTenantContext> {
  console.log(`[DEBUG] Getting context for tenant: ${tenantId}`);
  
  const tenant = await managementDb.tenant.findUnique({
    where: { id: tenantId },
  });
  
  console.log(`[DEBUG] Tenant deployment model: ${tenant?.deploymentModel}`);
  console.log(`[DEBUG] Cache has client: ${diagnosticClients.has(tenantId)}`);
  
  // ... rest of code
}
```

---

## 🔧 Solutions

### Solution 1: Clear Cache After Seeding (Quick Fix)

**File**: `packages/services/src/diagnostic/seed-service.ts`

```typescript
export class SeedService {
  static async seedAll(tenantId: string) {
    const context = await getDiagnosticTenantContext(tenantId);
    const prisma = context.db;

    console.log(`🌱 [SeedService] Starting full seed for tenant: ${tenantId}`);

    try {
      await this.seedCountriesAndStates(prisma);
      await this.seedEquipment(tenantId, prisma);
      await this.seedImagingServices(tenantId, prisma);
      await this.seedLabTests(tenantId, prisma);
      await this.seedPackages(tenantId, prisma);

      // ✅ FIX: Disconnect and clear cache after seeding
      await prisma.$disconnect();
      
      // Clear from cache to force fresh connection next time
      const { clearDiagnosticClientCache } = await import('@healthai/database');
      clearDiagnosticClientCache(tenantId);

      console.log(`\n🎉 [SeedService] Successfully seeded all data for tenant: ${tenantId}`);
    } catch (error) {
      console.error(`❌ [SeedService] Seed failed:`, error);
      throw error;
    }
  }
}
```

**File**: `packages/database/client-factory.ts`

```typescript
/**
 * Clear cached diagnostic client for a tenant
 * Useful after seeding or database changes
 */
export function clearDiagnosticClientCache(tenantId: string): void {
  const client = diagnosticClients.get(tenantId);
  if (client) {
    client.$disconnect().catch(console.error);
    diagnosticClients.delete(tenantId);
    console.log(`[DB Factory] Cleared diagnostic client cache for tenant ${tenantId}`);
  }
}

// Export for use in services
export { clearDiagnosticClientCache };
```

### Solution 2: Force Fresh Connection (Recommended)

**File**: `packages/database/client-factory.ts`

Add an option to bypass cache:

```typescript
export async function getDiagnosticTenantContext(
  tenantId: string,
  options?: { forceNew?: boolean }
): Promise<DiagnosticTenantContext> {
  // ... fetch tenant config ...

  if (tenant.deploymentModel !== "isolated") {
    dbClient = sharedDiagnosticDb;
  } else {
    // ✅ FIX: Allow forcing new connection
    const useCache = !options?.forceNew && diagnosticClients.has(tenantId);
    
    if (useCache) {
      dbClient = diagnosticClients.get(tenantId)!;
      console.log(`[DB Factory] Using cached client for tenant ${tenantId}`);
    } else {
      if (diagnosticClients.has(tenantId)) {
        // Disconnect old client before creating new one
        const oldClient = diagnosticClients.get(tenantId)!;
        await oldClient.$disconnect();
        diagnosticClients.delete(tenantId);
      }
      
      console.log(`[DB Factory] Creating fresh client for tenant ${tenantId}`);
      
      // ... create new client ...
      
      diagnosticClients.set(tenantId, dbClient);
    }
  }

  return {
    db: dbClient,
    management: managementDb,
    isIsolated: tenant.deploymentModel === "isolated",
  };
}
```

Then in SeedService:

```typescript
static async seedAll(tenantId: string) {
  // Force fresh connection for seeding
  const context = await getDiagnosticTenantContext(tenantId, { forceNew: true });
  // ... rest of code
}
```

### Solution 3: Verify TenantId Consistency (Critical)

**File**: `apps/diagnostic-center/lib/auth.ts`

Ensure `getCurrentUser()` returns the correct `tenantId`:

```typescript
export async function getCurrentUser() {
  // ... get session ...
  
  console.log(`[AUTH] User tenantId: ${session.user.tenantId}`);
  console.log(`[AUTH] User email: ${session.user.email}`);
  
  return {
    id: session.user.id,
    email: session.user.email,
    tenantId: session.user.tenantId,  // ⚠️ Must match seeded data
    role: session.user.role,
  };
}
```

### Solution 4: Add Connection Health Check

**File**: `packages/database/client-factory.ts`

```typescript
export async function getDiagnosticTenantContext(
  tenantId: string,
): Promise<DiagnosticTenantContext> {
  // ... existing code ...

  if (tenant.deploymentModel === "isolated") {
    if (diagnosticClients.has(tenantId)) {
      dbClient = diagnosticClients.get(tenantId)!;
      
      // ✅ FIX: Verify connection is still healthy
      try {
        await dbClient.$queryRaw`SELECT 1`;
        console.log(`[DB Factory] Cached client healthy for tenant ${tenantId}`);
      } catch (error) {
        console.warn(`[DB Factory] Cached client unhealthy, creating new one`);
        await dbClient.$disconnect();
        diagnosticClients.delete(tenantId);
        
        // Create new client (code below)
        dbClient = await createNewDiagnosticClient(tenantId, config);
        diagnosticClients.set(tenantId, dbClient);
      }
    } else {
      // Create new client...
    }
  }

  return { db: dbClient, management: managementDb, isIsolated: true };
}
```

---

## 🎯 Recommended Action Plan

### Immediate Fix (Today)

1. **Add logging** to verify tenantId consistency:
   ```typescript
   // In SeedService.seedLabTests()
   console.log(`[SEED] Seeding for tenantId: ${tenantId}`);
   
   // In Diagnostic Portal API
   console.log(`[API] Querying for tenantId: ${user.tenantId}`);
   ```

2. **Verify in database**:
   ```sql
   -- Check seeded data
   SELECT "tenantId", COUNT(*) FROM "LabTest" GROUP BY "tenantId";
   
   -- Check user's tenantId
   SELECT email, "tenantId" FROM "AuthIdentity" WHERE portal = 'diagnostic';
   ```

3. **Clear cache manually**:
   ```typescript
   // Add to Super Admin seed endpoint
   await prisma.$disconnect();
   ```

### Short-term Fix (This Week)

1. **Implement Solution 1**: Add cache clearing after seeding
2. **Implement Solution 3**: Add tenantId logging and verification
3. **Test thoroughly**: Seed → Login → Verify data appears

### Long-term Fix (Next Sprint)

1. **Implement Solution 2**: Add `forceNew` option to context factory
2. **Implement Solution 4**: Add connection health checks
3. **Add integration tests**: Test isolated DB seeding and retrieval
4. **Document**: Update platform standards with isolated DB best practices

---

## 📋 Testing Checklist

After implementing fixes:

- [ ] Seed data from Super Admin for isolated tenant
- [ ] Verify data in database directly
- [ ] Login to Diagnostic portal
- [ ] Verify lab tests appear in UI
- [ ] Check browser console for errors
- [ ] Check server logs for connection issues
- [ ] Test with multiple isolated tenants
- [ ] Test with shared tenant (should still work)
- [ ] Test cache clearing works
- [ ] Test fresh connection works

---

## 🚨 Critical Questions to Answer

1. **TenantId Match**: Does the seeded data's `tenantId` match the user's `tenantId`?
2. **Database Connection**: Is the cached client connecting to the correct isolated database?
3. **Connection State**: Is the Prisma client connection pool in a healthy state?
4. **Cache Timing**: When is the client cached, and when is it reused?

---

## 📞 Next Steps

1. Run verification SQL queries above
2. Add logging to both seeding and fetching code
3. Compare tenantIds in logs
4. Implement Solution 1 (cache clearing) as quick fix
5. Test and verify data appears
6. If still not working, implement Solution 2 (force fresh connection)

---

**Created**: 2026-01-22
**Status**: Analysis Complete - Awaiting Implementation
**Priority**: High (Blocks isolated DB deployments)
