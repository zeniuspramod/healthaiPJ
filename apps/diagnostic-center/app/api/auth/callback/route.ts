
import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { CrossPortalSessionService } from '@healthai/services'

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams
    const code = searchParams.get('code')

    const authGatewayUrl = process.env.NEXT_PUBLIC_AUTH_GATEWAY_URL || 'http://localhost:3004'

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

        console.log(`[Diagnostic Callback] Token valid. data:`, sessionData)

        // 2. Set session cookie
        const cookieStore = await cookies()
        cookieStore.set('auth_token', sessionData.sessionToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/',
            expires: new Date(sessionData.expiresAt)
        })

        console.log('[Diagnostic Callback] Session cookie set. Redirecting to dashboard.')

        // 3. Redirect to dashboard
        return NextResponse.redirect(new URL('/dashboard', req.url))

    } catch (error) {
        console.error('[Diagnostic Callback] Error processing callback:', error)
        return NextResponse.redirect(new URL('/login?error=callback_failed', req.url))
    }
}
