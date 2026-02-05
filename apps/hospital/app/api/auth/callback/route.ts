import { NextRequest, NextResponse } from 'next/server'
import { CrossPortalSessionService } from '@healthai/services'
import { ServiceURLs } from '@healthai/config'

/**
 * GET /api/auth/callback
 * 
 * Handles the authentication callback from the auth gateway.
 * Exchanges the authorization code for a session token and sets the auth cookie.
 */
export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams
    const code = searchParams.get('code')

    const authGatewayUrl = ServiceURLs.authGateway.public

    if (!code) {
        console.error('[Hospital Auth Callback] Missing authorization code')
        return NextResponse.redirect(new URL(`${authGatewayUrl}/login?error=missing_code`, request.url))
    }

    try {
        // Exchange code for session token
        const sessionToken = await CrossPortalSessionService.exchangeCodeForSession(code)

        if (!sessionToken) {
            console.error('[Hospital Auth Callback] Invalid or expired authorization code')
            return NextResponse.redirect(new URL(`${authGatewayUrl}/login?error=invalid_code`, request.url))
        }

        console.log('[Hospital Auth Callback] Successfully exchanged code for session token')

        // Create response with redirect to dashboard
        const response = NextResponse.redirect(new URL('/dashboard', request.url))

        // Set HTTP-only cookie for security
        response.cookies.set('auth_token', sessionToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 7, // 7 days
            path: '/',
        })

        return response
    } catch (error) {
        console.error('[Hospital Auth Callback] Error exchanging code:', error)
        return NextResponse.redirect(new URL(`${authGatewayUrl}/login?error=server_error`, request.url))
    }
}
