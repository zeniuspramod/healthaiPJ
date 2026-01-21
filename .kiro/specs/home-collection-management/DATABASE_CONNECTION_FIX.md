# Database Connection Pool Exhaustion - Fix Applied

## Issue

Getting "too many database connections" error:

```
FATAL: sorry, too many clients already
```

## Root Cause

Multiple issues causing connection pool exhaustion:

1. **No Connection Limits**: Prisma clients were created without connection pool limits
2. **No Logging**: Couldn't see when connections were being created
3. **No Cleanup**: Clients weren't being disconnected on shutdown
4. **Potential Leaks**: Some code creating new clients on every request (especially in tenant app external APIs)

## Fix Applied

### 1. Added Connection Pool Configuration

**File**: `packages/database/client-factory.ts`

```typescript
// Added connection limits to all Prisma clients
const url = `postgresql://...?connection_limit=5&pool_timeout=20`;

// Added logging configuration
new DiagnosticClient({
  datasources: { db: { url } },
  log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
});
```

**Connection Limits**:

- Global clients (managementDb, sharedApplicationDb, sharedDiagnosticDb): Default Prisma limit (~10)
- Isolated tenant clients: 5 connections per tenant
- Pool timeout: 20 seconds

### 2. Added Cleanup Function

```typescript
export async function disconnectAll() {
  // Disconnect all global clients
  await managementDb.$disconnect();
  await sharedApplicationDb.$disconnect();
  await sharedDiagnosticDb.$disconnect();

  // Disconnect all tenant-specific clients
  for (const [tenantId, client] of tenantClients.entries()) {
    await client.$disconnect();
  }

  // Clear caches
  tenantClients.clear();
  diagnosticClients.clear();
}
```

### 3. Added Process Handlers

```typescript
process.on("beforeExit", async () => await disconnectAll());
process.on("SIGINT", async () => await disconnectAll());
process.on("SIGTERM", async () => await disconnectAll());
```

## Proper Patterns to Follow

### ✅ CORRECT: Use Context Factory

```typescript
import { getDiagnosticTenantContext } from '@healthai/database'

export async function GET(req: NextRequest) {
    const user = await getCurrentUser()
    const { db } = await getDiagnosticTenantContext(user.tenantId)

    // Use db for queries
    const orders = await db.labOrder.findMany({ ... })

    // NO need to disconnect - factory manages connections
    return NextResponse.json(orders)
}
```

**Why this works**:

- Factory reuses existing connections
- Connection pooling handled automatically
- Tenant isolation guaranteed

### ❌ WRONG: Create New Client on Every Request

```typescript
import { PrismaClient } from '@prisma/client'

export async function GET(req: NextRequest) {
    // WRONG: Creates new client on EVERY request
    const db = new PrismaClient()

    const orders = await db.labOrder.findMany({ ... })

    // Even with disconnect, this exhausts the pool
    await db.$disconnect()

    return NextResponse.json(orders)
}
```

**Why this fails**:

- New connection pool created on every request
- Exhausts database connections quickly
- Slow performance (connection overhead)

### ✅ CORRECT: Use Service Layer

```typescript
import { LabOrderService } from "@healthai/services";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();

  // Service handles database access properly
  const orders = await LabOrderService.findMany(user.tenantId, {
    status: "pending",
  });

  return NextResponse.json(orders);
}
```

**Why this works**:

- Service uses context factory internally
- Business logic centralized
- Easy to test (mock service)

## Known Issues to Fix

### High Priority

These files are creating new clients on every request and MUST be fixed:

1. **apps/tenant/app/api/external/patients/[id]/records/route.ts**

   ```typescript
   // WRONG
   const db = new PrismaClient();
   ```

2. **apps/tenant/app/api/external/patients/[id]/prescriptions/route.ts**

   ```typescript
   // WRONG
   const db = new PrismaClient();
   ```

3. **apps/tenant/app/api/external/patients/[id]/lab-results/route.ts**

   ```typescript
   // WRONG
   const db = new PrismaClient();
   ```

4. **apps/tenant/app/api/external/patients/[id]/appointments/route.ts**

   ```typescript
   // WRONG
   const db = new PrismaClient();
   ```

5. **packages/services/src/platform/tenant-config-service.ts**
   ```typescript
   // WRONG
   const isolatedClient = new ManagementClient({ ... })
   ```

### Fix Strategy

Replace all instances with proper context factory usage:

```typescript
// BEFORE
const db = new PrismaClient()
const patient = await db.patient.findUnique({ ... })

// AFTER
import { getTenantContext } from '@healthai/database'
const { db } = await getTenantContext(tenantId)
const patient = await db.patient.findUnique({ ... })
```

## Monitoring

### Check Connection Count

```sql
-- PostgreSQL
SELECT count(*) FROM pg_stat_activity WHERE datname = 'your_database';

-- Should be < 100 total connections
-- If > 100, you have a connection leak
```

### Check Prisma Logs

```bash
# Enable query logging in development
DATABASE_URL="postgresql://...?connection_limit=5"
NODE_ENV=development npm run dev

# Watch for:
# - "prisma:query" - Shows all queries
# - "prisma:error" - Shows connection errors
# - "prisma:warn" - Shows warnings
```

## Testing the Fix

### 1. Restart the Application

```bash
# Kill all node processes
pkill -f node

# Start fresh
npm run dev
```

### 2. Monitor Connections

```bash
# In another terminal, watch connection count
watch -n 1 'psql -U postgres -c "SELECT count(*) FROM pg_stat_activity WHERE datname = '\''diagnostic_db'\'';"'
```

### 3. Load Test

```bash
# Make multiple requests
for i in {1..50}; do
  curl http://localhost:3001/api/lab-orders &
done
wait

# Connection count should stay low (< 20)
```

## Expected Results

### Before Fix

- Connection count: 50-100+ (grows with each request)
- Error: "too many clients already"
- Performance: Slow (connection overhead)

### After Fix

- Connection count: 5-15 (stable)
- No errors
- Performance: Fast (connection reuse)

## Additional Recommendations

### 1. Add Connection Monitoring

```typescript
// lib/monitoring/connections.ts
export async function getConnectionStats() {
  const { db } = await getDiagnosticTenantContext(tenantId);

  const result = await db.$queryRaw`
        SELECT count(*) as total
        FROM pg_stat_activity 
        WHERE datname = current_database()
    `;

  return result[0].total;
}
```

### 2. Add Health Check Endpoint

```typescript
// app/api/health/route.ts
export async function GET() {
  const connections = await getConnectionStats();

  return NextResponse.json({
    status: connections < 50 ? "healthy" : "warning",
    connections,
    timestamp: new Date().toISOString(),
  });
}
```

### 3. Set Up Alerts

```typescript
// Monitor connection count
if (connections > 80) {
  console.error("WARNING: High connection count:", connections);
  // Send alert to monitoring service
}
```

## References

- ADR-001: Service Layer Pattern
- Platform Standards: Database Access Patterns
- Prisma Docs: Connection Management
- PostgreSQL Docs: Connection Pooling

## Status

✅ **Fix Applied**: Connection pool limits added
⚠️ **Pending**: Fix tenant app external API routes
⚠️ **Pending**: Fix tenant-config-service.ts
⚠️ **Monitoring**: Watch for connection leaks

## Next Steps

1. Test the fix with load testing
2. Fix remaining connection leaks in tenant app
3. Add connection monitoring dashboard
4. Set up alerts for high connection count
5. Document proper patterns in Platform Standards
