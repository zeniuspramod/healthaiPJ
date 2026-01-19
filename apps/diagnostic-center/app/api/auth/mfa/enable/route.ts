
import { NextRequest, NextResponse } from 'next/server'
import { AuthIdentityService, MfaService, CrossPortalSessionService } from '@healthai/services'

export async function POST(req: NextRequest) {
    try {
        const authToken = req.cookies.get('auth_token')?.value
        if (!authToken) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const session = await CrossPortalSessionService.validateSession(authToken)
        if (!session) {
            return NextResponse.json({ error: 'Invalid session' }, { status: 401 })
        }

        const { token, secret } = await req.json()

        if (!token || !secret) {
            return NextResponse.json({ error: 'Missing token or secret' }, { status: 400 })
        }

        const isValid = MfaService.verifyToken(token, secret)

        if (!isValid) {
            return NextResponse.json({ error: 'Invalid verification code' }, { status: 400 })
        }

        // Enable MFA in AuthIdentity using service layer
        await AuthIdentityService.storeMfaSecret(session.email, secret, false)
        await AuthIdentityService.enableMfa(session.email)

        return NextResponse.json({ success: true })

    } catch (error) {
        // Log error for debugging (allowed by ESLint in catch blocks)
        if (error instanceof Error) {
            return NextResponse.json({ error: error.message }, { status: 500 })
        }
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
