
import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { CrossPortalSessionService } from '@healthai/services'

export async function GET(req: NextRequest) {
    const searchParams = req.nextUrl.searchParams
    const token = searchParams.get('token')

    if (!token) {
        return NextResponse.redirect(new URL('/login?error=missing_token', req.url))
    }

    try {
        console.log(`[Diagnostic Callback] Processing token: ${token.substring(0, 10)}...`)

        // Exchange token for session cookie
        // 1. Validate token with Redis/DB via shared service
        // Note: validateSession throws if invalid
        const sessionData = await CrossPortalSessionService.validateSession(token)

        if (!sessionData) {
            console.error('[Diagnostic Callback] Invalid or expired token')
            return NextResponse.redirect(new URL('/login?error=invalid_token', req.url))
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
