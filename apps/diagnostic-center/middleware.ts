import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl

    // Public routes
    const publicRoutes = ['/auth/callback', '/api/auth/callback', '/login', '/api/voice/']
    if (publicRoutes.some(route => pathname.startsWith(route))) {
        return NextResponse.next()
    }

    // Validate auth_token
    const authToken = request.cookies.get('auth_token')
    if (!authToken) {
        const authGatewayUrl = process.env.NEXT_PUBLIC_AUTH_GATEWAY_URL || 'http://localhost:3004'
        return NextResponse.redirect(new URL(`${authGatewayUrl}/login`, request.url))
    }

    // Validate with Auth Gateway
    try {
        const authGatewayUrl = process.env.AUTH_GATEWAY_URL || 'http://localhost:3004'
        const response = await fetch(`${authGatewayUrl}/api/internal/validate`, {
            headers: { 'Cookie': `auth_token=${authToken.value}` },
            cache: 'no-store'
        })

        if (!response.ok) {
            const publicAuthGatewayUrl = process.env.NEXT_PUBLIC_AUTH_GATEWAY_URL || 'http://localhost:3004'
            return NextResponse.redirect(new URL(`${publicAuthGatewayUrl}/login`, request.url))
        }

        const data = await response.json()

        // Pass user info AND tenant context via headers
        // Tenant context is critical for database routing (shared vs isolated)
        const nextResponse = NextResponse.next()

        // User info
        nextResponse.headers.set('x-user-id', data.user.id)
        nextResponse.headers.set('x-user-email', data.user.email)
        nextResponse.headers.set('x-user-role', data.user.role)
        nextResponse.headers.set('x-user-first-name', data.user.firstName || '')
        nextResponse.headers.set('x-user-last-name', data.user.lastName || '')
        nextResponse.headers.set('x-tenant-id', data.user.tenantId || '')
        nextResponse.headers.set('x-tenant-name', data.tenantContext?.tenantName || '')

        // Tenant context for database routing
        nextResponse.headers.set('x-tenant-type', data.tenantContext?.tenantType || '')
        nextResponse.headers.set('x-deployment-model', data.tenantContext?.deploymentModel || '')
        nextResponse.headers.set('x-database-url', data.tenantContext?.databaseUrl || '')

        return nextResponse
    } catch (error) {
        console.error('[Middleware] Error:', error)
        const publicAuthGatewayUrl = process.env.NEXT_PUBLIC_AUTH_GATEWAY_URL || 'http://localhost:3004'
        return NextResponse.redirect(new URL(`${publicAuthGatewayUrl}/login?error=session_error`, request.url))
    }
}

export const config = {
    matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
