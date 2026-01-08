import { NextRequest, NextResponse } from 'next/server'
import { CrossPortalSessionService } from '@healthai/services'
import { managementDb, ApplicationClient } from '@healthai/database'
import { DatabaseIsolationService } from '@healthai/services'
import bcrypt from 'bcryptjs'
import { z } from 'zod'

const changePasswordSchema = z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters')
})

export async function POST(req: NextRequest) {
    try {
        // 1. Get session token
        const token = req.cookies.get('auth_token')?.value

        if (!token) {
            return NextResponse.json(
                { success: false, error: 'Not authenticated' },
                { status: 401 }
            )
        }

        // 2. Validate session
        const session = await CrossPortalSessionService.validateSession(token)

        // 3. Validate request body
        const body = await req.json()
        const validation = changePasswordSchema.safeParse(body)

        if (!validation.success) {
            return NextResponse.json(
                { success: false, error: validation.error.errors[0].message },
                { status: 400 }
            )
        }

        const { currentPassword, newPassword } = validation.data

        // 4. Verify current password and update
        // 4. Verify current password and update
        // All users (including Super Admin) now use AuthIdentity for password storage
        const authIdentity = await managementDb.authIdentity.findUnique({
            where: { email: session.email }
        })

        if (!authIdentity || !authIdentity.passwordHash) {
            return NextResponse.json(
                { success: false, error: 'User identity not found' },
                { status: 404 }
            )
        }

        // Verify current password
        const isValid = await bcrypt.compare(currentPassword, authIdentity.passwordHash)
        if (!isValid) {
            return NextResponse.json(
                { success: false, error: 'Current password is incorrect' },
                { status: 401 }
            )
        }

        // Update password in AuthIdentity
        const hashedPassword = await bcrypt.hash(newPassword, 10)

        await managementDb.authIdentity.update({
            where: { email: session.email },
            data: {
                passwordHash: hashedPassword,
                // If it's a super admin, we might want to update passwordChangedAt on the profile too
                // but strictly speaking AuthIdentity is the source of truth for the password itself
            }
        })

        // Optional: Update metadata on specific profile tables if needed
        if (session.targetPortal === 'super_admin') {
            await managementDb.superAdmin.update({
                where: { id: session.userId },
                data: { passwordChangedAt: new Date() }
            })
        }

        // 5. Revoke all user sessions (force re-login)
        await CrossPortalSessionService.revokeAllUserSessions(session.userId)

        console.log(`[Auth Gateway] Password changed for user: ${session.email}`)

        return NextResponse.json({ success: true })
    } catch (error: any) {
        console.error('[Auth Gateway] Change password error:', error)

        return NextResponse.json(
            { success: false, error: 'An error occurred. Please try again.' },
            { status: 500 }
        )
    }
}
