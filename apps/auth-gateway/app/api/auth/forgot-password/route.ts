import { NextRequest, NextResponse } from 'next/server'
import { AuthIdentityService, PlatformIntegrationService, RateLimiter } from '@healthai/services'
import { ServiceURLs } from '@healthai/config'
import { z } from 'zod'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'

// Rate limiter: 3 forgot-password requests per 5 minutes per IP
const forgotPasswordRateLimiter = new RateLimiter({
    maxRequests: 3,
    windowMs: 5 * 60 * 1000, // 5 minutes
})

const forgotPasswordSchema = z.object({
    email: z.string().email('Invalid email address')
})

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

        const rateLimit = forgotPasswordRateLimiter.check(ip)

        if (!rateLimit.allowed) {
            const resetIn = Math.ceil((rateLimit.resetAt - Date.now()) / 1000)
            console.log(`[Auth Gateway] Forgot password rate limit exceeded for IP: ${ip}`)

            return NextResponse.json(
                {
                    success: false,
                    error: `Too many password reset requests. Please try again in ${Math.ceil(resetIn / 60)} minutes.`
                },
                {
                    status: 429,
                    headers: {
                        'X-RateLimit-Limit': '3',
                        'X-RateLimit-Remaining': '0',
                        'X-RateLimit-Reset': rateLimit.resetAt.toString(),
                        'Retry-After': resetIn.toString(),
                    }
                }
            )
        }

        // Validate request body
        const body = await req.json()
        const validation = forgotPasswordSchema.safeParse(body)

        if (!validation.success) {
            return NextResponse.json(
                { success: false, error: validation.error.errors[0].message },
                { status: 400 }
            )
        }

        const { email } = validation.data

        // 1. Find Identity
        const identity = await AuthIdentityService.findIdentity(email)

        // Always return success to prevent email enumeration
        if (!identity) {
            // Fake delay to mimic processing
            await new Promise(resolve => setTimeout(resolve, 500))
            return NextResponse.json({ success: true, message: 'If an account exists, a reset link has been sent.' })
        }

        // 2. Generate Reset Token
        const token = jwt.sign(
            {
                email: identity.email,
                purpose: 'reset_password'
            },
            JWT_SECRET,
            { expiresIn: '1h' }
        )

        // 3. Send Email via Platform Integration
        const resetLink = `${ServiceURLs.authGateway.public}/reset-password?token=${token}`

        try {
            await PlatformIntegrationService.sendEmail({
                to: email,
                subject: 'Reset Your Password - HealthAI Platform',
                html: `
                    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
                        <h2 style="color: #1E3A5F;">Password Reset Request</h2>
                        <p>We received a request to reset the password for your HealthAI account.</p>
                        <p>Click the button below to reset your password. This link is valid for 1 hour.</p>
                        <div style="margin: 24px 0;">
                            <a href="${resetLink}" style="background-color: #FF6B35; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Reset Password</a>
                        </div>
                        <p style="color: #666; font-size: 14px;">If you didn't request this, you can safely ignore this email.</p>
                        <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
                        <p style="color: #999; font-size: 12px;">HealthAI Platform Authorization Gateway</p>
                    </div>
                `,
                text: `Reset your HealthAI password: ${resetLink}`
            })
            console.log(`[Auth Gateway] Password reset email sent to ${email}`)
        } catch (emailError) {
            console.error('[Auth Gateway] Failed to send reset email:', emailError)
            // Continue to return success to prevent enumeration, but log the error
        }

        return NextResponse.json({
            success: true,
            message: 'If an account exists, a reset link has been sent.'
        })

    } catch (error: any) {
        console.error('[Auth Gateway] Forgot Password Error:', error)
        return NextResponse.json(
            { success: false, error: 'An error occurred. Please try again.' },
            { status: 500 }
        )
    }
}
