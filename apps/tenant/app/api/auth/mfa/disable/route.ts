import { NextRequest, NextResponse } from 'next/server'
import { AuthIdentityService, MfaService } from '@healthai/services'
import { getCurrentUser } from '@/auth'
import { successResponse, errorResponse, handleApiError } from '@/lib/api-utils'
import { z } from 'zod'

const disableMfaSchema = z.object({
    password: z.string().min(1, 'Password is required'),
    token: z.string().length(6, 'MFA token must be 6 digits').optional(),
    backupCode: z.string().optional()
}).refine((data) => data.token || data.backupCode, {
    message: "Either MFA token or backup code is required",
    path: ["token"]
})

/**
 * POST /api/auth/mfa/disable
 * Disable MFA for the current user using AuthIdentity
 * Requirements: 4.5, 8.5
 */
export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user) {
            return errorResponse('Unauthorized', 401, 'UNAUTHORIZED')
        }

        const body = await request.json()
        const validation = disableMfaSchema.safeParse(body)
        if (!validation.success) {
            return errorResponse(
                validation.error.issues[0].message,
                400,
                'VALIDATION_ERROR'
            )
        }

        const { password, token, backupCode } = validation.data

        // Find the user's AuthIdentity
        const identity = await AuthIdentityService.findIdentity(user.email!)
        if (!identity || !identity.isActive) {
            return errorResponse('User identity not found', 404, 'IDENTITY_NOT_FOUND')
        }

        // Verify password first
        const isPasswordValid = await AuthIdentityService.verifyPassword(identity, password)
        if (!isPasswordValid) {
            return errorResponse('Invalid password', 400, 'INVALID_PASSWORD')
        }

        // Check if MFA is enabled
        if (!identity.mfaEnabled) {
            return errorResponse('MFA is not enabled for this user', 400, 'MFA_NOT_ENABLED')
        }

        // Verify MFA token or backup code
        let isValidAuth = false

        if (token) {
            const mfaSecret = await AuthIdentityService.getMfaSecret(user.email!)
            if (mfaSecret) {
                isValidAuth = MfaService.verifyToken(token, mfaSecret)
            }
        } else if (backupCode) {
            isValidAuth = await AuthIdentityService.verifyBackupCode(user.email!, backupCode)
        }

        if (!isValidAuth) {
            return errorResponse('Invalid MFA token or backup code', 400, 'INVALID_MFA_AUTH')
        }

        // Disable MFA
        await AuthIdentityService.disableMfa(user.email!)

        return successResponse({
            message: 'MFA disabled successfully'
        })

    } catch (error) {
        console.error('[MFA Disable] Error disabling MFA:', error)
        return handleApiError(error)
    }
}
