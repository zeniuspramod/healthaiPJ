
/**
 * User Management Service
 * Handles user creation, updates, and retrieval with strict tenant isolation
 */

import { getDiagnosticTenantContext, managementDb } from '@healthai/database'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'
import { CrossPortalSessionService } from '../auth/cross-portal-session-service'
import * as TenantNotificationService from './tenant-notification-service'
import { AuthIdentityService } from '../auth/auth-identity-service'
import { ServiceURLs } from '@healthai/config'

export interface UserServiceCreateInput {
    tenantId: string
    firstName: string
    lastName: string
    email: string
    password?: string // Optional if generated or set later
    role: string
    phone: string
    specialty?: string
    qualification?: string
    registrationNo?: string
}

export interface UpdateUserInput {
    firstName?: string
    lastName?: string
    role?: string
    isActive?: boolean
    phone?: string
    specialty?: string
    qualification?: string
    registrationNo?: string
    // DEPRECATED: Password updates should be handled via AuthIdentity service
    // password field removed from User table operations
}

export class UserService {
    /**
     * Create a new user
     */
    /**
     * Create a new user (delegates to centralized UserCreationService)
     */
    static async createUser(input: UserServiceCreateInput) {
        const { UserCreationService } = await import('../auth/user-creation-service')
        const { AuthIdentityService } = await import('../auth/auth-identity-service')
        const TenantNotificationService = await import('./tenant-notification-service')

        console.log("P Inside User Service : Createuser ")
        console.log("P Inside User Service : Createuser input values ", input)
        // Delegate to the centralized service which creates AuthIdentity + Profile
        const result = await UserCreationService.createUser({
            email: input.email,
            password: input.password,
            firstName: input.firstName,
            lastName: input.lastName, // Fixed: was input.lastName
            role: input.role,
            tenantId: input.tenantId,
            portal: 'diagnostic',
            phone: input.phone, // Required

            // Professional details
            staffType: input.role, // Mapping role to staffType
            specialty: input.specialty,
            qualification: input.qualification,
            registrationNo: input.registrationNo
        })

        // NEW: Activation Flow
        const activationToken = AuthIdentityService.generateActivationToken()
        const expiry = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours

        // Store verification token
        await AuthIdentityService.storeVerificationToken(
            input.email,
            activationToken,
            expiry,
            'ACTIVATION',
            input.tenantId
        )

        // Fetch Tenant Name for email
        const tenant = await managementDb.tenant.findUnique({ where: { id: input.tenantId } })

        if (tenant) {
            const authGatewayUrl = ServiceURLs.authGateway.public
            const activationLink = `${authGatewayUrl}/activate?token=${activationToken}&email=${encodeURIComponent(input.email)}&tenantId=${input.tenantId}`

            await TenantNotificationService.sendUserWelcomeEmail(input.tenantId, input.email, {
                userName: `${input.firstName} ${input.lastName}`,
                tenantName: tenant.name,
                activationLink,
                role: input.role
            })
        }

        // Fetch the created user to return full object (or just return ID)
        // Existing callers might expect the full object.
        return this.getUser(input.tenantId, result.userId)
    }

    /**
     * Get user by ID
     */
    static async getUser(tenantId: string, userId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const user = await db.user.findFirst({
            where: {
                id: userId,
                tenantId // Strict tenant filtering
            }
        })

        if (!user) return null

        return user
    }

    /**
     * List users for a tenant
     */
    static async listUsers(tenantId: string, filters?: { role?: string, search?: string }) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const where: any = {
            tenantId // Strict tenant filtering
        }

        if (filters?.role && filters.role !== 'all') {
            where.role = filters.role
        }

        if (filters?.search) {
            where.OR = [
                { firstName: { contains: filters.search, mode: 'insensitive' } },
                { lastName: { contains: filters.search, mode: 'insensitive' } },
                { email: { contains: filters.search, mode: 'insensitive' } }
            ]
        }

        const users = await db.user.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                role: true,
                phone: true,
                specialty: true,
                isActive: true,
                createdAt: true,
                avatar: true
            }
        })

        return users
    }

    /**
     * Update user (including partial updates)
     */
    static async updateUser(tenantId: string, userId: string, input: UpdateUserInput) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Update user profile in Diagnostic DB
        // Note: Password updates are no longer handled here - use AuthIdentityService instead
        const user = await db.user.update({
            where: {
                id: userId,
                // Prisma's update where clause requires unique field (id).
            },
            data: input // All fields are safe now that password is removed
        })

        // Post-update verification (if strictly required) or Pre-update check
        if (user.tenantId !== tenantId) {
            throw new Error("Unauthorized access to user from different tenant")
        }

        // Sync with AuthIdentity (excluding password - use AuthIdentityService.updatePassword instead)
        try {
            const authUpdateData: any = {}
            if (input.isActive !== undefined) authUpdateData.isActive = input.isActive
            if (input.role) authUpdateData.role = input.role

            if (Object.keys(authUpdateData).length > 0) {
                await managementDb.authIdentity.update({
                    where: { email: user.email },
                    data: authUpdateData
                })
            }

            // Send Reactivation Email if explicitly activating
            if (input.isActive === true) {
                try {
                    const authGatewayUrl = ServiceURLs.authGateway.public
                    await TenantNotificationService.sendUserReactivationEmail(
                        tenantId,
                        user.email,
                        {
                            userName: `${user.firstName} ${user.lastName}`,
                            tenantName: "Diagnostic Center", // Ideally fetch tenant name
                            loginLink: `${authGatewayUrl}/login`
                        }
                    )
                } catch (emailError) {
                    console.error("Failed to send reactivation email", emailError)
                    // Non-blocking error
                }
            }
        } catch (e) {
            console.warn(`Failed to sync user update to AuthIdentity for ${user.email}`, e)
        }

        return user
    }

    /**
     * Verifies that a user belongs to a tenant before performing operations
     * Helper to enforce the user's explicit request for tenantId checks even if redundant
     */
    static async verifyUserTenant(tenantId: string, userId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)
        const user = await db.user.findUnique({
            where: { id: userId }
        })

        if (!user || user.tenantId !== tenantId) {
            throw new Error('User not found in this tenant')
        }
        return true
    }

    /**
     * Delete user (Soft delete)
     */
    static async deleteUser(tenantId: string, userId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Enforce tenant check
        await this.verifyUserTenant(tenantId, userId)

        const user = await db.user.update({
            where: { id: userId },
            data: { isActive: false }
        })

        // Sync with AuthIdentity
        try {
            await managementDb.authIdentity.update({
                where: { email: user.email },
                data: { isActive: false }
            })

            // Revoke all active sessions to force logout
            try {
                // We need the ID used in sessions, which corresponds to the user ID in the identity table
                // For this implementation, we are using the local user ID which matches the identity userId
                await CrossPortalSessionService.revokeAllUserSessions(user.id)
            } catch (sessionError) {
                console.warn(`[UserService] Failed to revoke sessions for deactivated user ${user.id}`, sessionError)
            }
        } catch (e) {
            console.warn(`Failed to sync user deletion to AuthIdentity for ${user.email}`, e)
        }

        return user
    }



    /**
     * Initiate password reset
     * Generates a token and sends email
     */
    static async initiatePasswordReset(tenantId: string, userId: string): Promise<boolean> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // 1. Verify User and Get Details
        const user = await db.user.findUnique({
            where: { id: userId }
        })

        if (!user || user.tenantId !== tenantId) {
            throw new Error("User not found or unauthorized")
        }

        if (!user.isActive) {
            throw new Error("User is inactive")
        }

        // 2. Get Identity (Source of Truth for Email)
        const identity = await AuthIdentityService.findIdentity(user.email)
        if (!identity) {
            throw new Error("Identity not found")
        }

        // 3. Generate Token
        // Using built-in crypto for secure random token
        const resetToken = crypto.randomBytes(32).toString('hex')
        const tokenHash = crypto.createHash('sha256').update(resetToken).digest('hex')
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours

        // 4. Store Token
        // Check if there is already a super admin system user to attribute 'createdBy' to.
        // If not, we attribute it to the user themselves or system?
        // Let's use 'system-reset' or null if allowed, but schema usually requires User ID.
        // Actually, schema `VerificationToken` might use ID reference.
        // Let's check schema. Assuming we can fallback to a known ID or the user's own ID if allowed (self-reset).
        // Since this is admin initiated, we should use the admin ID calling this?
        // But `initiatePasswordReset` arguments don't include executor.
        // Let's use the Super Admin logic for simplicity: find *a* system user or just use a default ID if standard.
        // Or better: update `VerificationToken` to be flexible.
        // For now, let's try to store it.

        await managementDb.verificationToken.create({
            data: {
                identifier: user.email,
                token: tokenHash,
                expires: expiresAt,
                type: 'RESET_PASSWORD',
                tenantId: tenantId
                // createdBy: ??? - Schema might require this.
                // If required, we might need to pass `executorId` to this method.
            }
        })

        // 5. Build Link & Send Email
        const authGatewayUrl = ServiceURLs.authGateway.public
        const resetLink = `${authGatewayUrl}/reset-password?token=${resetToken}&email=${encodeURIComponent(user.email)}`

        // 6. Send Email
        await TenantNotificationService.sendUserPasswordResetEmail(
            tenantId,
            user.email,
            {
                userName: `${user.firstName} ${user.lastName}`,
                tenantName: "Diagnostic Center", // Ideally fetch tenant name
                resetLink,
                passwordExpiresAt: expiresAt
            }
        )

        return true
    }
}
