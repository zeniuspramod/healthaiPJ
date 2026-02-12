import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

/**
 * Next.js Middleware for Super Admin Portal
 * 
 * Validates auth_token cookie and protects routes
 * Sets user headers for downstream API routes
 */
export async function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl

    // Public routes that don't require authentication
    const publicPaths = ['/login', '/api/auth/callback']
    const isPublicPath = publicPaths.some(path => pathname.startsWith(path))

    if (isPublicPath) {
        return NextResponse.next()
    }

    // Get auth token from cookie
    const authToken = request.cookies.get('auth_token')?.value

    if (!authToken) {
        console.log('[Middleware] No auth_token cookie found, redirecting to login')
        const authGatewayUrl = process.env.NEXT_PUBLIC_AUTH_GATEWAY_URL || 'http://localhost:3004'
        return NextResponse.redirect(new URL(`${authGatewayUrl}/login`, request.url))
    }

    try {
        // Validate token with Auth Gateway
        const authGatewayUrl = process.env.NEXT_PUBLIC_AUTH_GATEWAY_URL || 'http://localhost:3004'
        const validateUrl = `${authGatewayUrl}/api/auth/validate`

        console.log('[Middleware] Validating token with:', validateUrl)

        const response = await fetch(validateUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Cookie': `auth_token=${authToken}`,
            },
            body: JSON.stringify({ token: authToken }),
        })

        if (!response.ok) {
            console.log('[Middleware] Token validation failed:', response.status)
            const authGatewayUrl = process.env.NEXT_PUBLIC_AUTH_GATEWAY_URL || 'http://localhost:3004'
            return NextResponse.redirect(new URL(`${authGatewayUrl}/login?error=invalid_session`, request.url))
        }

        const data = await response.json()
        console.log('[Middleware] Token validated successfully for user:', data.user?.email)

        // Create response and set user headers
        const requestHeaders = new Headers(request.headers)
        requestHeaders.set('x-user-id', data.user.id)
        requestHeaders.set('x-user-email', data.user.email)
        requestHeaders.set('x-user-role', data.user.role || 'super_admin')
        requestHeaders.set('x-user-first-name', data.user.firstName || '')
        requestHeaders.set('x-user-last-name', data.user.lastName || '')

        return NextResponse.next({
            request: {
                headers: requestHeaders,
            },
        })
    } catch (error) {
        console.error('[Middleware] Error validating token:', error)
        const authGatewayUrl = process.env.NEXT_PUBLIC_AUTH_GATEWAY_URL || 'http://localhost:3004'
        return NextResponse.redirect(new URL(`${authGatewayUrl}/login?error=server_error`, request.url))
    }
}

export const config = {
    matcher: [
        /*
         * Match all request paths except:
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         * - public files (public folder)
         */
        '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    ],
}
