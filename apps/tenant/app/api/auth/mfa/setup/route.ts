import { NextRequest, NextResponse } from 'next/server'
import { AuthIdentityService, MfaService } from '@healthai/services'
import { getCurrentUser } from '@/auth'
import { successResponse, errorResponse, handleApiError } from '@/lib/api-utils'

/**
 * POST /api/auth/mfa/setup
 * Setup MFA for the current user using AuthIdentity
 * Requirements: 4.5, 8.5
 */
export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user) {
            return errorResponse('Unauthorized', 401, 'UNAUTHORIZED')
        }

        // Find the user's AuthIdentity
        const identity = await AuthIdentityService.findIdentity(user.email!)
        if (!identity || !identity.isActive) {
            return errorResponse('User identity not found', 404, 'IDENTITY_NOT_FOUND')
        }

        // Check if MFA is already enabled
        if (identity.mfaEnabled) {
            return errorResponse('MFA is already enabled for this user', 400, 'MFA_ALREADY_ENABLED')
        }

        // Generate MFA secret
        const secret = MfaService.generateSecret(user.email!)
        
        // Generate QR code for setup
        const qrCodeDataUrl = await MfaService.generateQrCode(
            user.email!,
            secret,
            'HealthAI Tenant Portal'
        )

        // Store the secret temporarily (not enabled yet)
        await AuthIdentityService.storeMfaSecret(user.email!, secret, false)

        return successResponse({
            qrCode: qrCodeDataUrl,
            secret: secret, // For manual entry if QR code doesn't work
            message: 'MFA setup initiated. Please verify with your authenticator app.'
        })

    } catch (error) {
        console.error('[MFA Setup] Error setting up MFA:', error)
        return handleApiError(error)
    }
}
