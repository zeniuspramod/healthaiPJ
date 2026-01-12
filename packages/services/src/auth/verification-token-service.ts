import { managementDb } from '@healthai/database'

/**
 * Verification Token Service
 * 
 * Handles verification token operations for:
 * - Account activation
 * - Password reset
 * - Email verification
 * 
 * Follows ADR-001: Service Layer Pattern
 */
export class VerificationTokenService {
    /**
     * Find a valid verification token
     * 
     * @param tokenHash - SHA256 hash of the token
     * @param identifier - Email or other identifier (optional)
     * @param type - Token type (e.g., 'RESET_PASSWORD', 'ACTIVATE_ACCOUNT')
     * @returns Verification token record or null
     */
    static async findValidToken(
        tokenHash: string,
        identifier?: string,
        type?: string
    ) {
        return managementDb.verificationToken.findFirst({
            where: {
                token: tokenHash,
                ...(identifier && { identifier }),
                ...(type && { type }),
                isUsed: false,
                expires: { gt: new Date() }
            }
        })
    }

    /**
     * Mark a verification token as used
     * 
     * @param tokenId - Token ID to mark as used
     */
    static async markAsUsed(tokenId: string) {
        return managementDb.verificationToken.update({
            where: { id: tokenId },
            data: {
                isUsed: true,
                usedAt: new Date()
            }
        })
    }

    /**
     * Invalidate (delete) a verification token
     * 
     * Used for password reset tokens after successful password change
     * 
     * @param tokenHash - SHA256 hash of the token
     * @param type - Token type
     */
    static async invalidateToken(tokenHash: string, type: string) {
        return managementDb.verificationToken.deleteMany({
            where: {
                token: tokenHash,
                type
            }
        })
    }
}
