Phase 1 Pilot Plan
3 hrs ago
Submit comment



Phase 1 Pilot (Enhanced): Unified Proxy Pattern
Updated for Next.js 16+
Goal: Create unified proxy package + eliminate middleware duplication
Duration: 1 week
Impact: 9 hardcoded URLs eliminated, 135 lines removed

🚨 Important: Next.js 16+ Breaking Change
The Deprecation Warning
⚠ The "middleware" file convention is deprecated. 
Please use "proxy" instead.
What Changed in Next.js 16:

❌ 

middleware.ts
 is deprecated
✅ proxy.ts is the new pattern
Same functionality, different file name and structure
Why This Matters:

Your apps are on Next.js 16.0.8
Must migrate to proxy.ts to avoid warnings
Perfect timing to unify the pattern!
📋 Updated Implementation Plan
What We'll Create
@healthai/config - Centralized URL configuration
@healthai/proxy - Unified proxy pattern (not middleware!)
Migrate super-admin - From 

middleware.ts
 to proxy.ts
Migrate diagnostic-center - From 

middleware.ts
 to proxy.ts
🏗️ Step-by-Step Implementation
Step 1: Create @healthai/config Package
File: packages/config/src/urls.ts

/**
 * Centralized URL configuration for all portals
 * Eliminates hardcoded URLs across the platform
 */
export class ServiceURLs {
  // Auth Gateway URLs
  static get authGateway() {
    return {
      public: this.getRequired('NEXT_PUBLIC_AUTH_GATEWAY_URL'),
      internal: this.getRequired('AUTH_GATEWAY_URL')
    }
  }
  // Super Admin URLs
  static get superAdmin() {
    return {
      public: this.getRequired('NEXT_PUBLIC_SUPER_ADMIN_URL'),
      api: this.getRequired('SUPER_ADMIN_API_BASE_URL')
    }
  }
  // Diagnostic Center URLs
  static get diagnostic() {
    return {
      public: this.getRequired('NEXT_PUBLIC_DIAGNOSTIC_URL')
    }
  }
  // Tenant Portal URLs
  static get tenant() {
    return {
      public: this.getRequired('NEXT_PUBLIC_TENANT_URL')
    }
  }
  // Patient Portal URLs
  static get patient() {
    return {
      public: this.getRequired('NEXT_PUBLIC_PATIENT_URL')
    }
  }
  private static getRequired(key: string): string {
    const value = process.env[key]
    if (!value) {
      throw new Error(
        `❌ Missing required environment variable: ${key}\n` +
        `Add it to your .env file.`
      )
    }
    return value
  }
  static validate(): void {
    try {
      this.authGateway
      this.superAdmin
      this.diagnostic
      this.tenant
      this.patient
      console.log('✅ All service URLs configured')
    } catch (error) {
      console.error('❌ URL validation failed:', error)
      throw error
    }
  }
}
File: packages/config/package.json

{
  "name": "@healthai/config",
  "version": "1.0.0",
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "exports": {
    ".": "./src/index.ts"
  }
}
File: packages/config/src/index.ts

export { ServiceURLs } from './urls'
Step 2: Create @healthai/proxy Package (Next.js 16+)
File: packages/proxy/src/auth-gateway-proxy.ts

/**
 * Auth Gateway Proxy for Next.js 16+
 * Replaces deprecated middleware.ts pattern
 */
import { NextResponse, NextRequest } from 'next/server'
import { ServiceURLs } from '@healthai/config'
export interface AuthGatewayProxyOptions {
  /**
   * Routes that don't require authentication
   */
  publicRoutes: string[]
  
  /**
   * Required role for access
   */
  requiredRole?: string
  
  /**
   * Whether to pass tenant context via headers
   */
  includeTenantContext?: boolean
}
/**
 * Creates auth gateway proxy for Next.js 16+
 * 
 * @example
 * // apps/super-admin/proxy.ts
 * export default createAuthGatewayProxy({
 *   publicRoutes: ['/auth/callback', '/login'],
 *   requiredRole: 'super_admin'
 * })
 */
export function createAuthGatewayProxy(options: AuthGatewayProxyOptions) {
  return async function proxy(request: NextRequest) {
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
      const loginUrl = `${ServiceURLs.authGateway.public}/login`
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
        const loginUrl = `${ServiceURLs.authGateway.public}/login`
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
      
      return nextResponse
      
    } catch (error) {
      // Handle Next.js redirect errors
      if (error && typeof error === 'object' && 'digest' in error &&
          typeof error.digest === 'string' && error.digest.startsWith('NEXT_REDIRECT')) {
        throw error
      }
      
      console.error('[Proxy] Error validating auth gateway session:', error)
      const loginUrl = `${ServiceURLs.authGateway.public}/login?error=session_error`
      return NextResponse.redirect(new URL(loginUrl, request.url))
    }
  }
}
/**
 * Standard matcher config for Next.js proxy
 */
export const standardMatcher = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'
  ]
}
File: packages/proxy/package.json

{
  "name": "@healthai/proxy",
  "version": "1.0.0",
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "dependencies": {
    "@healthai/config": "*",
    "next": "^16.0.0"
  }
}
File: packages/proxy/src/index.ts

export { createAuthGatewayProxy, standardMatcher } from './auth-gateway-proxy'
export type { AuthGatewayProxyOptions } from './auth-gateway-proxy'
Step 3: Migrate Super-Admin
Delete: 

apps/super-admin/middleware.ts
 (86 lines)

Create: apps/super-admin/proxy.ts (7 lines)

// apps/super-admin/proxy.ts
import { createAuthGatewayProxy, standardMatcher } from '@healthai/proxy'
export default createAuthGatewayProxy({
  publicRoutes: ['/auth/callback', '/api/auth/callback', '/login'],
  requiredRole: 'super_admin'
})
export const config = standardMatcher
Result:

✅ 86 lines → 7 lines (92% reduction)
✅ 5 hardcoded URLs eliminated
✅ No deprecation warning
Step 4: Migrate Diagnostic-Center
Delete: 

apps/diagnostic-center/middleware.ts
 (64 lines)

Create: apps/diagnostic-center/proxy.ts (8 lines)

// apps/diagnostic-center/proxy.ts
import { createAuthGatewayProxy, standardMatcher } from '@healthai/proxy'
export default createAuthGatewayProxy({
  publicRoutes: ['/auth/callback', '/api/auth/callback', '/login', '/api/voice/'],
  includeTenantContext: true
})
export const config = standardMatcher
Result:

✅ 64 lines → 8 lines (88% reduction)
✅ 4 hardcoded URLs eliminated
✅ No deprecation warning
📊 Total Impact
Code Reduction
Portal	Before (middleware.ts)	After (proxy.ts)	Reduction
super-admin	86 lines	7 lines	92%
diagnostic-center	64 lines	8 lines	88%
Total	150 lines	15 lines	90%
Issues Fixed
✅ 9 hardcoded URLs eliminated
✅ 135 lines of duplicate code removed
✅ Deprecation warning resolved
✅ Next.js 16+ compliant
✅ Reusable pattern established
🚀 Implementation Timeline
Day 1: Package Creation (4 hours)
 Create packages/config structure
 Implement ServiceURLs class
 Create packages/proxy structure
 Implement createAuthGatewayProxy
 Write tests
Day 2: Super-Admin Migration (3 hours)
 Delete 

middleware.ts
 Create proxy.ts
 Update 

.env
 files
 Test locally
 Verify no deprecation warning
Day 3: Diagnostic-Center Migration (3 hours)
 Delete 

middleware.ts
 Create proxy.ts
 Update 

.env
 files
 Test locally
 Verify no deprecation warning
Day 4: Testing & Documentation (3 hours)
 Run full test suite
 Manual testing of auth flows
 Update documentation
 Create ADR-002
Day 5: Deployment & Monitoring (2 hours)
 Commit changes
 Create PR
 Deploy to staging
 Monitor for 24 hours
 Deploy to production
Total: ~15 hours over 5 days

✅ Success Criteria
 No deprecation warnings
 All tests pass
 ESLint passes (no hardcoded URLs)
 TypeScript compiles
 Login flow works in both portals
 Redirects work correctly
 User headers passed correctly
 Tenant context headers passed (diagnostic only)
 No regressions
🎯 Benefits
Immediate
✅ No more deprecation warnings
✅ Next.js 16+ compliant
✅ 9 hardcoded URLs eliminated
✅ 90% code reduction
Long-term
✅ Reusable for tenant/patient portals
✅ Single source of truth for auth
✅ Easy to maintain (fix once, benefit everywhere)
✅ Fully tested and type-safe
📝 Environment Variables Required
Add to all portal 

.env
 files:

# Auth Gateway
NEXT_PUBLIC_AUTH_GATEWAY_URL=http://localhost:3004
AUTH_GATEWAY_URL=http://localhost:3004
# Super Admin
NEXT_PUBLIC_SUPER_ADMIN_URL=http://localhost:3000
SUPER_ADMIN_API_BASE_URL=http://localhost:3000/api
# Diagnostic Center
NEXT_PUBLIC_DIAGNOSTIC_URL=http://localhost:3003
# Tenant Portal
NEXT_PUBLIC_TENANT_URL=http://localhost:3001
# Patient Portal
NEXT_PUBLIC_PATIENT_URL=http://localhost:3002
🚨 Rollback Plan
If something goes wrong:

# 1. Revert proxy.ts changes
git checkout HEAD -- apps/super-admin/proxy.ts
git checkout HEAD -- apps/diagnostic-center/proxy.ts
# 2. Restore middleware.ts
git checkout HEAD~1 -- apps/super-admin/middleware.ts
git checkout HEAD~1 -- apps/diagnostic-center/middleware.ts
# 3. Restart dev servers
npm run dev
📚 Documentation to Create
ADR-002: Proxy Pattern Migration
README: @healthai/config usage
README: @healthai/proxy usage
Migration Guide: middleware.ts → proxy.ts
🎉 Summary
This enhanced Phase 1 Pilot:

✅ Fixes the Next.js 16 deprecation warning
✅ Eliminates 9 hardcoded URLs (vs 1 in original plan)
✅ Removes 135 lines of duplicate code
✅ Establishes reusable pattern for all portals
✅ Same timeline as original plan (~1 week)
Ready to proceed? This is a much better Phase 1 than just removing one URL! 🚀