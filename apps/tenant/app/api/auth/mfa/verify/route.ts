import { NextRequest, NextResponse } from 'next/server'
import { AuthIdentityService, MfaService } from '@healthai/services'
import { getCurrentUser } from '@/auth'
import { successResponse, errorResponse, handleApiError } from '@/lib/api-utils'
import { z } from 'zod'

const verifyMfaSchema = z.object({
    token: z.string().length(6, 'MFA token must be 6 digits'),
    action: z.enum(['enable', 'verify']).default('verify')
})

/**
 * POST /api/auth/mfa/verify
 * Verify MFA token and optionally enable MFA
 * Requirements: 4.5, 8.5
 */
export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user) {
            return errorResponse('Unauthorized', 401, 'UNAUTHORIZED')
        }

        const body = await request.json()
        const validation = verifyMfaSchema.safeParse(body)
        if (!validation.success) {
            return errorResponse(
                validation.error.issues[0].message,
                400,
                'VALIDATION_ERROR'
            )
        }

        const { token, action } = validation.data

        // Find the user's AuthIdentity
        const identity = await AuthIdentityService.findIdentity(user.email!)
        if (!identity || !identity.isActive) {
            return errorResponse('User identity not found', 404, 'IDENTITY_NOT_FOUND')
        }

        // Get MFA secret
        const mfaSecret = await AuthIdentityService.getMfaSecret(user.email!)
        if (!mfaSecret) {
            return errorResponse('MFA not set up for this user', 400, 'MFA_NOT_SETUP')
        }

        // Verify the token
        const isValidToken = MfaService.verifyToken(token, mfaSecret)
        if (!isValidToken) {
            return errorResponse('Invalid MFA token', 400, 'INVALID_MFA_TOKEN')
        }

        // If action is 'enable', enable MFA for the user
        if (action === 'enable') {
            await AuthIdentityService.enableMfa(user.email!)
            
            // Generate backup codes
            const backupCodes = MfaService.generateBackupCodes()
            await AuthIdentityService.storeBackupCodes(user.email!, backupCodes)

            return successResponse({
                message: 'MFA enabled successfully',
                backupCodes: backupCodes,
                warning: 'Please save these backup codes in a secure location. They can be used to access your account if you lose your authenticator device.'
            })
        }

        // Just verification
        return successResponse({
            message: 'MFA token verified successfully'
        })

    } catch (error) {
        console.error('[MFA Verify] Error verifying MFA:', error)
        return handleApiError(error)
    }
}
