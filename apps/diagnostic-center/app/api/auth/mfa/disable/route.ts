
import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { managementDb } from '@healthai/database'
import { CrossPortalSessionService } from '@healthai/services'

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

        // Disable MFA in AuthIdentity
        await managementDb.authIdentity.update({
            where: { email: session.email },
            data: {
                mfaEnabled: false,
                mfaSecret: null,
                mfaMethod: null,
                backupCodes: null // Clear backup codes if any
            }
        })

        return NextResponse.json({ success: true })

    } catch (error) {
        console.error('MFA disable error', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
