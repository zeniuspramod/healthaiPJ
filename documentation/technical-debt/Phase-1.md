Middleware Duplication Analysis & Unified Solution
Date: January 12, 2026
Finding: 90% code duplication between super-admin and diagnostic-center middleware
Recommendation: Create @healthai/middleware package

📊 Current State
Portals with Middleware
Portal	Has Middleware?	Lines	Hardcoded URLs	Duplication
super-admin	✅ Yes	86	5	90% duplicate
diagnostic-center	✅ Yes	64	4	90% duplicate
tenant	❌ No	0	-	-
patient	❌ No	0	-	-
auth-gateway	❌ No	0	-	(IS the auth)
🔍 Detailed Comparison
Super-Admin Middleware (86 lines)
// apps/super-admin/middleware.ts
export async function middleware(request: NextRequest) {
    // 1. Public routes check
    const publicRoutes = ['/auth/callback', '/api/auth/callback', '/login']
    const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route))
    
    // 2. Auth token validation
    const authToken = request.cookies.get('auth_token')
    if (!authToken) {
        return NextResponse.redirect(`${authGatewayUrl}/login`)
    }
    
    // 3. Validate with auth gateway
    const response = await fetch(`${authGatewayUrl}/api/internal/validate`, {
        headers: { 'Cookie': `auth_token=${authToken.value}` }
    })
    
    // 4. Role check (UNIQUE TO SUPER-ADMIN)
    if (data.user.role !== 'super_admin') {
        return NextResponse.redirect(`${authGatewayUrl}/login?error=unauthorized`)
    }
    
    // 5. Pass user info via headers
    nextResponse.headers.set('x-user-id', data.user.id)
    nextResponse.headers.set('x-user-email', data.user.email)
    nextResponse.headers.set('x-user-role', data.user.role)
    // ... more headers
}
Diagnostic-Center Middleware (64 lines)
// apps/diagnostic-center/middleware.ts
export async function middleware(request: NextRequest) {
    // 1. Public routes check (DIFFERENT ROUTES)
    const publicRoutes = ['/auth/callback', '/api/auth/callback', '/login', '/api/voice/']
    
    // 2. Auth token validation (IDENTICAL)
    const authToken = request.cookies.get('auth_token')
    if (!authToken) {
        return NextResponse.redirect(`${authGatewayUrl}/login`)
    }
    
    // 3. Validate with auth gateway (IDENTICAL)
    const response = await fetch(`${authGatewayUrl}/api/internal/validate`, {
        headers: { 'Cookie': `auth_token=${authToken.value}` }
    })
    
    // 4. NO ROLE CHECK (different from super-admin)
    
    // 5. Pass user info + tenant context via headers (MORE HEADERS)
    nextResponse.headers.set('x-user-id', data.user.id)
    nextResponse.headers.set('x-user-email', data.user.email)
    nextResponse.headers.set('x-tenant-id', data.user.tenantId)
    nextResponse.headers.set('x-tenant-name', data.tenantContext?.tenantName)
    nextResponse.headers.set('x-tenant-type', data.tenantContext?.tenantType)
    nextResponse.headers.set('x-deployment-model', data.tenantContext?.deploymentModel)
    nextResponse.headers.set('x-database-url', data.tenantContext?.databaseUrl)
    // ... more tenant headers
}
📈 Duplication Analysis
Identical Code (90%)
✅ Same in both:

Import statements
Auth token cookie check
Fetch to auth gateway /api/internal/validate
Error handling
Redirect logic
Basic header passing
Matcher config
Different Code (10%)
❌ Different:

Public routes: super-admin has 3, diagnostic has 4
Role validation: super-admin checks for super_admin role
Headers passed: diagnostic passes tenant context, super-admin doesn't
Error messages: Slightly different
💡 Proposed Solution: Unified Middleware Package
Create @healthai/middleware
Benefits:

✅ DRY: Write once, use everywhere
✅ Consistency: Same auth logic across portals
✅ Maintainability: Fix bugs in one place
✅ Testability: Test once, confidence everywhere
✅ No hardcoded URLs: Centralized configuration
🏗️ Implementation Plan
Step 1: Create Package Structure
packages/middleware/
├── src/
│   ├── index.ts
│   ├── auth-gateway-middleware.ts
│   ├── types.ts
│   └── __tests__/
│       └── auth-gateway-middleware.test.ts
├── package.json
└── tsconfig.json
Step 2: Implement Unified Middleware
// packages/middleware/src/auth-gateway-middleware.ts
import { NextResponse, NextRequest } from 'next/server'
import { ServiceURLs } from '@healthai/config'
export interface AuthGatewayMiddlewareOptions {
  /**
   * Routes that don't require authentication
   * @example ['/auth/callback', '/login', '/api/public']
   */
  publicRoutes: string[]
  
  /**
   * Required role for access
   * @example 'super_admin' | 'admin' | 'staff'
   */
  requiredRole?: string
  
  /**
   * Whether to pass tenant context via headers
   * @default false
   */
  includeTenantContext?: boolean
  
  /**
   * Custom redirect URL on auth failure
   * @default authGateway/login
   */
  loginRedirectUrl?: string
  
  /**
   * Additional headers to pass from auth response
   */
  additionalHeaders?: (data: any) => Record<string, string>
}
/**
 * Creates auth gateway middleware for a portal
 * 
 * @example
 * // apps/super-admin/middleware.ts
 * export const middleware = createAuthGatewayMiddleware({
 *   publicRoutes: ['/auth/callback', '/login'],
 *   requiredRole: 'super_admin'
 * })
 */
export function createAuthGatewayMiddleware(options: AuthGatewayMiddlewareOptions) {
  return async function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl
    
    // ═══════════════════════════════════════════════════════════
    // 1. PUBLIC ROUTES CHECK
    // ═══════════════════════════════════════════════════════════
    const isPublicRoute = options.publicRoutes.some(route => 
      pathname.startsWith(route)
    )
    
    if (isPublicRoute) {
      return NextResponse.next()
    }
    
    // ═══════════════════════════════════════════════════════════
    // 2. AUTH TOKEN VALIDATION
    // ═══════════════════════════════════════════════════════════
    const authToken = request.cookies.get('auth_token')
    
    if (!authToken) {
      const loginUrl = options.loginRedirectUrl || 
        `${ServiceURLs.authGateway.public}/login`
      return NextResponse.redirect(new URL(loginUrl, request.url))
    }
    
    // ═══════════════════════════════════════════════════════════
    // 3. VALIDATE WITH AUTH GATEWAY
    // ═══════════════════════════════════════════════════════════
    try {
      const response = await fetch(
        `${ServiceURLs.authGateway.internal}/api/internal/validate`,
        {
          headers: {
            'Cookie': `auth_token=${authToken.value}`
          },
          cache: 'no-store'
        }
      )
      
      if (!response.ok) {
        const loginUrl = options.loginRedirectUrl || 
          `${ServiceURLs.authGateway.public}/login`
        return NextResponse.redirect(new URL(loginUrl, request.url))
      }
      
      const data = await response.json()
      
      // ═══════════════════════════════════════════════════════════
      // 4. ROLE VALIDATION (if required)
      // ═══════════════════════════════════════════════════════════
      if (options.requiredRole && data.user.role !== options.requiredRole) {
        const loginUrl = `${ServiceURLs.authGateway.public}/login?error=unauthorized`
        return NextResponse.redirect(new URL(loginUrl, request.url))
      }
      
      // ═══════════════════════════════════════════════════════════
      // 5. PASS USER INFO VIA HEADERS
      // ═══════════════════════════════════════════════════════════
      const nextResponse = NextResponse.next()
      
      // Standard user headers
      nextResponse.headers.set('x-user-id', data.user.id)
      nextResponse.headers.set('x-user-email', data.user.email)
      nextResponse.headers.set('x-user-role', data.user.role)
      nextResponse.headers.set('x-user-first-name', data.user.firstName || '')
      nextResponse.headers.set('x-user-last-name', data.user.lastName || '')
      
      // Tenant context headers (if requested)
      if (options.includeTenantContext && data.user.tenantId) {
        nextResponse.headers.set('x-tenant-id', data.user.tenantId)
        nextResponse.headers.set('x-tenant-name', data.tenantContext?.tenantName || '')
        nextResponse.headers.set('x-tenant-type', data.tenantContext?.tenantType || '')
        nextResponse.headers.set('x-deployment-model', data.tenantContext?.deploymentModel || '')
        nextResponse.headers.set('x-database-url', data.tenantContext?.databaseUrl || '')
      }
      
      // Additional custom headers
      if (options.additionalHeaders) {
        const customHeaders = options.additionalHeaders(data)
        Object.entries(customHeaders).forEach(([key, value]) => {
          nextResponse.headers.set(key, value)
        })
      }
      
      return nextResponse
      
    } catch (error) {
      // Handle Next.js redirect errors
      if (error && typeof error === 'object' && 'digest' in error &&
          typeof error.digest === 'string' && error.digest.startsWith('NEXT_REDIRECT')) {
        throw error
      }
      
      console.error('[Middleware] Error validating auth gateway session:', error)
      const loginUrl = `${ServiceURLs.authGateway.public}/login?error=session_error`
      return NextResponse.redirect(new URL(loginUrl, request.url))
    }
  }
}
/**
 * Standard matcher config for Next.js middleware
 * Excludes static files, images, and Next.js internals
 */
export const standardMatcher = [
  '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'
]
📝 Usage Examples
Super-Admin Portal
Before (86 lines):

// apps/super-admin/middleware.ts
export async function middleware(request: NextRequest) {
  // ... 86 lines of code ...
}
export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)']
}
After (7 lines):

// apps/super-admin/middleware.ts
import { createAuthGatewayMiddleware, standardMatcher } from '@healthai/middleware'
export const middleware = createAuthGatewayMiddleware({
  publicRoutes: ['/auth/callback', '/api/auth/callback', '/login'],
  requiredRole: 'super_admin'
})
export const config = { matcher: standardMatcher }
Reduction: 86 → 7 lines (92% reduction!)

Diagnostic-Center Portal
Before (64 lines):

// apps/diagnostic-center/middleware.ts
export async function middleware(request: NextRequest) {
  // ... 64 lines of code ...
}
export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)']
}
After (8 lines):

// apps/diagnostic-center/middleware.ts
import { createAuthGatewayMiddleware, standardMatcher } from '@healthai/middleware'
export const middleware = createAuthGatewayMiddleware({
  publicRoutes: ['/auth/callback', '/api/auth/callback', '/login', '/api/voice/'],
  includeTenantContext: true  // Pass tenant headers
})
export const config = { matcher: standardMatcher }
Reduction: 64 → 8 lines (88% reduction!)

Tenant Portal (Future)
// apps/tenant/middleware.ts
import { createAuthGatewayMiddleware, standardMatcher } from '@healthai/middleware'
export const middleware = createAuthGatewayMiddleware({
  publicRoutes: ['/auth/callback', '/login', '/signup'],
  includeTenantContext: true,
  requiredRole: 'admin' // or 'doctor', 'staff'
})
export const config = { matcher: standardMatcher }
Patient Portal (Future)
// apps/patient/middleware.ts
import { createAuthGatewayMiddleware, standardMatcher } from '@healthai/middleware'
export const middleware = createAuthGatewayMiddleware({
  publicRoutes: ['/auth/callback', '/login', '/register'],
  includeTenantContext: true,
  requiredRole: 'patient'
})
export const config = { matcher: standardMatcher }
📊 Impact Analysis
Code Reduction
Portal	Before	After	Reduction
super-admin	86 lines	7 lines	92%
diagnostic-center	64 lines	8 lines	88%
tenant	0 → needs	8 lines	N/A
patient	0 → needs	8 lines	N/A
Total	150 lines	31 lines	79%
Benefits
✅ Consistency: All portals use same auth logic
✅ Maintainability: Fix bugs once, benefit everywhere
✅ Testability: Test the package, not each portal
✅ No Hardcoded URLs: Uses ServiceURLs from @healthai/config
✅ Type Safety: Full TypeScript support
✅ Flexibility: Configurable per portal needs
✅ Documentation: Self-documenting with JSDoc
🚀 Implementation Steps
Phase 1: Create Package (Week 1)
Create packages/middleware directory
Implement createAuthGatewayMiddleware
Write comprehensive tests
Add TypeScript types
Document usage
Phase 2: Migrate Super-Admin (Week 2)
Update 

apps/super-admin/middleware.ts
Test thoroughly
Deploy and monitor
Document lessons learned
Phase 3: Migrate Diagnostic-Center (Week 3)
Update 

apps/diagnostic-center/middleware.ts
Test thoroughly
Deploy and monitor
Phase 4: Add to Tenant & Patient (Week 4)
Create middleware for tenant portal
Create middleware for patient portal
Test and deploy
✅ Success Criteria
 Package created and tested
 Super-admin migrated successfully
 Diagnostic-center migrated successfully
 No regressions in auth flow
 All hardcoded URLs removed
 ESLint passes
 TypeScript compiles
 Tests pass (>80% coverage)
🎯 Recommendation
YES, absolutely create the unified middleware package!

Why?
Massive duplication (90% identical code)
4 hardcoded URLs in each middleware
Inconsistent patterns between portals
Hard to maintain (fix bugs twice)
Missing in tenant/patient portals
Priority
High - Should be part of Phase 1 Pilot

Reason:

Fixes 9 hardcoded URLs (5 in super-admin + 4 in diagnostic)
Reduces 150 lines to 31 lines
Establishes pattern for other shared code
Prevents future duplication
📋 Next Steps
Review this analysis
Approve the approach
Create @healthai/middleware package
Migrate super-admin first (test the pattern)
Migrate diagnostic-center
Add to tenant/patient portals
Estimated Time: 4 weeks (1 week per phase)

Estimated Savings:

119 lines of code removed
9 hardcoded URLs eliminated
4 portals standardized
Infinite future duplication prevented
This is a PERFECT example of the technical debt we found! 🎯