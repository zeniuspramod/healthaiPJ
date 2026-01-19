
import { NextRequest, NextResponse } from 'next/server'
import { AuthIdentityService, CrossPortalSessionService } from '@healthai/services'

export async function GET(req: NextRequest) {
    try {
        const authToken = req.cookies.get('auth_token')?.value
        if (!authToken) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const session = await CrossPortalSessionService.validateSession(authToken)
        if (!session) {
            return NextResponse.json({ error: 'Invalid session' }, { status: 401 })
        }

        // Get user identity using service layer
        const user = await AuthIdentityService.findIdentity(session.email)

        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 })
        }

        return NextResponse.json({ enabled: user.mfaEnabled })

    } catch (error) {
        if (error instanceof Error) {
            return NextResponse.json({ error: error.message }, { status: 500 })
        }
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
