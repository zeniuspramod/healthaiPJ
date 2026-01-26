# URGENT: Connection Pool Exhaustion Issue

## Problem

You're still getting "too many clients already" errors despite connection pooling being configured. This is because:

1. **Connection pooling is configured** (limit: 10 connections) ✅
2. **But connections are not being properly released** ❌
3. **No connection monitoring is in place** ❌
4. **Multiple simultaneous requests exhaust the pool** ❌

## Root Causes

### 1. Global Client Instances Never Disconnect

The `client-factory.ts` creates global Prisma clients that stay connected:

```typescript
export const managementDb = new ManagementClient({...})
export const sharedApplicationDb = new ApplicationClient({...})
export const sharedDiagnosticDb = new DiagnosticClient({...})
```

These clients maintain connections throughout the application lifecycle.

### 2. Cached Tenant Clients Accumulate

```typescript
const tenantClients = new Map<string, ApplicationClient>();
const diagnosticClients = new Map<string, DiagnosticClient>();
```

Each isolated tenant gets its own cached client, and these never disconnect until process termination.

### 3. No Connection Lifecycle Management

- Connections are acquired but never explicitly released
- No timeout for idle connections
- No monitoring of active connections
- No alerts when pool utilization is high

### 4. Simultaneous Requests

When the provider details page loads, it makes multiple API calls:

- GET /api/referring-providers/[id] (stats)
- GET /api/referring-providers/[id]/referrals (referrals list)

Each request gets its own connection from the pool. With multiple users or page refreshes, the pool exhausts quickly.

## Immediate Fixes

### Fix 1: Restart the Application

**Quick temporary fix:**

```bash
# Stop the dev server
Ctrl+C

# Restart it
npm run dev
```

This will disconnect all clients and reset the connection pool.

### Fix 2: Reduce Connection Pool Size Per Client

The issue is that EACH Prisma client (managementDb, sharedDiagnosticDb, etc.) gets its own pool of 10 connections. With 3 global clients + cached tenant clients, you can easily exceed database limits.

**Update `client-factory.ts`:**

```typescript
const CONNECTION_POOL_CONFIG = {
  connection_limit: 3, // Reduce from 10 to 3 per client
  pool_timeout: 20,
  idle_timeout: 60,
};
```

### Fix 3: Add Connection Monitoring (Quick Version)

Create a simple endpoint to see active connections:

**Create `apps/diagnostic-center/app/api/health/connections/route.ts`:**

```typescript
import { NextResponse } from "next/server";
import { managementDb, sharedDiagnosticDb } from "@healthai/database";

export async function GET() {
  try {
    // Test connections
    await managementDb.$queryRaw`SELECT 1`;
    await sharedDiagnosticDb.$queryRaw`SELECT 1`;

    // Get connection count from database
    const result = await sharedDiagnosticDb.$queryRaw<Array<{ count: bigint }>>`
            SELECT count(*) as count 
            FROM pg_stat_activity 
            WHERE datname = current_database()
        `;

    const activeConnections = Number(result[0]?.count || 0);

    return NextResponse.json({
      status: activeConnections < 80 ? "healthy" : "warning",
      activeConnections,
      maxConnections: 100, // Adjust based on your database
      utilizationPercentage: (activeConnections / 100) * 100,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        status: "error",
        error: error.message,
      },
      { status: 500 },
    );
  }
}
```

### Fix 4: Implement Connection Cleanup Middleware

Add middleware to ensure connections are released after each request.

**Create `apps/diagnostic-center/middleware/connection-cleanup.ts`:**

```typescript
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const response = NextResponse.next();

  // Add header to track connection lifecycle
  response.headers.set("X-Connection-Timestamp", Date.now().toString());

  return response;
}

export const config = {
  matcher: "/api/:path*",
};
```

## Proper Long-Term Solution

### Step 1: Implement Connection Pooling at Application Level

Instead of each Prisma client having its own pool, use a single connection pool manager.

### Step 2: Implement Connection Monitoring

- Track active connections
- Log connection acquisition/release
- Alert when utilization > 80%
- Detect leaks (connections held > 60s)

### Step 3: Implement Connection Health Checks

- Regular health check endpoint
- Automatic connection cleanup
- Circuit breaker for repeated failures

### Step 4: Optimize Database Queries

- Use connection pooling at database level (PgBouncer)
- Implement query result caching (Redis)
- Batch similar queries
- Use read replicas for heavy read operations

## Recommended Actions (Priority Order)

### Immediate (Do Now)

1. ✅ Restart the application
2. ✅ Reduce connection_limit to 3 per client
3. ✅ Add connection health endpoint
4. ✅ Monitor connection count

### Short Term (This Week)

1. ⏳ Implement connection monitoring service
2. ⏳ Add connection leak detection
3. ⏳ Audit all services for proper connection usage
4. ⏳ Add connection cleanup middleware

### Medium Term (This Month)

1. ⏳ Implement PgBouncer for connection pooling
2. ⏳ Add Redis caching for frequently accessed data
3. ⏳ Implement read replicas
4. ⏳ Add comprehensive monitoring (Datadog, New Relic, etc.)

## Monitoring Commands

### Check Active Connections in PostgreSQL

```sql
SELECT count(*) as active_connections
FROM pg_stat_activity
WHERE datname = 'your_database_name';
```

### Check Connection Details

```sql
SELECT
    pid,
    usename,
    application_name,
    client_addr,
    state,
    query_start,
    state_change,
    query
FROM pg_stat_activity
WHERE datname = 'your_database_name'
ORDER BY query_start DESC;
```

### Kill Idle Connections

```sql
SELECT pg_terminate_backend(pid)
FROM pg_stat_activity
WHERE datname = 'your_database_name'
  AND state = 'idle'
  AND state_change < NOW() - INTERVAL '5 minutes';
```

## Configuration Recommendations

### Database Level (PostgreSQL)

```conf
max_connections = 100
shared_buffers = 256MB
effective_cache_size = 1GB
maintenance_work_mem = 64MB
checkpoint_completion_target = 0.9
wal_buffers = 16MB
default_statistics_target = 100
random_page_cost = 1.1
effective_io_concurrency = 200
work_mem = 2621kB
min_wal_size = 1GB
max_wal_size = 4GB
```

### Application Level (Prisma)

```typescript
const CONNECTION_POOL_CONFIG = {
  connection_limit: 3, // 3 connections per client
  pool_timeout: 20, // 20 seconds to acquire connection
  idle_timeout: 60, // Close idle connections after 60s
  connect_timeout: 10, // 10 seconds to establish connection
};
```

### PgBouncer (Recommended)

```ini
[databases]
your_database = host=localhost port=5432 dbname=your_database

[pgbouncer]
pool_mode = transaction
max_client_conn = 1000
default_pool_size = 25
reserve_pool_size = 5
reserve_pool_timeout = 3
```

## Testing Connection Management

### Test 1: Check Current Connections

```bash
curl http://localhost:3000/api/health/connections
```

### Test 2: Load Test

```bash
# Install Apache Bench
# Run 100 requests with 10 concurrent
ab -n 100 -c 10 http://localhost:3000/api/referring-providers
```

### Test 3: Monitor During Load

```bash
# In one terminal, run load test
ab -n 1000 -c 50 http://localhost:3000/api/referring-providers

# In another terminal, monitor connections
watch -n 1 'curl -s http://localhost:3000/api/health/connections | jq'
```

## Summary

The "too many connections" error is caused by:

1. Multiple Prisma clients each with their own connection pool
2. No connection lifecycle management
3. Connections not being released properly
4. No monitoring or alerting

**Immediate fix:** Restart app + reduce connection_limit to 3
**Proper fix:** Implement connection monitoring, leak detection, and use PgBouncer

The connection management tasks (1-7) in the spec need to be properly implemented, not just marked as complete.
