import { NextRequest, NextResponse } from 'next/server'
import { AuthIdentityService, VerificationTokenService, RateLimiter } from '@healthai/services'
import { z } from 'zod'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'

// Rate limiter: 5 reset-password attempts per minute per IP
const resetPasswordRateLimiter = new RateLimiter({
    maxRequests: 5,
    windowMs: 60 * 1000, // 1 minute
})

const resetPasswordSchema = z.object({
    token: z.string(),
    password: z.string().min(8)
})

// JWT_SECRET is required for password reset token verification
const JWT_SECRET = process.env.JWT_SECRET as string
if (!JWT_SECRET) {
    throw new Error(
        '❌ JWT_SECRET environment variable is required for password reset functionality.\n' +
        'Add it to your .env file with a secure random value.\n' +
        'Example: JWT_SECRET=your-secure-random-secret-here'
    )
}

export async function POST(req: NextRequest) {
    try {
        // Rate limiting check
        const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim()
            || req.headers.get('x-real-ip')
            || 'unknown'

        const rateLimit = resetPasswordRateLimiter.check(ip)

        if (!rateLimit.allowed) {
            const resetIn = Math.ceil((rateLimit.resetAt - Date.now()) / 1000)
            console.log(`[Auth Gateway] Reset password rate limit exceeded for IP: ${ip}`)

            return NextResponse.json(
                {
                    success: false,
                    error: `Too many password reset attempts. Please try again in ${resetIn} seconds.`
                },
                {
                    status: 429,
                    headers: {
                        'X-RateLimit-Limit': '5',
                        'X-RateLimit-Remaining': '0',
                        'X-RateLimit-Reset': rateLimit.resetAt.toString(),
                        'Retry-After': resetIn.toString(),
                    }
                }
            )
        }

        // Validate request body
        const body = await req.json()
        const validation = resetPasswordSchema.safeParse(body)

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

            const verificationRecord = await VerificationTokenService.findValidToken(
                tokenHash,
                undefined,
                'RESET_PASSWORD'
            )

            if (verificationRecord) {
                email = verificationRecord.identifier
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
        const tokenHash = crypto.createHash('sha256').update(token).digest('hex')
        try {
            await VerificationTokenService.invalidateToken(tokenHash, 'RESET_PASSWORD')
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
