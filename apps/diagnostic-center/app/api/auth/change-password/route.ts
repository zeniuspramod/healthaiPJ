
import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import {
    CrossPortalSessionService,
    AuthIdentityService,
    UserService
} from '@healthai/services'
import { getDiagnosticTenantContext } from '@healthai/database'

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

        const { currentPassword, newPassword, confirmPassword } = await req.json()

        if (!currentPassword || !newPassword || !confirmPassword) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
        }

        if (newPassword !== confirmPassword) {
            return NextResponse.json({ error: 'New passwords do not match' }, { status: 400 })
        }

        // 1. Verify Current Password
        // Find Identity by Email first
        const identity = await AuthIdentityService.findIdentity(session.email)
        if (!identity) {
            return NextResponse.json({ error: 'Identity not found' }, { status: 404 })
        }

        const isValid = await AuthIdentityService.verifyPassword(identity, currentPassword)
        if (!isValid) {
            return NextResponse.json({ error: 'Incorrect current password' }, { status: 400 })
        }

        // 2. Hash New Password
        const passwordHash = await UserService.hashPassword(newPassword)

        // 3. Update Diagnostic DB (User table)
        try {
            const diagnosticDb = getDiagnosticTenantContext(session.tenantId)
            await diagnosticDb.user.update({
                where: { id: session.userId },
                data: { password: passwordHash }
            })
        } catch (dbError) {
            console.error('Failed to update Diagnostic DB password', dbError)
        }

        // 4. Update Central AuthIdentity (Management DB)
        await AuthIdentityService.updateIdentity(session.email, { passwordHash })

        // 5. Revoke sessions log
        console.log(`Password changed for user ${session.email}`)

        return NextResponse.json({ success: true })

    } catch (error) {
        console.error('Change password error', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
