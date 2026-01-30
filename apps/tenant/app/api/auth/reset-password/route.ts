import { NextRequest, NextResponse } from 'next/server'
import { AuthIdentityService } from '@healthai/services'
import { managementDb } from '@healthai/services'
import { successResponse, errorResponse, handleApiError } from '@/lib/api-utils'
import { z } from 'zod'
import crypto from 'crypto'

// Password complexity validation schema (same as change-password)
const passwordSchema = z.string()
    .min(8, 'Password must be at least 8 characters long')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number')
    .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character')

const resetPasswordSchema = z.object({
    token: z.string().min(1, 'Reset token is required'),
    email: z.string().email('Invalid email address'),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Password confirmation is required')
}).refine((data) => data.newPassword === data.confirmPassword, {
    message: "New password and confirmation don't match",
    path: ["confirmPassword"]
})

/**
 * POST /api/auth/reset-password
 * Reset password using token validation from auth_identities
 * Requirements: 8.2
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        
        // Validate request body
        const validation = resetPasswordSchema.safeParse(body)
        if (!validation.success) {
            return errorResponse(
                validation.error.issues[0].message,
                400,
                'VALIDATION_ERROR'
            )
        }

        const { token, email, newPassword } = validation.data

        // Hash the token to match stored format
        const tokenHash = crypto.createHash('sha256').update(token).digest('hex')

        // Find and validate the reset token in super admin database
        const verificationToken = await managementDb.verificationToken.findFirst({
            where: {
                identifier: email,
                token: tokenHash,
                type: 'RESET_PASSWORD',
                expires: {
                    gt: new Date() // Token must not be expired
                }
            }
        })

        if (!verificationToken) {
            return errorResponse(
                'Invalid or expired reset token',
                400,
                'INVALID_TOKEN'
            )
        }

        // Find the user's AuthIdentity
        const identity = await AuthIdentityService.findIdentity(email)
        if (!identity || !identity.isActive || identity.portal !== 'tenant') {
            return errorResponse(
                'User account not found or inactive',
                404,
                'USER_NOT_FOUND'
            )
        }

        // Prevent setting the same password
        if (identity.passwordHash) {
            const isSamePassword = await AuthIdentityService.verifyPassword(identity, newPassword)
            if (isSamePassword) {
                return errorResponse(
                    'New password must be different from current password',
                    400,
                    'SAME_PASSWORD'
                )
            }
        }

        // Update password in AuthIdentity
        await AuthIdentityService.updatePassword(email, newPassword)

        // Delete the used verification token
        await managementDb.verificationToken.delete({
            where: {
                id: verificationToken.id
            }
        })

        console.log(`[PasswordReset] Password reset successfully for user: ${email}`)

        return successResponse({
            message: 'Password reset successfully'
        })

    } catch (error) {
        console.error('[PasswordReset] Error resetting password:', error)
        return handleApiError(error)
    }
}
