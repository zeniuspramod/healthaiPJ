import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { AuthIdentityService } from '@healthai/services'
import { successResponse, errorResponse, handleApiError } from '@/lib/api-utils'
import { z } from 'zod'

// Password complexity validation schema
const passwordSchema = z.string()
    .min(8, 'Password must be at least 8 characters long')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number')
    .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character')

const changePasswordSchema = z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Password confirmation is required')
}).refine((data) => data.newPassword === data.confirmPassword, {
    message: "New password and confirmation don't match",
    path: ["confirmPassword"]
})

/**
 * POST /api/users/change-password
 * Change user password using AuthIdentityService
 * Requirements: 8.1, 8.3
 */
export async function POST(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user?.email) {
            return errorResponse('Unauthorized', 401, 'UNAUTHORIZED')
        }

        const body = await request.json()
        
        // Validate request body
        const validation = changePasswordSchema.safeParse(body)
        if (!validation.success) {
            return errorResponse(
                validation.error.issues[0].message,
                400,
                'VALIDATION_ERROR'
            )
        }

        const { currentPassword, newPassword } = validation.data

        // Find the user's AuthIdentity
        const identity = await AuthIdentityService.findIdentity(session.user.email)
        if (!identity) {
            return errorResponse('User identity not found', 404, 'IDENTITY_NOT_FOUND')
        }

        // Verify current password
        const isCurrentPasswordValid = await AuthIdentityService.verifyPassword(identity, currentPassword)
        if (!isCurrentPasswordValid) {
            return errorResponse('Current password is incorrect', 400, 'INVALID_CURRENT_PASSWORD')
        }

        // Prevent setting the same password
        const isSamePassword = await AuthIdentityService.verifyPassword(identity, newPassword)
        if (isSamePassword) {
            return errorResponse('New password must be different from current password', 400, 'SAME_PASSWORD')
        }

        // Update password in AuthIdentity
        await AuthIdentityService.updatePassword(session.user.email, newPassword)

        console.log(`[PasswordChange] Password updated successfully for user: ${session.user.email}`)

        return successResponse({
            message: 'Password changed successfully'
        })

    } catch (error) {
        console.error('[PasswordChange] Error changing password:', error)
        return handleApiError(error)
    }
}
