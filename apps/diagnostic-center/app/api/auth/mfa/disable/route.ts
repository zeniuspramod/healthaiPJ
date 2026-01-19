
import { NextRequest, NextResponse } from 'next/server'
import { AuthIdentityService, CrossPortalSessionService } from '@healthai/services'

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

        // Disable MFA in AuthIdentity using service layer
        await AuthIdentityService.disableMfa(session.email)

        return NextResponse.json({ success: true })

    } catch (error) {
        if (error instanceof Error) {
            return NextResponse.json({ error: error.message }, { status: 500 })
        }
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
