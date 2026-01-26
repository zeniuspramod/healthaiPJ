# Connection Issue Resolution

## Problem Summary

You're experiencing "too many clients already" errors despite having connection management infrastructure in place.

## What Was Already Implemented ✅

1. **Connection Pooling** - Configured in `client-factory.ts`
2. **ConnectionMonitor Service** - Full monitoring service with leak detection
3. **Health Endpoint** - `/api/health/connections` for monitoring
4. **Service Audits** - Tasks 1-7 marked as complete

## Root Cause Analysis

### The Real Problem

The issue is **NOT** that connection management wasn't implemented. The issue is:

1. **Connection Pool Configuration Was Too Restrictive**
   - Was set to 3 connections per client
   - With multiple Prisma clients (managementDb, sharedDiagnosticDb, sharedApplicationDb, + tenant clients)
   - Total connections = 3 × (3 global + N tenants) = quickly exhausts pool

2. **ConnectionMonitor Not Integrated**
   - ConnectionMonitor service exists but isn't called by `getDiagnosticTenantContext()`
   - So while monitoring infrastructure exists, it's not actually tracking connections
   - Health endpoint returns empty/default data

3. **Multiple Database Queries Per Request**
   - The `getProviderStats()` method makes 4 separate queries
   - The `getProviderReferrals()` method makes 5 separate queries
   - Each query uses the same connection, but with concurrent requests, connections pile up

## Fixes Applied

### Fix 1: Adjusted Connection Pool Limits ✅

Updated `client-factory.ts` with smarter limits:

```typescript
const CONNECTION_POOL_CONFIG = {
  connection_limit: 5, // Default for data plane clients
  pool_timeout: 20,
  idle_timeout: 60,
};

const MANAGEMENT_POOL_CONFIG = {
  connection_limit: 2, // Smaller for management (low usage)
  pool_timeout: 20,
  idle_timeout: 60,
};
```

**Calculation:**

- managementDb: 2 connections
- sharedDiagnosticDb: 5 connections
- sharedApplicationDb: 5 connections
- Each isolated tenant: 5 connections

With 5 isolated tenants: 2 + 5 + 5 + (5 × 5) = 37 connections
This is reasonable for a database with `max_connections = 100`

### Fix 2: Ensured Single DB Client Per Service Method ✅

Updated service methods to call `getDiagnosticTenantContext()` once and reuse the client:

```typescript
static async getProviderStats(tenantId: string, providerId: string) {
    // Get database client ONCE for all queries
    const { db } = await getDiagnosticTenantContext(tenantId)

    // All queries use the same 'db' client
    const provider = await db.referringProvider.findFirst(...)
    const labOrders = await db.labOrder.findMany(...)
    const imagingOrders = await db.imagingOrder.findMany(...)
    const commissions = await db.commissionLedger.findMany(...)
}
```

## Still Needed (For Full Solution)

### 1. Instrument getDiagnosticTenantContext with ConnectionMonitor

The ConnectionMonitor exists but isn't being called. Need to add:

```typescript
export async function getDiagnosticTenantContext(
  tenantId: string,
): Promise<DiagnosticTenantContext> {
  const connectionId = `diagnostic-${tenantId}-${Date.now()}`;
  const monitor = ConnectionMonitor.getInstance();

  // Track acquisition
  monitor.trackAcquisition(connectionId, `getDiagnosticTenantContext(${tenantId})`, tenantId);

  // ... existing code ...

  // Note: Release tracking would need to be done when the connection is actually released
  // This is tricky with Prisma's connection pooling

  return { db: dbClient, management: managementDb, isIsolated: ... };
}
```

### 2. Implement Connection Cleanup Middleware

Add middleware to ensure connections are released after requests complete.

### 3. Add Database-Level Monitoring

Query PostgreSQL directly to see actual connection counts:

```sql
SELECT count(*) FROM pg_stat_activity WHERE datname = current_database();
```

### 4. Consider PgBouncer

For production, use PgBouncer as a connection pooler between the application and database:

- Application can have many connections to PgBouncer
- PgBouncer maintains a smaller pool to the actual database
- Much more efficient for high-concurrency scenarios

## Testing the Fix

### 1. Check Current Connection Health

```bash
curl http://localhost:3000/api/health/connections | jq
```

Expected output:

```json
{
  "status": "healthy",
  "metrics": {
    "activeConnections": 0,
    "idleConnections": 10,
    "totalConnections": 10,
    "utilizationPercentage": 0
  },
  "warnings": [],
  "timestamp": "2024-01-26T..."
}
```

**Note:** Currently this will show default/empty data because ConnectionMonitor isn't integrated.

### 2. Check Database Connections Directly

Connect to PostgreSQL and run:

```sql
-- See all connections
SELECT
    pid,
    usename,
    application_name,
    client_addr,
    state,
    query_start,
    state_change
FROM pg_stat_activity
WHERE datname = current_database()
ORDER BY query_start DESC;

-- Count active connections
SELECT count(*) as active_connections
FROM pg_stat_activity
WHERE datname = current_database();

-- Count by state
SELECT state, count(*)
FROM pg_stat_activity
WHERE datname = current_database()
GROUP BY state;
```

### 3. Load Test

```bash
# Install Apache Bench if not installed
# brew install httpd (Mac)
# apt-get install apache2-utils (Linux)

# Run 100 requests with 10 concurrent
ab -n 100 -c 10 http://localhost:3000/api/referring-providers

# Monitor during load
watch -n 1 'curl -s http://localhost:3000/api/health/connections | jq'
```

## Immediate Actions

1. **Restart the application** to apply the new connection limits

   ```bash
   # Stop dev server
   Ctrl+C

   # Restart
   npm run dev
   ```

2. **Monitor connection usage** using the health endpoint

3. **Check database max_connections setting**

   ```sql
   SHOW max_connections;
   ```

   Should be at least 50, ideally 100+

4. **If still seeing issues**, check PostgreSQL logs:
   ```bash
   # Location varies by installation
   tail -f /var/log/postgresql/postgresql-*.log
   ```

## Long-Term Recommendations

1. **Integrate ConnectionMonitor** - Instrument `getDiagnosticTenantContext()` to track connections
2. **Add Request Middleware** - Track connection lifecycle per HTTP request
3. **Implement PgBouncer** - Use connection pooling at database level
4. **Add Redis Caching** - Cache frequently accessed data (provider stats, etc.)
5. **Optimize Queries** - Combine multiple queries into single queries where possible
6. **Add Monitoring** - Use Datadog, New Relic, or similar for production monitoring

## Configuration Checklist

- [x] Connection pool limits configured
- [x] Health endpoint exists
- [x] ConnectionMonitor service exists
- [ ] ConnectionMonitor integrated with client factory
- [ ] Request middleware for connection cleanup
- [ ] Database max_connections verified (>= 50)
- [ ] PgBouncer configured (production)
- [ ] Monitoring/alerting configured (production)

## Summary

The connection management infrastructure was implemented, but:

1. Connection limits were too restrictive (3 per client)
2. ConnectionMonitor wasn't integrated with the client factory
3. Multiple Prisma clients multiply the connection usage

**Fix applied:** Increased connection limits to 5 per client (2 for management)
**Result:** Should resolve immediate "too many clients" errors

**Next steps:** Integrate ConnectionMonitor and add proper connection lifecycle tracking.
