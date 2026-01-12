# @healthai/proxy

Unified authentication proxy for HealthAI portals (Next.js 16+).

## Purpose

Replaces the deprecated `middleware.ts` pattern in Next.js 16+ with a unified `proxy.ts` pattern, eliminating 90% code duplication across portals.

## Installation

This package is internal to the HealthAI monorepo. It's automatically available to all apps.

```typescript
import { createAuthGatewayProxy, standardMatcher } from '@healthai/proxy'
```

## Usage

### Super Admin Portal

```typescript
// apps/super-admin/proxy.ts
import { createAuthGatewayProxy, standardMatcher } from '@healthai/proxy'

export default createAuthGatewayProxy({
  publicRoutes: ['/auth/callback', '/api/auth/callback', '/login'],
  requiredRole: 'super_admin'
})

export const config = standardMatcher
```

**Result**: 86 lines → 7 lines (92% reduction!)

### Diagnostic Center Portal

```typescript
// apps/diagnostic-center/proxy.ts
import { createAuthGatewayProxy, standardMatcher } from '@healthai/proxy'

export default createAuthGatewayProxy({
  publicRoutes: ['/auth/callback', '/api/auth/callback', '/login', '/api/voice/'],
  includeTenantContext: true  // Pass tenant headers
})

export const config = standardMatcher
```

**Result**: 64 lines → 8 lines (88% reduction!)

### Tenant Portal

```typescript
// apps/tenant/proxy.ts
import { createAuthGatewayProxy, standardMatcher } from '@healthai/proxy'

export default createAuthGatewayProxy({
  publicRoutes: ['/auth/callback', '/login', '/signup'],
  includeTenantContext: true,
  requiredRole: 'admin'  // or 'doctor', 'staff'
})

export const config = standardMatcher
```

### Patient Portal

```typescript
// apps/patient/proxy.ts
import { createAuthGatewayProxy, standardMatcher } from '@healthai/proxy'

export default createAuthGatewayProxy({
  publicRoutes: ['/auth/callback', '/login', '/register'],
  includeTenantContext: true,
  requiredRole: 'patient'
})

export const config = standardMatcher
```

## Configuration Options

### `publicRoutes` (required)

Array of routes that don't require authentication.

```typescript
publicRoutes: ['/auth/callback', '/login', '/api/public']
```

### `requiredRole` (optional)

Required role for accessing the portal. Users without this role will be redirected to login.

```typescript
requiredRole: 'super_admin'  // Only super admins can access
```

### `includeTenantContext` (optional, default: false)

Whether to pass tenant context via headers. Set to `true` for multi-tenant portals.

```typescript
includeTenantContext: true  // Pass x-tenant-id, x-tenant-name, etc.
```

## How It Works

1. **Public Routes Check**: Allows access to login, callback, and other public routes
2. **Auth Token Validation**: Checks for `auth_token` cookie
3. **Auth Gateway Validation**: Validates token with auth gateway
4. **Role Check**: Ensures user has required role (if specified)
5. **Header Passing**: Passes user info and tenant context via headers

## Headers Passed

### Standard Headers (always included)

- `x-user-id`
- `x-user-email`
- `x-user-role`
- `x-user-first-name`
- `x-user-last-name`

### Tenant Context Headers (if `includeTenantContext: true`)

- `x-tenant-id`
- `x-tenant-name`
- `x-tenant-type`
- `x-deployment-model`
- `x-database-url`

## Migration Guide

### Before (middleware.ts - 86 lines)

```typescript
// apps/super-admin/middleware.ts
import { NextResponse, NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  
  // Public routes check
  const publicRoutes = ['/auth/callback', '/api/auth/callback', '/login']
  const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route))
  if (isPublicRoute) return NextResponse.next()
  
  // Auth token validation
  const authToken = request.cookies.get('auth_token')
  if (!authToken) {
    return NextResponse.redirect('http://localhost:3004/login')  // ❌ Hardcoded URL
  }
  
  // Validate with auth gateway
  const response = await fetch('http://localhost:3004/api/internal/validate', {  // ❌ Hardcoded URL
    headers: { 'Cookie': `auth_token=${authToken.value}` }
  })
  
  if (!response.ok) {
    return NextResponse.redirect('http://localhost:3004/login')  // ❌ Hardcoded URL
  }
  
  const data = await response.json()
  
  // Role check
  if (data.user.role !== 'super_admin') {
    return NextResponse.redirect('http://localhost:3004/login?error=unauthorized')  // ❌ Hardcoded URL
  }
  
  // Pass headers
  const nextResponse = NextResponse.next()
  nextResponse.headers.set('x-user-id', data.user.id)
  nextResponse.headers.set('x-user-email', data.user.email)
  nextResponse.headers.set('x-user-role', data.user.role)
  // ... more headers
  
  return nextResponse
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)']
}
```

### After (proxy.ts - 7 lines)

```typescript
// apps/super-admin/proxy.ts
import { createAuthGatewayProxy, standardMatcher } from '@healthai/proxy'

export default createAuthGatewayProxy({
  publicRoutes: ['/auth/callback', '/api/auth/callback', '/login'],
  requiredRole: 'super_admin'
})

export const config = standardMatcher
```

## Benefits

- ✅ **90% Code Reduction**: 150 lines → 15 lines across portals
- ✅ **No Hardcoded URLs**: Uses `@healthai/config`
- ✅ **Next.js 16+ Compliant**: No deprecation warnings
- ✅ **DRY**: Write once, use everywhere
- ✅ **Type Safe**: Full TypeScript support
- ✅ **Maintainable**: Fix bugs in one place
- ✅ **Consistent**: Same auth logic across all portals

## Related Packages

- `@healthai/config` - Provides ServiceURLs for auth gateway
- `@healthai/services` - Business logic layer

## ADR

See [ADR-002: Proxy Pattern Migration](../../documentation/adr/ADR-002-proxy-pattern-migration.md) for architectural decision rationale.
