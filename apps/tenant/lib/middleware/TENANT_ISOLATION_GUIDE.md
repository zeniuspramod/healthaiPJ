# Tenant Isolation Middleware Guide

## Overview

This guide explains how to use the tenant isolation middleware to ensure proper data isolation and security in the tenant portal. The middleware enforces tenant-level access control for both shared and isolated database deployments.

## Key Components

### 1. Next.js Middleware (`middleware.ts`)
- Runs on every request at the edge
- Validates authentication and tenant access
- Adds tenant context headers to requests
- Handles subdomain-based routing

### 2. API Protection (`lib/middleware/api-protection.ts`)
- Protects API routes with tenant isolation
- Provides easy-to-use wrappers for route handlers
- Includes role-based access control

### 3. Database Helpers (`lib/middleware/database-helpers.ts`)
- Automatically adds tenant filtering to all queries
- Provides type-safe database operations
- Works with both shared and isolated deployments

### 4. Tenant Isolation (`lib/middleware/tenant-isolation.ts`)
- Core tenant validation logic
- Manages tenant context and database connections
- Handles security violation logging

## Usage Examples

### Protecting API Routes

```typescript
import { protectApiRoute } from '@/lib/middleware/api-protection'
import { findManyTenantFiltered } from '@/lib/middleware/database-helpers'

export const GET = protectApiRoute(async (request, { tenantContext }) => {
  const { tenantId } = tenantContext
  
  const patients = await findManyTenantFiltered(tenantId, 'patient', {
    where: { status: 'active' },
    include: { appointments: true }
  })
  
  return Response.json({ patients })
})
```

### Role-Based Access Control

```typescript
import { protectApiRoute, requireRole } from '@/lib/middleware/api-protection'

export const DELETE = protectApiRoute(
  requireRole(['admin'])(async (request, { tenantContext }) => {
    // Only admins can delete
  })
)
```

## Security Features

- Automatic tenant filtering on all database queries
- Cross-tenant access prevention
- Subdomain validation
- Security violation logging
- Portal-specific authentication validation

## Migration Guide

To update existing API routes:

1. Replace manual auth checks with `protectApiRoute`
2. Use database helpers instead of direct Prisma calls
3. Remove manual tenantId filtering (handled automatically)
4. Add role-based restrictions where needed

See `route-updated-example.ts` for a complete example.