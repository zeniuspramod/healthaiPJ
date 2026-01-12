import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

/**
 * Proxy for Super Admin Portal (Next.js 16 compatible)
 * Validates Auth Gateway sessions
 */
export default async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl

    // Public routes that don't require authentication
    const publicRoutes = ['/auth/callback', '/api/auth/callback', '/login']
    const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route))

    if (isPublicRoute) {
        return NextResponse.next()
    }

    // Validate auth_token cookie
    const authToken = request.cookies.get('auth_token')

    if (!authToken) {
        // No auth token, redirect to auth gateway login
        const authGatewayUrl = process.env.NEXT_PUBLIC_AUTH_GATEWAY_URL || 'http://localhost:3004'
        return NextResponse.redirect(new URL(`${authGatewayUrl}/login`, request.url))
    }

    // Validate session with auth gateway
    try {
        const authGatewayUrl = process.env.AUTH_GATEWAY_URL || 'http://localhost:3004'
        const response = await fetch(`${authGatewayUrl}/api/internal/validate`, {
            headers: {
                'Cookie': `auth_token=${authToken.value}`
            },
            cache: 'no-store'
        })

        if (!response.ok) {
            // Invalid session, redirect to auth gateway login
            const publicAuthGatewayUrl = process.env.NEXT_PUBLIC_AUTH_GATEWAY_URL || 'http://localhost:3004'
            return NextResponse.redirect(new URL(`${publicAuthGatewayUrl}/login`, request.url))
        }

        const data = await response.json()

        // Verify this is a super admin
        if (data.user.role !== 'super_admin') {
            const publicAuthGatewayUrl = process.env.NEXT_PUBLIC_AUTH_GATEWAY_URL || 'http://localhost:3004'
            return NextResponse.redirect(new URL(`${publicAuthGatewayUrl}/login?error=unauthorized`, request.url))
        }

        // Session is valid, add user info to headers for downstream use
        const nextResponse = NextResponse.next()
        nextResponse.headers.set('x-user-id', data.user.id)
        nextResponse.headers.set('x-user-email', data.user.email)
        nextResponse.headers.set('x-user-role', data.user.role)
        nextResponse.headers.set('x-user-first-name', data.user.firstName || '')
        nextResponse.headers.set('x-user-last-name', data.user.lastName || '')

        return nextResponse
    } catch (error) {
        // Next.js redirect() throws a special error - we need to re-throw it
        if (error && typeof error === 'object' && 'digest' in error &&
            typeof error.digest === 'string' && error.digest.startsWith('NEXT_REDIRECT')) {
            throw error
        }

        console.error('[Proxy] Error validating auth gateway session:', error)
        const publicAuthGatewayUrl = process.env.NEXT_PUBLIC_AUTH_GATEWAY_URL || 'http://localhost:3004'
        return NextResponse.redirect(new URL(`${publicAuthGatewayUrl}/login?error=session_error`, request.url))
    }
}

export const config = {
    matcher: [
        /*
         * Match all request paths except:
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         * - public folder
         */
        '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    ],
}