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
        if (session.targetPortal === 'super_admin') {
            // Super admin - update in management database
            const superAdmin = await managementDb.superAdmin.findUnique({
                where: { id: session.userId }
            })

            if (!superAdmin) {
                return NextResponse.json(
                    { success: false, error: 'User not found' },
                    { status: 404 }
                )
            }

            // Verify current password
            const isValid = await bcrypt.compare(currentPassword, superAdmin.password)
            if (!isValid) {
                return NextResponse.json(
                    { success: false, error: 'Current password is incorrect' },
                    { status: 401 }
                )
            }

            // Update password
            await managementDb.superAdmin.update({
                where: { id: session.userId },
                data: {
                    password: await bcrypt.hash(newPassword, 10),
                    passwordChangedAt: new Date()
                }
            })
        } else {
            // Regular user - update in application database
            if (!session.tenantId) {
                return NextResponse.json(
                    { success: false, error: 'Tenant not found' },
                    { status: 404 }
                )
            }

            const connection = await DatabaseIsolationService.getTenantDatabaseConnection(session.tenantId)
            const db = new ApplicationClient({
                datasources: { db: { url: connection.connectionString } }
            })

            try {
                const user = await db.user.findUnique({
                    where: { id: session.userId }
                })

                if (!user) {
                    return NextResponse.json(
                        { success: false, error: 'User not found' },
                        { status: 404 }
                    )
                }

                // Verify current password
                const isValid = await bcrypt.compare(currentPassword, user.password)
                if (!isValid) {
                    return NextResponse.json(
                        { success: false, error: 'Current password is incorrect' },
                        { status: 401 }
                    )
                }

                // Update password
                await db.user.update({
                    where: { id: session.userId },
                    data: {
                        password: await bcrypt.hash(newPassword, 10)
                    }
                })
            } finally {
                if (session.deploymentModel === 'isolated') {
                    await db.$disconnect()
                }
            }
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
