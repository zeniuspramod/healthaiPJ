import { NextRequest, NextResponse } from 'next/server'
import { CrossPortalSessionService } from '@healthai/services'

/**
 * GET /api/auth/callback
 * 
 * Description: OAuth callback handler for cross-portal authentication
 * Exchanges authorization code for session token and sets auth cookie
 * 
 * Authentication: Public (validates code)
 * 
 * Query Parameters:
 * - code: Authorization code from auth gateway
 * 
 * Response:
 * - 302: Redirect to dashboard on success
 * - 302: Redirect to login with error on failure
 */
export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams
    const code = searchParams.get('code')

    const authGatewayUrl = process.env.NEXT_PUBLIC_AUTH_GATEWAY_URL

    if (!authGatewayUrl) {
        console.error('[Auth Callback] NEXT_PUBLIC_AUTH_GATEWAY_URL not configured')
        return NextResponse.json({ error: 'Auth gateway not configured' }, { status: 500 })
    }

    if (!code) {
        return NextResponse.redirect(new URL(`${authGatewayUrl}/login?error=missing_code`, request.url))
    }

    try {
        // Exchange code for session token
        const sessionToken = await CrossPortalSessionService.exchangeCodeForSession(code)

        if (!sessionToken) {
            console.error('[Auth Callback] Invalid or expired exchange code')
            return NextResponse.redirect(new URL(`${authGatewayUrl}/login?error=invalid_code`, request.url))
        }

        // Create response with redirect
        const response = NextResponse.redirect(new URL('/dashboard', request.url))

        // Set cookie
        response.cookies.set('auth_token', sessionToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 7, // 7 days
            path: '/',
        })

        return response
    } catch (error) {
        console.error('[Auth Callback] Error exchanging code:', error)
        return NextResponse.redirect(new URL(`${authGatewayUrl}/login?error=server_error`, request.url))
    }
}
