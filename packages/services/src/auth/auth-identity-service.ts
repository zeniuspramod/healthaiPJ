import { managementDb, ManagementTypes } from '@healthai/database'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'

export type AuthIdentity = ManagementTypes.AuthIdentity

export class AuthIdentityService {
    /**
     * Find identity by email
     */
    static async findIdentity(email: string): Promise<AuthIdentity | null> {
        return managementDb.authIdentity.findUnique({
            where: { email }
        })
    }

    /**
     * Find identity by ID
     */
    static async findIdentityById(id: string): Promise<AuthIdentity | null> {
        return managementDb.authIdentity.findUnique({
            where: { id }
        })
    }

    /**
     * Verify password against stored hash
     */
    static async verifyPassword(identity: AuthIdentity, password: string): Promise<boolean> {
        if (!identity.passwordHash) {
            return false // Identity exists but has no password (e.g. SSO only)
        }
        return bcrypt.compare(password, identity.passwordHash)
    }

    /**
     * Create a new Auth Identity (Strict Transaction Component)
     */
    static async createIdentity(data: {
        email: string
        password?: string
        userId: string
        tenantId?: string | null
        portal: string
        role: string
        firstName?: string // Used for logging/context
        lastName?: string
    }): Promise<AuthIdentity> {
        const { email, password, userId, tenantId, portal, role } = data

        // Hash password if provided
        let passwordHash = undefined
        if (password) {
            passwordHash = await bcrypt.hash(password, 12)
        }

        return managementDb.authIdentity.create({
            data: {
                email,
                passwordHash,
                userId,
                tenantId,
                portal,
                role,
                isActive: true
            }
        })
    }

    /**
     * Update identity fields (e.g. for MFA setup, password reset)
     */
    static async updateIdentity(email: string, data: Partial<AuthIdentity>): Promise<AuthIdentity> {
        return managementDb.authIdentity.update({
            where: { email },
            data
        })
    }

    /**
     * Update password helper (Hashes and updates)
     */
    static async updatePassword(email: string, passwordPlain: string): Promise<void> {
        const passwordHash = await bcrypt.hash(passwordPlain, 12)
        await managementDb.authIdentity.update({
            where: { email },
            data: {
                passwordHash,
                updatedAt: new Date()
            }
        })
    }

    /**
     * Generate a secure random activation token
     */
    static generateActivationToken(): string {
        return crypto.randomBytes(32).toString('hex')
    }

    /**
     * Store a verification token for activation or password reset
     */
    static async storeVerificationToken(
        email: string,
        token: string,
        expiresAt: Date,
        type: 'ACTIVATION' | 'RESET_PASSWORD' = 'ACTIVATION',
        tenantId?: string,
        createdBy?: string
    ): Promise<void> {
        // Hash the token
        const tokenHash = crypto.createHash('sha256').update(token).digest('hex')

        await managementDb.verificationToken.create({
            data: {
                identifier: email,
                token: tokenHash,
                expires: expiresAt,
                type,
                tenantId,
                createdBy // Optional
            }
        })
    }
}
