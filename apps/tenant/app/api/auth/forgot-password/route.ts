import { NextRequest, NextResponse } from 'next/server'
import { AuthIdentityService } from '@healthai/services'
import { successResponse, errorResponse, handleApiError } from '@/lib/api-utils'
import { z } from 'zod'
import crypto from 'crypto'

const forgotPasswordSchema = z.object({
    email: z.string().email('Invalid email address')
})

/**
 * POST /api/auth/forgot-password
 * Initiate password reset using auth_identities table
 * Requirements: 8.2
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        
        // Validate request body
        const validation = forgotPasswordSchema.safeParse(body)
        if (!validation.success) {
            return errorResponse(
                validation.error.issues[0].message,
                400,
                'VALIDATION_ERROR'
            )
        }

        const { email } = validation.data

        // Find the user's AuthIdentity in super admin database
        const identity = await AuthIdentityService.findIdentity(email)
        
        // Always return success to prevent email enumeration attacks
        // But only send email if identity exists and is for tenant portal
        if (identity && identity.portal === 'tenant' && identity.isActive) {
            // Generate secure reset token
            const resetToken = crypto.randomBytes(32).toString('hex')
            const expiresAt = new Date(Date.now() + 60 * 60 * 1000) // 1 hour

            // Store verification token in super admin database
            await AuthIdentityService.storeVerificationToken(
                email,
                resetToken,
                expiresAt,
                'RESET_PASSWORD',
                identity.tenantId || undefined
            )

            // Build reset link
            const baseUrl = process.env.NEXTAUTH_URL
            if (!baseUrl) {
                console.error('[PasswordReset] NEXTAUTH_URL not configured')
                return errorResponse('Server configuration error', 500, 'CONFIG_ERROR')
            }
            const resetLink = `${baseUrl}/reset-password?token=${resetToken}&email=${encodeURIComponent(email)}`

            // TODO: Send password reset email
            // This would integrate with the tenant notification service
            console.log(`[PasswordReset] Reset link generated for ${email}: ${resetLink}`)
            console.log(`[PasswordReset] Token expires at: ${expiresAt}`)
        } else {
            console.log(`[PasswordReset] No active tenant identity found for email: ${email}`)
        }

        // Always return success response to prevent email enumeration
        return successResponse({
            message: 'If an account with that email exists, a password reset link has been sent.'
        })

    } catch (error) {
        console.error('[PasswordReset] Error initiating password reset:', error)
        return handleApiError(error)
    }
}
