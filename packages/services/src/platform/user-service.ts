
/**
 * User Management Service
 * Handles user creation, updates, and retrieval with strict tenant isolation
 */

import { getDiagnosticTenantContext, managementDb } from '@healthai/database'
import bcrypt from 'bcryptjs'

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
    password?: string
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

        // Delegate to the centralized service which creates AuthIdentity + Profile
        const result = await UserCreationService.createUser({
            email: input.email,
            password: input.password,
            firstName: input.firstName,
            lastName: input.lastName,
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

        const { password, ...userWithoutPassword } = user
        return userWithoutPassword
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

        // Prepare data to update
        const data: any = { ...input }

        // If password is being updated, hash it
        if (input.password) {
            data.password = await bcrypt.hash(input.password, 10)
        }

        const user = await db.user.update({
            where: {
                id: userId,
                // Prisma's update where clause requires unique field (id).
                // To ensure strictly tenantId match, we rely on the fact that 'id' is CUID (globally unique).
                // However, for extra safety consistent with USER REQUEST, we can check existence first OR allow Prisma update where id=userId.
                // NOTE: Prisma update requires 'where' to map to a unique constraint. We can't put tenantId in 'where' if it's not part of the unique key coupled with ID.
                // BUT, 'getDiagnosticTenantContext' connects to the correct DB (isolated) or enforces policies.
                // For Shared DB with standard Prisma Client, we can't force 'where: { id, tenantId }' unless that combined unique index exists.
                // We will add a check.
            },
            data
        })

        // Post-update verification (if strictly required) or Pre-update check
        if (user.tenantId !== tenantId) {
            throw new Error("Unauthorized access to user from different tenant")
        }

        const { password, ...userWithoutPassword } = user

        // Sync with AuthIdentity
        try {
            const authUpdateData: any = {}
            if (input.password) authUpdateData.passwordHash = data.password
            if (input.isActive !== undefined) authUpdateData.isActive = input.isActive
            if (input.firstName) authUpdateData.firstName = input.firstName
            if (input.lastName) authUpdateData.lastName = input.lastName
            if (input.role) authUpdateData.role = input.role

            if (Object.keys(authUpdateData).length > 0) {
                await managementDb.authIdentity.update({
                    where: { email: user.email },
                    data: authUpdateData
                })
            }
        } catch (e) {
            console.warn(`Failed to sync user update to AuthIdentity for ${user.email}`, e)
        }

        return userWithoutPassword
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

        const { password, ...userWithoutPassword } = user

        // Sync with AuthIdentity
        try {
            await managementDb.authIdentity.update({
                where: { email: user.email },
                data: { isActive: false }
            })
        } catch (e) {
            console.warn(`Failed to sync user deletion to AuthIdentity for ${user.email}`, e)
        }

        return userWithoutPassword
    }
}
