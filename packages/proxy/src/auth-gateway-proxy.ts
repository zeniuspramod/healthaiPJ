/**
 * Auth Gateway Proxy for Next.js 16+
 * 
 * Replaces deprecated middleware.ts pattern with new proxy.ts pattern.
 * Provides unified authentication validation across all portals.
 * 
 * @example
 * // apps/super-admin/proxy.ts
 * import { createAuthGatewayProxy, standardMatcher } from '@healthai/proxy'
 * 
 * export default createAuthGatewayProxy({
 *   publicRoutes: ['/auth/callback', '/login'],
 *   requiredRole: 'super_admin'
 * })
 * 
 * export const config = standardMatcher
 */

import { NextResponse, NextRequest } from 'next/server'
import { ServiceURLs } from '@healthai/config'

export interface AuthGatewayProxyOptions {
    /**
     * Routes that don't require authentication
     * 
     * @example ['/auth/callback', '/login', '/api/public']
     */
    publicRoutes: string[]

    /**
     * Required role for access
     * If specified, only users with this role can access the portal
     * 
     * @example 'super_admin' | 'admin' | 'staff' | 'patient'
     */
    requiredRole?: string

    /**
     * Whether to pass tenant context via headers
     * Required for multi-tenant portals (diagnostic, tenant, patient)
     * 
     * @default false
     */
    includeTenantContext?: boolean
}

/**
 * Creates auth gateway proxy for Next.js 16+
 * 
 * This function returns a proxy handler that:
 * 1. Checks if route is public (bypass auth)
 * 2. Validates auth_token cookie
 * 3. Calls auth gateway to validate session
 * 4. Optionally checks user role
 * 5. Passes user info via headers to downstream routes
 * 
 * @param options - Configuration options
 * @returns Proxy handler function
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
            const validateUrl = `${ServiceURLs.authGateway.internal}/api/internal/validate`
            console.log('[Proxy] Validating token with Auth Gateway:', validateUrl)
            console.log('[Proxy] Auth token present:', !!authToken.value)
            
            const response = await fetch(validateUrl, {
                headers: {
                    'Cookie': `auth_token=${authToken.value}`
                },
                cache: 'no-store'
            })

            console.log('[Proxy] Auth Gateway response status:', response.status)

            if (!response.ok) {
                console.error('[Proxy] Auth Gateway validation failed:', response.status, response.statusText)
                const loginUrl = `${ServiceURLs.authGateway.public}/login`
                return NextResponse.redirect(new URL(loginUrl, request.url))
            }

            const data = await response.json()
            console.log('[Proxy] Token validated successfully for user:', data.user?.email)

            // ═══════════════════════════════════════════════════════════
            // 4. ROLE VALIDATION (if required)
            // ═══════════════════════════════════════════════════════════
            if (options.requiredRole && data.user.role !== options.requiredRole) {
                console.error('[Proxy] Role mismatch. Required:', options.requiredRole, 'Got:', data.user.role)
                const loginUrl = `${ServiceURLs.authGateway.public}/login?error=unauthorized`
                return NextResponse.redirect(new URL(loginUrl, request.url))
            }

            // ═══════════════════════════════════════════════════════════
            // 5. PASS USER INFO VIA HEADERS
            // ═══════════════════════════════════════════════════════════
            const nextResponse = NextResponse.next()

            // Standard user headers (always included)
            nextResponse.headers.set('x-user-id', data.user.id)
            nextResponse.headers.set('x-user-email', data.user.email)
            nextResponse.headers.set('x-user-role', data.user.role)
            nextResponse.headers.set('x-user-first-name', data.user.firstName || '')
            nextResponse.headers.set('x-user-last-name', data.user.lastName || '')

            // Tenant context headers (optional, for multi-tenant portals)
            if (options.includeTenantContext && data.user.tenantId) {
                nextResponse.headers.set('x-tenant-id', data.user.tenantId)
                nextResponse.headers.set('x-tenant-name', data.tenantContext?.tenantName || '')
                nextResponse.headers.set('x-tenant-type', data.tenantContext?.tenantType || '')
                nextResponse.headers.set('x-deployment-model', data.tenantContext?.deploymentModel || '')
                nextResponse.headers.set('x-database-url', data.tenantContext?.databaseUrl || '')
            }

            return nextResponse

        } catch (error) {
            // Handle Next.js redirect errors (these should be re-thrown)
            if (error && typeof error === 'object' && 'digest' in error &&
                typeof error.digest === 'string' && error.digest.startsWith('NEXT_REDIRECT')) {
                throw error
            }

            console.error('[Proxy] Error validating auth gateway session:', error)
            console.error('[Proxy] Auth Gateway URL was:', ServiceURLs.authGateway.internal)
            console.error('[Proxy] Error details:', error instanceof Error ? error.message : String(error))
            
            const loginUrl = `${ServiceURLs.authGateway.public}/login?error=session_error`
            return NextResponse.redirect(new URL(loginUrl, request.url))
        }
    }
}

/**
 * Standard matcher config for Next.js proxy
 * 
 * Excludes:
 * - Static files (_next/static)
 * - Image optimization (_next/image)
 * - Favicon
 * - Image files (svg, png, jpg, jpeg, gif, webp)
 * 
 * Use this in your proxy.ts config export
 * 
 * @example
 * export const config = standardMatcher
 */
export const standardMatcher = {
    matcher: [
        '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'
    ]
}
