import { NextRequest, NextResponse } from 'next/server'
import { AuthIdentityService } from '@healthai/services'
import { z } from 'zod'
import jwt from 'jsonwebtoken'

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

        // 1. Verify Token
        let decoded: any
        try {
            decoded = jwt.verify(token, JWT_SECRET)
        } catch (err) {
            return NextResponse.json(
                { success: false, error: 'Invalid or expired reset token' },
                { status: 400 }
            )
        }

        if (decoded.purpose !== 'reset_password' || !decoded.email) {
            return NextResponse.json(
                { success: false, error: 'Invalid token purpose' },
                { status: 400 }
            )
        }

        const email = decoded.email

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
            // Optionally, reset MFA or failed attempts? 
            failedLoginAttempts: 0,
            lockedUntil: null
        })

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
