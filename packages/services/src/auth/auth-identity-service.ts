import { managementDb, ManagementTypes } from '@healthai/database'
import bcrypt from 'bcryptjs'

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
}
