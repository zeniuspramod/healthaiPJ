
import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { managementDb } from '@healthai/database'
import { CrossPortalSessionService } from '@healthai/services'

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

        const user = await managementDb.authIdentity.findUnique({
            where: {
                email: session.email
            },
            select: {
                mfaEnabled: true
            }
        })

        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 })
        }

        return NextResponse.json({ enabled: user.mfaEnabled })

    } catch (error) {
        console.error('MFA status error', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
