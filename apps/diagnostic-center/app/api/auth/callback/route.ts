
import { NextRequest, NextResponse } from 'next/server'
import { CrossPortalSessionService } from '@healthai/services'
import { ServiceURLs } from '@healthai/config'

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

    const authGatewayUrl = ServiceURLs.authGateway.public

    if (!code) {
        console.error('[Auth Callback] Missing authorization code')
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
        // Use the app's public URL from environment, fallback to request origin
        const appUrl = process.env.NEXT_PUBLIC_DIAGNOSTIC_URL || request.headers.get('origin') || request.url
        const response = NextResponse.redirect(new URL('/dashboard', appUrl))

        // Set cookie
        response.cookies.set('auth_token', sessionToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 7, // 7 days
            path: '/',
        })

        console.log('[Auth Callback] Successfully authenticated user')
        return response
    } catch (error) {
        console.error('[Auth Callback] Error exchanging code:', error)
        return NextResponse.redirect(new URL(`${authGatewayUrl}/login?error=server_error`, request.url))
    }
}
