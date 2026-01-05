
import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { MfaService, CrossPortalSessionService } from '@healthai/services'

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

        const secret = MfaService.generateSecret(session.email)
        const qrCode = await MfaService.generateQrCode(session.email, secret)

        // Note: We do NOT save the secret to the DB yet. 
        // We only save it after the user verifies it in the /enable endpoint.
        // The client must send this secret back for verification.

        return NextResponse.json({ secret, qrCode })

    } catch (error) {
        console.error('MFA setup error', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
