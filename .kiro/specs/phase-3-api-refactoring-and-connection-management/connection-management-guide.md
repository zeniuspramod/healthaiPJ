# Connection Management Guide

## Overview

This guide documents proper connection management patterns for the HealthAI platform to prevent "too many connections" database errors and ensure efficient resource utilization.

**Last Updated:** January 26, 2026  
**Applies To:** All services, API routes, and database operations

---

## Table of Contents

1. [Core Principles](#core-principles)
2. [getDiagnosticTenantContext Usage](#getdiagnostictenantcontext-usage)
3. [Single Client Per Request Pattern](#single-client-per-request-pattern)
4. [Connection Pool Configuration](#connection-pool-configuration)
5. [Common Mistakes](#common-mistakes)
6. [Best Practices](#best-practices)
7. [Troubleshooting](#troubleshooting)

---

## Core Principles

### Principle 1: Use Tenant Context

**Always** use `getDiagnosticTenantContext(tenantId)` to obtain database clients. Never create new `PrismaClient()` instances directly.

### Principle 2: Call Once Per Request

Call `getDiagnosticTenantContext()` **exactly once** per API request. The function returns a cached client instance for the tenant.

### Principle 3: Pass Client Down

Pass the `db` client to all service methods that need database access. Don't call `getDiagnosticTenantContext()` in every service method.

### Principle 4: Let Prisma Manage Connections

Prisma's connection pooling automatically handles connection acquisition and release. Don't try to manually manage connections.

### Principle 5: Configure Limits

Always configure explicit connection pool limits to prevent exhaustion.

---

## getDiagnosticTenantContext Usage

### What It Does

`getDiagnosticTenantContext(tenantId)` is a factory function that:

1. **Fetches tenant configuration** from the management database
2. **Determines deployment model** (shared vs isolated)
3. **Returns cached client** if one exists for the tenant
4. **Creates new client** only if needed (first request for isolated tenant)
5. **Configures connection pool** with proper limits

### Return Value

```typescript
type DiagnosticTenantContext = {
  db: DiagnosticClient; // Prisma client for diagnostic operations
  management: ManagementClient; // Prisma client for management operations
  isIsolated: boolean; // Whether tenant uses isolated database
};
```

### Caching Behavior

```typescript
// Internal cache (per-process)
const diagnosticClients = new Map<string, DiagnosticClient>();

// First call for tenant: Creates and caches client
const context1 = await getDiagnosticTenantContext("tenant-123");

// Subsequent calls: Returns cached client
const context2 = await getDiagnosticTenantContext("tenant-123");

// context1.db === context2.db (same instance)
```

---

## Single Client Per Request Pattern

### ✅ CORRECT: API Route Pattern

```typescript
// apps/diagnostic-center/app/api/lab-orders/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getDiagnosticTenantContext } from "@healthai/database";
import { LabOrderService } from "@healthai/services";

export async function GET(request: NextRequest) {
  try {
    // 1. Extract tenant ID from request
    const tenantId = extractTenantId(request);

    // 2. Get tenant context ONCE
    const { db } = await getDiagnosticTenantContext(tenantId);

    // 3. Call service method (pass tenantId, not db)
    const orders = await LabOrderService.getLabOrders(tenantId, filters);

    // 4. Return response
    return NextResponse.json(orders);
  } catch (error) {
    return handleError(error);
  }
}
```

### ✅ CORRECT: Service Method Pattern

```typescript
// packages/services/src/diagnostic/lab-order-service.ts
import { getDiagnosticTenantContext } from "@healthai/database";

export class LabOrderService {
  static async getLabOrders(tenantId: string, filters?: any) {
    // Get tenant context in service method
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Use db for all database operations
    return await db.labOrder.findMany({
      where: {
        tenantId,
        ...filters,
      },
      include: {
        patient: true,
        items: true,
      },
    });
  }
}
```

### ❌ INCORRECT: Creating New Client

```typescript
// ❌ DON'T DO THIS
export async function GET(request: NextRequest) {
  // Creates new client with new connection pool
  const { PrismaClient } = await import('@prisma/client');
  const db = new PrismaClient(); // ❌ WRONG!

  const orders = await db.labOrder.findMany({ ... });

  // Connection pool is never released!
  return NextResponse.json(orders);
}
```

### ❌ INCORRECT: Multiple Context Calls

```typescript
// ❌ DON'T DO THIS
export async function GET(request: NextRequest) {
  const tenantId = extractTenantId(request);

  // First call
  const { db: db1 } = await getDiagnosticTenantContext(tenantId);
  const orders = await db1.labOrder.findMany({ ... });

  // Second call (unnecessary - use same db)
  const { db: db2 } = await getDiagnosticTenantContext(tenantId);
  const patients = await db2.patient.findMany({ ... });

  // Should use db1 for both operations!
  return NextResponse.json({ orders, patients });
}
```

---

## Connection Pool Configuration

### Current Configuration

```typescript
// packages/database/client-factory.ts

// Global clients (shared mode)
export const sharedDiagnosticDb = new DiagnosticClient({
  datasources: {
    db: {
      url: process.env.DIAGNOSTIC_DATABASE_URL,
    },
  },
  log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
});

// Isolated clients (per-tenant)
const url = `postgresql://${username}:${password}@${host}:${port}/${database}?sslmode=${sslMode}&connection_limit=5&pool_timeout=20`;

const dbClient = new DiagnosticClient({
  datasources: {
    db: { url },
  },
  log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
});
```

### Recommended Configuration

```typescript
// Connection pool settings
const CONNECTION_POOL_CONFIG = {
  connection_limit: 10, // Max 10 connections per pool
  pool_timeout: 20, // 20 second timeout for acquiring connection
  connect_timeout: 10, // 10 second timeout for initial connection
  idle_in_transaction_session_timeout: 60000, // 60 seconds idle timeout
};

// Build connection URL with all parameters
const url =
  `postgresql://${username}:${password}@${host}:${port}/${database}?` +
  `sslmode=${sslMode}&` +
  `connection_limit=${CONNECTION_POOL_CONFIG.connection_limit}&` +
  `pool_timeout=${CONNECTION_POOL_CONFIG.pool_timeout}&` +
  `connect_timeout=${CONNECTION_POOL_CONFIG.connect_timeout}`;
```

### Connection Pool Math

**Example Scenario:**

- 3 global clients × 10 connections = 30 connections
- 5 isolated tenants × 10 connections = 50 connections
- **Total:** 80 connections

**PostgreSQL Default Limit:** 100 connections  
**Recommended Buffer:** 20 connections for admin/monitoring  
**Safe Operating Range:** ≤ 80 connections

---

## Common Mistakes

### Mistake 1: Creating Clients in API Routes (Not Found in Diagnostic Center)

```typescript
// ❌ WRONG (found in other portals, not diagnostic-center)
const { PrismaClient } = await import("@prisma/client");
const db = new PrismaClient();

// ✅ CORRECT (used throughout diagnostic-center)
const { db } = await getDiagnosticTenantContext(tenantId);
```

**Why it's wrong:** Creates a new connection pool on every request that's never released.

**Status in Diagnostic Center:** ✅ No instances found - all routes use proper pattern.

---

### Mistake 2: Calling Context Multiple Times

```typescript
// ❌ WRONG
async function processOrder(tenantId: string, orderId: string) {
  const { db } = await getDiagnosticTenantContext(tenantId);
  const order = await db.labOrder.findUnique({ where: { id: orderId } });

  // Don't call again!
  const { db: db2 } = await getDiagnosticTenantContext(tenantId);
  const patient = await db2.patient.findUnique({
    where: { id: order.patientId },
  });
}

// ✅ CORRECT
async function processOrder(tenantId: string, orderId: string) {
  const { db } = await getDiagnosticTenantContext(tenantId);

  const order = await db.labOrder.findUnique({ where: { id: orderId } });
  const patient = await db.patient.findUnique({
    where: { id: order.patientId },
  });
}
```

**Why it's wrong:** Unnecessary overhead, though cached client is returned.

---

### Mistake 3: No Connection Limits

```typescript
// ❌ WRONG
const db = new DiagnosticClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL, // No connection_limit parameter
    },
  },
});

// ✅ CORRECT
const url = `${process.env.DATABASE_URL}?connection_limit=10&pool_timeout=20`;
const db = new DiagnosticClient({
  datasources: {
    db: { url },
  },
});
```

**Why it's wrong:** Can exhaust database connections under load.

---

### Mistake 4: Storing Clients Globally

```typescript
// ❌ WRONG
let globalDb: DiagnosticClient;

export async function GET(request: NextRequest) {
  if (!globalDb) {
    globalDb = new DiagnosticClient({ ... });
  }
  // Use globalDb
}

// ✅ CORRECT
export async function GET(request: NextRequest) {
  const tenantId = extractTenantId(request);
  const { db } = await getDiagnosticTenantContext(tenantId);
  // Use db
}
```

**Why it's wrong:** Bypasses tenant isolation and connection management.

---

## Best Practices

### 1. Service Method Signature

```typescript
// Always accept tenantId as first parameter
static async serviceMethod(
  tenantId: string,
  params: MethodParams
): Promise<ReturnType> {
  const { db } = await getDiagnosticTenantContext(tenantId);
  // Implementation
}
```

### 2. Transaction Pattern

```typescript
static async createOrderWithItems(tenantId: string, data: OrderData) {
  const { db } = await getDiagnosticTenantContext(tenantId);

  // Use transaction for multi-step operations
  return await db.$transaction(async (tx) => {
    const order = await tx.labOrder.create({ ... });
    const items = await tx.labOrderItem.createMany({ ... });
    return { order, items };
  });
}
```

### 3. Error Handling

```typescript
static async serviceMethod(tenantId: string, params: any) {
  const { db } = await getDiagnosticTenantContext(tenantId);

  try {
    return await db.model.findMany({ ... });
  } catch (error) {
    // Log error with context
    console.error(`[ServiceMethod] Error for tenant ${tenantId}:`, error);
    throw error; // Prisma handles connection cleanup
  }
}
```

### 4. Tenant Isolation

```typescript
static async getRecords(tenantId: string, filters: any) {
  const { db } = await getDiagnosticTenantContext(tenantId);

  // ALWAYS filter by tenantId
  return await db.model.findMany({
    where: {
      tenantId, // ✅ Required for tenant isolation
      ...filters,
    },
  });
}
```

### 5. Import Organization

```typescript
// ALL IMPORTS AT THE TOP
import { getDiagnosticTenantContext } from "@healthai/database";
import type { DiagnosticTypes } from "@healthai/database";

// NO CODE BETWEEN IMPORTS

export class ServiceClass {
  // Implementation
}
```

---

## Troubleshooting

### Problem: "Too Many Connections" Error

**Symptoms:**

```
Error: remaining connection slots are reserved for non-replication superuser connections
```

**Diagnosis:**

1. Check active connections: `SELECT count(*) FROM pg_stat_activity;`
2. Check connection limit: `SHOW max_connections;`
3. Identify connection sources: `SELECT application_name, count(*) FROM pg_stat_activity GROUP BY application_name;`

**Solutions:**

1. Fix API routes creating new clients (see Issue 1 in audit)
2. Configure connection pool limits (see Issue 2 in audit)
3. Implement connection monitoring (see Issue 3 in audit)
4. Add leak detection (see Issue 4 in audit)

---

### Problem: Slow Database Queries

**Symptoms:**

- Queries taking longer than expected
- Timeouts on database operations

**Diagnosis:**

1. Check connection pool utilization
2. Check for connection pool exhaustion
3. Review query performance

**Solutions:**

1. Increase `pool_timeout` if connections are slow to acquire
2. Increase `connection_limit` if pool is frequently exhausted
3. Optimize slow queries
4. Add database indexes

---

### Problem: Connection Leaks

**Symptoms:**

- Connection count increases over time
- Never returns to baseline
- Eventually hits connection limit

**Diagnosis:**

1. Monitor connection count over time
2. Check for long-running transactions
3. Review error handling in services

**Solutions:**

1. Ensure all API routes use `getDiagnosticTenantContext`
2. Add connection lifecycle monitoring
3. Implement leak detection alerts
4. Review transaction usage

---

## Monitoring and Alerting

### Connection Health Check

```typescript
// GET /api/health/connections
export async function GET(request: NextRequest) {
  const metrics = await ConnectionMonitor.getMetrics();

  return NextResponse.json({
    status: metrics.utilizationPercentage < 80 ? "healthy" : "warning",
    metrics: {
      activeConnections: metrics.activeConnections,
      idleConnections: metrics.idleConnections,
      totalConnections: metrics.totalConnections,
      utilizationPercentage: metrics.utilizationPercentage,
    },
    warnings: metrics.warnings,
    timestamp: new Date().toISOString(),
  });
}
```

### Alert Thresholds

- **80% utilization:** Warning - Monitor closely
- **95% utilization:** Critical - Investigate immediately
- **Connection held > 60s:** Potential leak - Log stack trace
- **Pool timeout errors:** Increase pool size or optimize queries

---

## Quick Reference

### ✅ DO:

- Use `getDiagnosticTenantContext(tenantId)` for all database access
- Call it once per request
- Pass `tenantId` to service methods
- Configure explicit connection limits
- Monitor connection pool utilization
- Use transactions for multi-step operations
- Filter by `tenantId` in all queries

### ❌ DON'T:

- Create new `PrismaClient()` instances
- Call `getDiagnosticTenantContext()` multiple times per request
- Store database clients in global variables
- Bypass tenant context
- Ignore connection pool configuration
- Deploy without monitoring
- Skip load testing

---

## Additional Resources

- **Audit Report:** `connection-audit-findings.md`
- **Prisma Connection Pooling:** https://www.prisma.io/docs/concepts/components/prisma-client/connection-management
- **PostgreSQL Connection Limits:** https://www.postgresql.org/docs/current/runtime-config-connection.html
- **Phase 3 Design Document:** `design.md`
- **Phase 3 Requirements:** `requirements.md`

---

## Document History

| Version | Date       | Changes                                           |
| ------- | ---------- | ------------------------------------------------- |
| 1.0     | 2026-01-26 | Initial documentation created from audit findings |

---

**Questions or Issues?**  
Contact the platform team or refer to the audit findings document for detailed analysis.
