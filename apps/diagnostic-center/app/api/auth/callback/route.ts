
import { NextRequest, NextResponse } from 'next/server'
import { CrossPortalSessionService } from '@healthai/services'
import { ServiceURLs } from '@healthai/config'

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams
    const code = searchParams.get('code')

    const authGatewayUrl = ServiceURLs.authGateway.public

    if (!code) {
        return NextResponse.redirect(new URL(`${authGatewayUrl}/login?error=missing_code`, request.url))
    }

    try {
        // Exchange code for session token
        const sessionToken = await CrossPortalSessionService.exchangeCodeForSession(code)

        if (!sessionToken) {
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
        return NextResponse.redirect(new URL(`${authGatewayUrl}/login?error=server_error`, request.url))
    }
}
