import { NextRequest, NextResponse } from 'next/server'
import { AuthIdentityService } from '@healthai/services'
import { managementDb } from '@healthai/database' // Import DB for token lookup
import { z } from 'zod'
import jwt from 'jsonwebtoken'
import crypto from 'crypto' // Import crypto for hashing

const resetSchema = z.object({
    token: z.string().min(1, 'Token is required'),
    password: z.string().min(8, 'Password must be at least 8 characters')
})

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-do-not-use-in-prod'

export async function POST(req: NextRequest) {
    try {
        const body = await req.json()
        const validation = resetSchema.safeParse(body)

        if (!validation.success) {
            return NextResponse.json(
                { success: false, error: validation.error.errors[0].message },
                { status: 400 }
            )
        }

        const { token, password } = validation.data

        let email: string | null = null

        // 2a. Try JWT Verification
        let decoded: any
        try {
            decoded = jwt.verify(token, JWT_SECRET)
            if (decoded.purpose === 'reset_password' && decoded.email) {
                email = decoded.email
            }
        } catch (err) {
            // Not a JWT or invalid - proceed to check Opaque Token
        }

        // 2b. If not JWT, check Opaque Token (Admin Initiated)
        if (!email) {
            const tokenHash = crypto.createHash('sha256').update(token).digest('hex')

            const verificationRecord = await managementDb.verificationToken.findFirst({
                where: {
                    token: tokenHash,
                    type: 'RESET_PASSWORD',
                    expires: { gt: new Date() }
                }
            })

            if (verificationRecord) {
                email = verificationRecord.identifier

                // Optional: Validated token, we should probably invalidate it AFTER successful password reset
                // But we can store the ID to delete later
            }
        }

        if (!email) {
            return NextResponse.json(
                { success: false, error: 'Invalid or expired reset token' },
                { status: 400 }
            )
        }

        // 2. Identity Check
        const identity = await AuthIdentityService.findIdentity(email)
        if (!identity) {
            return NextResponse.json(
                { success: false, error: 'User not found' },
                { status: 404 }
            )
        }

        // 3. Update Password
        // Note: Password hashing happens inside createIdentity but NOT updateIdentity yet?
        // Wait, I implemented `updateIdentity` to take `Partial<AuthIdentity>`.
        // `AuthIdentity` model has `passwordHash`.
        // So I need to hash the password here first.
        // I need `bcryptjs` here. It is listed in package.json.

        const bcrypt = await import('bcryptjs')
        const passwordHash = await bcrypt.hash(password, 12)

        await AuthIdentityService.updateIdentity(email, {
            passwordHash,
            failedLoginAttempts: 0,
            lockedUntil: null
        })

        // 4. Invalidate Token (if it was opaque)
        // We hash again to find it to delete
        const tokenHash = crypto.createHash('sha256').update(token).digest('hex')
        try {
            await managementDb.verificationToken.deleteMany({
                where: {
                    token: tokenHash,
                    type: 'RESET_PASSWORD'
                }
            })
        } catch (e) {
            // Ignore if it wasn't there (JWT case)
        }

        console.log(`[Auth Gateway] Password Reset Successful for ${email}`)

        return NextResponse.json({
            success: true,
            message: 'Password successfully reset'
        })

    } catch (error: any) {
        console.error('[Auth Gateway] Reset Password Error:', error)
        return NextResponse.json(
            { success: false, error: 'An error occurred during password reset' },
            { status: 500 }
        )
    }
}
