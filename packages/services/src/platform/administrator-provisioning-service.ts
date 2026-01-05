/**
 * Administrator Provisioning Service
 * 
 * Properly handles administrator creation for both shared and isolated deployments
 * 
 * Requirements: 7.1, 7.2, 7.3, 7.4, 9.2, 9.3, 9.4, 10.2, 10.3, 16.2, 16.3, 16.4, 16.5
 */

import { managementDb, getTenantContext } from '@healthai/database'
import { getApplicationClient, querySharedDb } from '../infrastructure/shared-database-client'
import { DatabaseEncryptionService } from '../infrastructure/database-encryption-service'
import { sendTenantAdminWelcomeEmail, sendTenantAdminPasswordResetEmail } from './tenant-notification-service'
import { Client } from 'pg'
import crypto from 'crypto'
import bcrypt from 'bcryptjs'

export interface CreateAdministratorDto {
    firstName: string
    lastName: string
    email: string
    phone?: string
    role?: string // defaults to 'admin'
    passwordMethod?: 'generate' | 'manual' // defaults to 'generate'
    password?: string // required when passwordMethod is 'manual'
}

export interface AdministratorResult {
    user: {
        id: string
        name: string
        email: string
        role: string
    }
    temporaryPassword: string
    passwordExpiresAt: Date
}

export interface Administrator {
    id: string
    name: string
    email: string
    phone?: string
    role: string
    isActive: boolean
    createdAt: Date
    lastLoginAt?: Date
}

export interface AdministratorDetails extends Administrator {
    permissions: string[]
    activityHistory: ActivityLog[]
}

export interface ActivityLog {
    id: string
    action: string
    timestamp: Date
    details?: string
}

export interface PasswordResetResult {
    temporaryPassword: string
    passwordExpiresAt: Date
}

export interface DatabaseTarget {
    type: 'shared' | 'isolated'
    connectionString?: string // For isolated deployments
    organizationType?: string // Organization type (diagnostic_center, hospital, clinic, practice)
}

export interface BulkAdministratorData {
    tenantId: string
    firstName: string
    lastName: string
    email: string
    phone?: string
    role?: string
}

export interface BulkProvisionResult {
    successful: number
    failed: number
    errors: Array<{
        tenantId: string
        email: string
        error: string
    }>
}

export class AdministratorProvisioningService {
    private static readonly PASSWORD_LENGTH = 16
    private static readonly PASSWORD_EXPIRY_HOURS = 24
    private static readonly BULK_CHUNK_SIZE = 100

    /**
     * Determine target database based on tenant deployment model AND organization type
     * Requirements: 7.1, 7.2
     */
    static async determineTargetDatabase(tenantId: string): Promise<DatabaseTarget & { organizationType?: string }> {
        // Use raw query to avoid Prisma client schema mismatch
        // Super Admin Prisma client can't handle tenant portal schema fields
        const result = await managementDb.$queryRaw`
      SELECT "deploymentModel", "databasePassword", "type"
      FROM tenants 
      WHERE id = ${tenantId}
    ` as any[]

        if (!result || result.length === 0) {
            throw new Error(`Tenant not found: ${tenantId}`)
        }

        const tenant = result[0]

        if (tenant.deploymentModel === 'isolated') {
            // For isolated deployments, use the stored encrypted connection string
            if (!tenant.databasePassword) {
                throw new Error(`No database configuration found for isolated tenant: ${tenantId}`)
            }

            // Decrypt the connection string (it's stored as serialized encrypted data)
            const encryptedData = DatabaseEncryptionService.deserialize(tenant.databasePassword)
            const connectionString = DatabaseEncryptionService.decrypt(encryptedData)

            return {
                type: 'isolated',
                connectionString,
                organizationType: tenant.type
            }
        } else {
            // For shared deployments, check organization type
            // Diagnostic centers use healthai_diagnostic, others use healthai_shared
            return {
                type: 'shared',
                organizationType: tenant.type
            }
        }
    }

    /**
     * Validate password strength
     * Requirements: 7.3, 10.2
     */
    static validatePasswordStrength(password: string): { isValid: boolean; errors: string[] } {
        const errors: string[] = []

        if (password.length < 8) {
            errors.push("Password must be at least 8 characters long")
        }
        if (!/[A-Z]/.test(password)) {
            errors.push("Password must contain at least one uppercase letter")
        }
        if (!/[a-z]/.test(password)) {
            errors.push("Password must contain at least one lowercase letter")
        }
        if (!/\d/.test(password)) {
            errors.push("Password must contain at least one number")
        }
        if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
            errors.push("Password must contain at least one special character")
        }

        return {
            isValid: errors.length === 0,
            errors
        }
    }

    /**
     * Generate a secure temporary password
     * Requirements: 7.3, 10.2
     */
    static generateTemporaryPassword(): string {
        const lowercase = 'abcdefghijklmnopqrstuvwxyz'
        const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
        const numbers = '0123456789'
        const symbols = '!@#$%^&*'
        const allChars = lowercase + uppercase + numbers + symbols

        let password = ''

        // Ensure at least one character from each category
        password += lowercase[Math.floor(Math.random() * lowercase.length)]
        password += uppercase[Math.floor(Math.random() * uppercase.length)]
        password += numbers[Math.floor(Math.random() * numbers.length)]
        password += symbols[Math.floor(Math.random() * symbols.length)]

        // Fill the rest randomly
        for (let i = 4; i < this.PASSWORD_LENGTH; i++) {
            password += allChars[Math.floor(Math.random() * allChars.length)]
        }

        // Shuffle the password
        return password.split('').sort(() => Math.random() - 0.5).join('')
    }

    /**
     * Send welcome email to new administrator
     * Requirements: 7.4
     */
    static async sendWelcomeEmail(
        tenantId: string,
        email: string,
        temporaryPassword: string,
        firstName: string,
        lastName: string
    ): Promise<void> {
        try {
            // Use raw query to avoid Prisma client schema mismatch
            const result = await managementDb.$queryRaw`
        SELECT name, "tenantPortalUrl"
        FROM tenants 
        WHERE id = ${tenantId}
      ` as any[]

            if (!result || result.length === 0) {
                throw new Error(`Tenant not found: ${tenantId}`)
            }

            const tenant = result[0]
            const loginUrl = tenant.tenantPortalUrl || process.env.TENANT_PORTAL_URL || 'http://localhost:3001'

            await sendTenantAdminWelcomeEmail(tenantId, email, {
                email,
                password: temporaryPassword,
                tenantName: tenant.name,
                loginUrl
            })
        } catch (error) {
            console.error('Error sending welcome email:', error)
            // Don't throw here - email failure shouldn't prevent user creation
        }
    }

    /**
     * Send password reset email to administrator
     * Requirements: 10.2, 10.3
     */
    static async sendPasswordResetEmail(
        tenantId: string,
        email: string,
        temporaryPassword: string,
        firstName: string,
        lastName: string,
        passwordExpiresAt: Date
    ): Promise<void> {
        try {
            // Use raw query to avoid Prisma client schema mismatch
            const result = await managementDb.$queryRaw`
        SELECT name, "tenantPortalUrl"
        FROM tenants 
        WHERE id = ${tenantId}
      ` as any[]

            if (!result || result.length === 0) {
                throw new Error(`Tenant not found: ${tenantId}`)
            }

            const tenant = result[0]
            const loginUrl = tenant.tenantPortalUrl || process.env.TENANT_PORTAL_URL || 'http://localhost:3001'

            await sendTenantAdminPasswordResetEmail(tenantId, email, {
                adminName: `${firstName} ${lastName}`,
                tenantName: tenant.name,
                temporaryPassword,
                loginUrl,
                passwordExpiresAt
            })
        } catch (error) {
            console.error('Error sending password reset email:', error)
            // Don't throw here - email failure shouldn't prevent password reset
        }
    }

    /**
     * Create administrator account in the correct database
     * Requirements: 7.1, 7.2, 7.3, 7.4
     */
    static async createAdministrator(
        tenantId: string,
        adminData: CreateAdministratorDto
    ): Promise<AdministratorResult> {
        // Validate manual password if provided
        if (adminData.passwordMethod === 'manual') {
            if (!adminData.password) {
                throw new Error('Password is required when passwordMethod is manual')
            }
            const validation = this.validatePasswordStrength(adminData.password)
            if (!validation.isValid) {
                throw new Error(`Password validation failed: ${validation.errors.join(', ')}`)
            }
        }

        const temporaryPassword = adminData.passwordMethod === 'manual' ? adminData.password! : this.generateTemporaryPassword()
        const passwordExpiresAt = new Date(Date.now() + this.PASSWORD_EXPIRY_HOURS * 60 * 60 * 1000)

        // Hash the temporary password using bcrypt
        const hashedPassword = await bcrypt.hash(temporaryPassword, 12)

        try {
            // Get tenant type to determine which database to use
            const tenant = await managementDb.tenant.findUnique({
                where: { id: tenantId },
                select: { type: true }
            })

            if (!tenant) {
                throw new Error(`Tenant not found: ${tenantId}`)
            }

            console.log(`[ADMIN PROVISIONING] Creating admin user for tenant: ${tenantId} (type: ${tenant.type})`)

            // Use UserCreationService for centralized Identity + Profile creation
            const { UserCreationService } = await import('../auth/user-creation-service')

            const portal = tenant.type === 'diagnostic_center' ? 'diagnostic' : 'tenant'
            const staffType = tenant.type === 'diagnostic_center' ? 'admin' : undefined

            console.log(`[ADMIN PROVISIONING] Delegating to UserCreationService (Portal: ${portal})`)

            const result = await UserCreationService.createUser({
                email: adminData.email,
                password: temporaryPassword,
                firstName: adminData.firstName,
                lastName: adminData.lastName,
                role: adminData.role || 'admin',
                tenantId: tenantId,
                portal: portal,
                phone: adminData.phone,
                staffType: staffType, // Only used if portal is diagnostic
            })

            console.log(`  ✅ Successfully created admin with ID: ${result.userId}`)

            // Send welcome email
            await this.sendWelcomeEmail(tenantId, adminData.email, temporaryPassword, adminData.firstName, adminData.lastName)

            // Store temporary password in super admin database for later retrieval
            await this.storeTemporaryPassword(tenantId, result.userId, adminData.email, temporaryPassword, passwordExpiresAt)

            return {
                user: {
                    id: result.userId,
                    name: `${adminData.firstName} ${adminData.lastName}`,
                    email: adminData.email,
                    role: adminData.role || 'admin'
                },
                temporaryPassword,
                passwordExpiresAt
            }

        } catch (error) {
            throw new Error(
                `Failed to create administrator: ${error instanceof Error ? error.message : 'Unknown error'}`
            )
        }
    }

    /**
     * Deactivate administrator account
     * Requirements: 9.2, 9.3
     */
    static async deactivateAdministrator(tenantId: string, userId: string): Promise<void> {
        const databaseTarget = await this.determineTargetDatabase(tenantId)
        let client: Client | null = null

        try {
            if (databaseTarget.type === 'isolated') {
                // Deactivate user in isolated database
                if (!databaseTarget.connectionString) {
                    throw new Error('Connection string required for isolated deployment')
                }

                client = new Client({ connectionString: databaseTarget.connectionString })
                await client.connect()

                const result = await client.query(`
          UPDATE users 
          SET "isActive" = false, "updatedAt" = $1
          WHERE id = $2
          RETURNING email
        `, [new Date(), userId])

                if (result.rows[0]?.email) {
                    try {
                        await managementDb.authIdentity.update({
                            where: { email: result.rows[0].email },
                            data: { isActive: false }
                        })
                    } catch (e) {
                        console.warn(`Failed to sync deactivation to AuthIdentity for ${result.rows[0].email}`, e)
                    }
                }
            } else {
                // Shared deployment - check organization type
                if (databaseTarget.organizationType === 'diagnostic_center') {
                    console.log(`[ADMIN PROVISIONING] Deactivating admin in DIAGNOSTIC database`)
                    const { getDiagnosticTenantContext } = await import('@healthai/database')
                    const { db } = await getDiagnosticTenantContext(tenantId)

                    const user = await db.user.update({
                        where: { id: userId },
                        data: { isActive: false },
                        select: { email: true }
                    })

                    try {
                        await managementDb.authIdentity.update({
                            where: { email: user.email },
                            data: { isActive: false }
                        })
                    } catch (e) {
                        console.warn(`Failed to sync deactivation to AuthIdentity for ${user.email}`, e)
                    }
                } else {
                    // Deactivate user in shared Application database
                    console.log(`[ADMIN PROVISIONING] Deactivating admin in shared database`)
                    console.log(`  Tenant ID: ${tenantId}`)
                    console.log(`  User ID: ${userId}`)

                    const result = await querySharedDb(`
          UPDATE users 
          SET "isActive" = false, "updatedAt" = $1
          WHERE id = $2 AND "tenantId" = $3
          RETURNING email
        `, [new Date(), userId, tenantId])

                    if (result.rows[0]?.email) {
                        try {
                            await managementDb.authIdentity.update({
                                where: { email: result.rows[0].email },
                                data: { isActive: false }
                            })
                        } catch (e) {
                            console.warn(`Failed to sync deactivation to AuthIdentity for ${result.rows[0].email}`, e)
                        }
                    }

                    console.log(`  ✅ Successfully deactivated user`)
                }
            }
        } catch (error) {
            throw new Error(
                `Failed to deactivate administrator: ${error instanceof Error ? error.message : 'Unknown error'}`
            )
        } finally {
            if (client) {
                await client.end()
            }
        }
    }

    /**
     * Reactivate administrator account
     * Requirements: 9.4
     */
    static async reactivateAdministrator(tenantId: string, userId: string): Promise<void> {
        const databaseTarget = await this.determineTargetDatabase(tenantId)
        let client: Client | null = null

        try {
            if (databaseTarget.type === 'isolated') {
                // Reactivate user in isolated database
                if (!databaseTarget.connectionString) {
                    throw new Error('Connection string required for isolated deployment')
                }

                client = new Client({ connectionString: databaseTarget.connectionString })
                await client.connect()

                const result = await client.query(`
          UPDATE users 
          SET "isActive" = true, "updatedAt" = $1
          WHERE id = $2
          RETURNING email
        `, [new Date(), userId])

                if (result.rows[0]?.email) {
                    try {
                        await managementDb.authIdentity.update({
                            where: { email: result.rows[0].email },
                            data: { isActive: true }
                        })
                    } catch (e) {
                        console.warn(`Failed to sync reactivation to AuthIdentity for ${result.rows[0].email}`, e)
                    }
                }
            } else {
                // Shared deployment - check organization type
                if (databaseTarget.organizationType === 'diagnostic_center') {
                    console.log(`[ADMIN PROVISIONING] Reactivating admin in DIAGNOSTIC database`)
                    const { getDiagnosticTenantContext } = await import('@healthai/database')
                    const { db } = await getDiagnosticTenantContext(tenantId)

                    const user = await db.user.update({
                        where: { id: userId },
                        data: { isActive: true },
                        select: { email: true }
                    })

                    try {
                        await managementDb.authIdentity.update({
                            where: { email: user.email },
                            data: { isActive: true }
                        })
                    } catch (e) {
                        console.warn(`Failed to sync reactivation to AuthIdentity for ${user.email}`, e)
                    }
                } else {
                    // Reactivate user in shared Application database
                    console.log(`[ADMIN PROVISIONING] Reactivating admin in shared database`)
                    console.log(`  Tenant ID: ${tenantId}`)
                    console.log(`  User ID: ${userId}`)

                    const result = await querySharedDb(`
          UPDATE users 
          SET "isActive" = true, "updatedAt" = $1
          WHERE id = $2 AND "tenantId" = $3
          RETURNING email
        `, [new Date(), userId, tenantId])

                    if (result.rows[0]?.email) {
                        try {
                            await managementDb.authIdentity.update({
                                where: { email: result.rows[0].email },
                                data: { isActive: true }
                            })
                        } catch (e) {
                            console.warn(`Failed to sync reactivation to AuthIdentity for ${result.rows[0].email}`, e)
                        }
                    }

                    console.log(`  ✅ Successfully reactivated user`)
                }
            }
        } catch (error) {
            throw new Error(
                `Failed to reactivate administrator: ${error instanceof Error ? error.message : 'Unknown error'}`
            )
        } finally {
            if (client) {
                await client.end()
            }
        }
    }

    /**
     * Reset administrator password
     * Requirements: 10.2, 10.3
     */
    static async resetPassword(tenantId: string, userId: string): Promise<PasswordResetResult> {
        const databaseTarget = await this.determineTargetDatabase(tenantId)
        const temporaryPassword = this.generateTemporaryPassword()
        const passwordExpiresAt = new Date(Date.now() + this.PASSWORD_EXPIRY_HOURS * 60 * 60 * 1000)
        let client: Client | null = null

        try {
            if (databaseTarget.type === 'isolated') {
                // Reset password in isolated database
                if (!databaseTarget.connectionString) {
                    throw new Error('Connection string required for isolated deployment')
                }

                client = new Client({ connectionString: databaseTarget.connectionString })
                await client.connect()

                // Hash the temporary password using bcrypt
                const hashedPassword = await bcrypt.hash(temporaryPassword, 12)

                const result = await client.query(`
          UPDATE users 
          SET password = $1, "updatedAt" = $2
          WHERE id = $3
          RETURNING email, "firstName", "lastName"
        `, [hashedPassword, new Date(), userId])

                if (result.rows.length === 0) {
                    throw new Error(`Administrator not found: ${userId}`)
                }

                const user = result.rows[0]

                // Send password reset email
                await this.sendPasswordResetEmail(tenantId, user.email, temporaryPassword, user.firstName, user.lastName, passwordExpiresAt)

                // Store temporary password for later retrieval
                await this.storeTemporaryPassword(tenantId, userId, user.email, temporaryPassword, passwordExpiresAt)

                // Sync with AuthIdentity
                try {
                    await managementDb.authIdentity.update({
                        where: { email: user.email },
                        data: { passwordHash: hashedPassword }
                    })
                } catch (e) {
                    console.warn(`Failed to sync password reset to AuthIdentity for ${user.email}`, e)
                }
            } else {
                // Shared deployment - check organization type
                if (databaseTarget.organizationType === 'diagnostic_center') {
                    console.log(`[ADMIN PROVISIONING] Resetting password in DIAGNOSTIC database`)
                    console.log(`  Tenant ID: ${tenantId}`)
                    console.log(`  User ID: ${userId}`)

                    const { getDiagnosticTenantContext } = await import('@healthai/database')
                    const { db } = await getDiagnosticTenantContext(tenantId)

                    // Hash the temporary password using bcrypt
                    const hashedPassword = await bcrypt.hash(temporaryPassword, 12)

                    const user = await db.user.update({
                        where: { id: userId },
                        data: { password: hashedPassword },
                        select: {
                            email: true,
                            firstName: true,
                            lastName: true
                        }
                    })

                    // Send password reset email
                    await this.sendPasswordResetEmail(tenantId, user.email, temporaryPassword, user.firstName, user.lastName, passwordExpiresAt)

                    console.log(`  ✅ Successfully reset password for user: ${user.email}`)

                    // Store temporary password for later retrieval
                    await this.storeTemporaryPassword(tenantId, userId, user.email, temporaryPassword, passwordExpiresAt)

                    // Sync with AuthIdentity
                    try {
                        await managementDb.authIdentity.update({
                            where: { email: user.email },
                            data: { passwordHash: hashedPassword }
                        })
                    } catch (e) {
                        console.warn(`Failed to sync password reset to AuthIdentity for ${user.email}`, e)
                    }
                } else {
                    // Reset password in shared Application database
                    console.log(`[ADMIN PROVISIONING] Resetting password in shared database`)
                    console.log(`  Tenant ID: ${tenantId}`)
                    console.log(`  User ID: ${userId}`)

                    // Hash the temporary password using bcrypt
                    const hashedPassword = await bcrypt.hash(temporaryPassword, 12)

                    const userResult = await querySharedDb(`
          UPDATE users 
          SET password = $1, "updatedAt" = $2
          WHERE id = $3 AND "tenantId" = $4
          RETURNING email, "firstName", "lastName"
        `, [hashedPassword, new Date(), userId, tenantId])

                    if (userResult.rows.length === 0) {
                        throw new Error(`Administrator not found: ${userId}`)
                    }

                    const user = userResult.rows[0]

                    // Send password reset email
                    await this.sendPasswordResetEmail(tenantId, user.email, temporaryPassword, user.firstName, user.lastName, passwordExpiresAt)

                    console.log(`  ✅ Successfully reset password for user: ${user.email}`)

                    // Store temporary password for later retrieval
                    await this.storeTemporaryPassword(tenantId, userId, user.email, temporaryPassword, passwordExpiresAt)

                    // Sync with AuthIdentity
                    try {
                        await managementDb.authIdentity.update({
                            where: { email: user.email },
                            data: { passwordHash: hashedPassword }
                        })
                    } catch (e) {
                        console.warn(`Failed to sync password reset to AuthIdentity for ${user.email}`, e)
                    }
                }
            }

            return {
                temporaryPassword,
                passwordExpiresAt
            }
        } catch (error) {
            throw new Error(
                `Failed to reset password: ${error instanceof Error ? error.message : 'Unknown error'}`
            )
        } finally {
            if (client) {
                await client.end()
            }
        }
    }

    /**
     * List administrators for a tenant
     * Requirements: 8.1, 8.2, 8.3
     */
    static async listAdministrators(tenantId: string): Promise<Administrator[]> {
        const databaseTarget = await this.determineTargetDatabase(tenantId)
        let client: Client | null = null

        try {
            if (databaseTarget.type === 'isolated') {
                // Query administrators from isolated database
                if (!databaseTarget.connectionString) {
                    throw new Error('Connection string required for isolated deployment')
                }

                client = new Client({ connectionString: databaseTarget.connectionString })
                await client.connect()

                const result = await client.query(`
          SELECT id, email, "firstName", "lastName", phone, role, "isActive", "createdAt"
          FROM users
          WHERE role IN ('admin', 'super_admin', 'owner', 'tenant_admin')
          ORDER BY "createdAt" DESC
        `)

                return result.rows.map(row => ({
                    id: row.id,
                    name: `${row.firstName} ${row.lastName}`,
                    email: row.email,
                    phone: row.phone,
                    role: row.role,
                    isActive: row.isActive,
                    createdAt: row.createdAt,
                    lastLoginAt: undefined // Note: lastLoginAt not tracked in current schema
                }))
            } else {
                // Shared deployment - check organization type
                if (databaseTarget.organizationType === 'diagnostic_center') {
                    // Query from diagnostic database
                    console.log(`[ADMIN PROVISIONING] Listing admins from DIAGNOSTIC database for tenant: ${tenantId}`)

                    const { getDiagnosticTenantContext } = await import('@healthai/database')
                    const { db } = await getDiagnosticTenantContext(tenantId)

                    const users = await db.user.findMany({
                        where: {
                            tenantId,
                            role: {
                                in: ['admin', 'super_admin', 'owner', 'tenant_admin']
                            }
                        },
                        orderBy: {
                            createdAt: 'desc'
                        }
                    })

                    console.log(`  Found ${users.length} administrators in diagnostic DB`)

                    return users.map(user => ({
                        id: user.id,
                        name: `${user.firstName} ${user.lastName}`,
                        email: user.email,
                        phone: user.phone || undefined,
                        role: user.role,
                        isActive: user.isActive,
                        createdAt: user.createdAt,
                        lastLoginAt: undefined
                    }))
                } else {
                    // Query administrators from shared Application database (hospital/clinic/practice)
                    console.log(`[ADMIN PROVISIONING] Listing admins from SHARED database for tenant: ${tenantId}`)

                    const result = await querySharedDb(`
          SELECT id, email, "firstName", "lastName", phone, role, "isActive", "createdAt"
          FROM users
          WHERE "tenantId" = $1 AND role IN ('admin', 'super_admin', 'owner', 'tenant_admin')
          ORDER BY "createdAt" DESC
        `, [tenantId])

                    console.log(`  Found ${result.rows.length} administrators`)

                    return result.rows.map((user: any) => ({
                        id: user.id,
                        name: `${user.firstName} ${user.lastName}`,
                        email: user.email,
                        phone: user.phone,
                        role: user.role,
                        isActive: user.isActive,
                        createdAt: user.createdAt,
                        lastLoginAt: undefined // Note: lastLoginAt not tracked in current schema
                    }))
                }
            }
        } catch (error) {
            throw new Error(
                `Failed to list administrators: ${error instanceof Error ? error.message : 'Unknown error'}`
            )
        } finally {
            if (client) {
                await client.end()
            }
        }
    }

    /**
     * Get detailed administrator information
     * Requirements: 8.4
     */
    static async getAdministratorDetails(tenantId: string, userId: string): Promise<AdministratorDetails> {
        const databaseTarget = await this.determineTargetDatabase(tenantId)
        let client: Client | null = null

        try {
            if (databaseTarget.type === 'isolated') {
                // Query administrator details from isolated database
                if (!databaseTarget.connectionString) {
                    throw new Error('Connection string required for isolated deployment')
                }

                client = new Client({ connectionString: databaseTarget.connectionString })
                await client.connect()

                const result = await client.query(`
          SELECT id, email, "firstName", "lastName", phone, role, "isActive", "createdAt"
          FROM users
          WHERE id = $1
        `, [userId])

                if (result.rows.length === 0) {
                    throw new Error(`Administrator not found: ${userId}`)
                }

                const user = result.rows[0]

                // In production, would also query permissions and activity history
                return {
                    id: user.id,
                    name: `${user.firstName} ${user.lastName}`,
                    email: user.email,
                    phone: user.phone,
                    role: user.role,
                    isActive: user.isActive,
                    createdAt: user.createdAt,
                    lastLoginAt: undefined, // Note: lastLoginAt not tracked in current schema
                    permissions: ['admin'], // Mock permissions
                    activityHistory: [] // Mock activity history
                }
            } else {
                // Shared deployment - check organization type
                if (databaseTarget.organizationType === 'diagnostic_center') {
                    console.log(`[ADMIN PROVISIONING] Getting admin details from DIAGNOSTIC database`)
                    console.log(`  Tenant ID: ${tenantId}`)
                    console.log(`  User ID: ${userId}`)

                    const { getDiagnosticTenantContext } = await import('@healthai/database')
                    const { db } = await getDiagnosticTenantContext(tenantId)

                    const user = await db.user.findUnique({
                        where: { id: userId },
                        select: {
                            id: true,
                            email: true,
                            firstName: true,
                            lastName: true,
                            phone: true,
                            role: true,
                            isActive: true,
                            createdAt: true
                        }
                    })

                    if (!user) {
                        throw new Error(`Administrator not found: ${userId}`)
                    }

                    return {
                        id: user.id,
                        name: `${user.firstName} ${user.lastName}`,
                        email: user.email,
                        phone: user.phone || undefined,
                        role: user.role,
                        isActive: user.isActive,
                        createdAt: user.createdAt,
                        lastLoginAt: undefined,
                        permissions: ['admin'], // Mock permissions
                        activityHistory: [] // Mock activity history
                    }
                } else {
                    // Query administrator details from shared Application database
                    console.log(`[ADMIN PROVISIONING] Getting admin details from shared database`)
                    console.log(`  Tenant ID: ${tenantId}`)
                    console.log(`  User ID: ${userId}`)

                    const result = await querySharedDb(`
          SELECT id, email, "firstName", "lastName", phone, role, "isActive", "createdAt"
          FROM users
          WHERE id = $1 AND "tenantId" = $2
        `, [userId, tenantId])

                    if (result.rows.length === 0) {
                        throw new Error(`Administrator not found: ${userId}`)
                    }

                    const user = result.rows[0]

                    return {
                        id: user.id,
                        name: `${user.firstName} ${user.lastName}`,
                        email: user.email,
                        phone: user.phone,
                        role: user.role,
                        isActive: user.isActive,
                        createdAt: user.createdAt,
                        lastLoginAt: undefined, // Note: lastLoginAt not tracked in current schema
                        permissions: ['admin'], // Mock permissions
                        activityHistory: [] // Mock activity history
                    }
                }
            }
        } catch (error) {
            throw new Error(
                `Failed to get administrator details: ${error instanceof Error ? error.message : 'Unknown error'}`
            )
        } finally {
            if (client) {
                await client.end()
            }
        }
    }

    /**
     * Validate CSV data for bulk provisioning
     * Requirements: 16.3
     */
    static validateBulkData(data: BulkAdministratorData[]): string[] {
        const errors: string[] = []
        const emailSet = new Set<string>()

        for (let i = 0; i < data.length; i++) {
            const row = data[i]
            const rowNum = i + 1

            // Validate required fields
            if (!row.tenantId?.trim()) {
                errors.push(`Row ${rowNum}: Tenant ID is required`)
            }
            if (!row.firstName?.trim()) {
                errors.push(`Row ${rowNum}: First name is required`)
            }
            if (!row.lastName?.trim()) {
                errors.push(`Row ${rowNum}: Last name is required`)
            }
            if (!row.email?.trim()) {
                errors.push(`Row ${rowNum}: Email is required`)
            } else {
                // Validate email format
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
                if (!emailRegex.test(row.email)) {
                    errors.push(`Row ${rowNum}: Invalid email format`)
                }

                // Check for duplicate emails
                if (emailSet.has(row.email.toLowerCase())) {
                    errors.push(`Row ${rowNum}: Duplicate email address`)
                } else {
                    emailSet.add(row.email.toLowerCase())
                }
            }

            // Validate phone format if provided
            if (row.phone && row.phone.trim()) {
                const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/
                if (!phoneRegex.test(row.phone.replace(/[\s\-\(\)]/g, ''))) {
                    errors.push(`Row ${rowNum}: Invalid phone format`)
                }
            }

            // Validate role if provided
            if (row.role && !['admin', 'super_admin', 'user'].includes(row.role)) {
                errors.push(`Row ${rowNum}: Invalid role. Must be 'admin', 'super_admin', or 'user'`)
            }
        }

        return errors
    }

    /**
     * Parse CSV content into bulk administrator data
     * Requirements: 16.2, 16.3
     */
    static parseBulkCSV(csvContent: string): { data: BulkAdministratorData[], errors: string[] } {
        const lines = csvContent.trim().split('\n')
        const errors: string[] = []
        const data: BulkAdministratorData[] = []

        if (lines.length < 2) {
            errors.push('CSV must contain at least a header row and one data row')
            return { data, errors }
        }

        // Parse header
        const headers = lines[0].split(',').map(h => h.trim().toLowerCase())
        const requiredHeaders = ['tenantid', 'firstname', 'lastname', 'email']

        // Validate headers
        for (const required of requiredHeaders) {
            if (!headers.includes(required)) {
                errors.push(`Missing required header: ${required}`)
            }
        }

        if (errors.length > 0) {
            return { data, errors }
        }

        // Parse data rows
        for (let i = 1; i < lines.length; i++) {
            const line = lines[i].trim()
            if (!line) continue // Skip empty lines

            const values = line.split(',').map(v => v.trim())

            if (values.length !== headers.length) {
                errors.push(`Row ${i + 1}: Column count mismatch`)
                continue
            }

            const rowData: Partial<BulkAdministratorData> = {}

            for (let j = 0; j < headers.length; j++) {
                const header = headers[j]
                const value = values[j]

                switch (header) {
                    case 'tenantid':
                        rowData.tenantId = value
                        break
                    case 'firstname':
                        rowData.firstName = value
                        break
                    case 'lastname':
                        rowData.lastName = value
                        break
                    case 'email':
                        rowData.email = value
                        break
                    case 'phone':
                        rowData.phone = value || undefined
                        break
                    case 'role':
                        rowData.role = value || undefined
                        break
                }
            }

            if (rowData.tenantId && rowData.firstName && rowData.lastName && rowData.email) {
                data.push(rowData as BulkAdministratorData)
            } else {
                errors.push(`Row ${i + 1}: Missing required fields`)
            }
        }

        return { data, errors }
    }

    /**
     * Process bulk administrator provisioning in chunks
     * Requirements: 16.2, 16.4, 16.5
     */
    static async bulkProvisionAdministrators(data: BulkAdministratorData[]): Promise<BulkProvisionResult> {
        // Validate data first
        const validationErrors = this.validateBulkData(data)
        if (validationErrors.length > 0) {
            throw new Error(`Validation failed: ${validationErrors.join(', ')}`)
        }

        const result: BulkProvisionResult = {
            successful: 0,
            failed: 0,
            errors: []
        }

        // Process in chunks
        for (let i = 0; i < data.length; i += this.BULK_CHUNK_SIZE) {
            const chunk = data.slice(i, i + this.BULK_CHUNK_SIZE)

            console.log(`[BULK PROVISIONING] Processing chunk ${Math.floor(i / this.BULK_CHUNK_SIZE) + 1} (${chunk.length} administrators)`)

            // Process each administrator in the chunk
            for (const adminData of chunk) {
                try {
                    // Verify tenant exists
                    const tenant = await managementDb.tenant.findUnique({
                        where: { id: adminData.tenantId },
                        select: { id: true, name: true }
                    })

                    if (!tenant) {
                        result.failed++
                        result.errors.push({
                            tenantId: adminData.tenantId,
                            email: adminData.email,
                            error: 'Tenant not found'
                        })
                        continue
                    }

                    // Create administrator
                    await this.createAdministrator(adminData.tenantId, {
                        firstName: adminData.firstName,
                        lastName: adminData.lastName,
                        email: adminData.email,
                        phone: adminData.phone,
                        role: adminData.role || 'admin'
                    })

                    result.successful++
                    console.log(`  ✅ Created admin: ${adminData.email} for tenant: ${tenant.name}`)
                } catch (error) {
                    result.failed++
                    result.errors.push({
                        tenantId: adminData.tenantId,
                        email: adminData.email,
                        error: error instanceof Error ? error.message : 'Unknown error'
                    })
                    console.log(`  ❌ Failed to create admin: ${adminData.email} - ${error instanceof Error ? error.message : 'Unknown error'}`)
                }
            }

            // Add a small delay between chunks to avoid overwhelming the system
            if (i + this.BULK_CHUNK_SIZE < data.length) {
                await new Promise(resolve => setTimeout(resolve, 100))
            }
        }

        console.log(`[BULK PROVISIONING] Completed: ${result.successful} successful, ${result.failed} failed`)
        return result
    }

    /**
     * Get or create a system super admin ID for automated operations
     */
    static async getSystemSuperAdminId(): Promise<string> {
        try {
            // Try to find an existing super admin
            const existingSuperAdmin = await managementDb.superAdmin.findFirst({
                where: {
                    email: {
                        contains: 'system'
                    }
                }
            })

            if (existingSuperAdmin) {
                return existingSuperAdmin.id
            }

            // If no system admin exists, find any super admin
            const anySuperAdmin = await managementDb.superAdmin.findFirst()

            if (anySuperAdmin) {
                return anySuperAdmin.id
            }

            // If no super admin exists at all, create a system one
            const { UserCreationService } = await import('../auth/user-creation-service')

            const systemUser = await UserCreationService.createUser({
                email: 'system@healthai.com',
                password: 'system', // This won't be used for login (effectively), but Identity requires something or we can set arbitrary.
                firstName: 'System',
                lastName: 'Administrator',
                role: 'super_admin',
                portal: 'super_admin'
            })

            return systemUser.userId
        } catch (error) {
            console.error('Failed to get system super admin ID:', error)
            // Return a fallback - this should not happen in production
            return 'system-fallback'
        }
    }

    /**
     * Store temporary password in super admin database
     */
    static async storeTemporaryPassword(
        tenantId: string,
        userId: string,
        userEmail: string,
        temporaryPassword: string,
        expiresAt: Date
    ): Promise<void> {
        try {
            // Encrypt the temporary password before storing
            const encryptedPassword = DatabaseEncryptionService.encrypt(temporaryPassword)
            const serializedEncryptedPassword = DatabaseEncryptionService.serialize(encryptedPassword)

            // Store in super admin database
            await managementDb.tenantAdminTemporaryPassword.upsert({
                where: {
                    tenantId_userId: {
                        tenantId,
                        userId
                    }
                },
                update: {
                    encryptedPassword: serializedEncryptedPassword,
                    expiresAt,
                    isUsed: false,
                    usedAt: null,
                    createdAt: new Date()
                },
                create: {
                    tenantId,
                    userId,
                    userEmail,
                    encryptedPassword: serializedEncryptedPassword,
                    expiresAt,
                    createdBy: await this.getSystemSuperAdminId(),
                    isUsed: false
                }
            })

            console.log(`[ADMIN PROVISIONING] Stored temporary password for user ${userId} in tenant ${tenantId}`)
        } catch (error) {
            console.error('Failed to store temporary password:', error)
            // Don't throw error here as it's not critical for admin creation
        }
    }

    /**
     * Get password information for an administrator
     * This method checks if the admin has a temporary password and if it's still valid
     */
    static async getPasswordInfo(tenantId: string, userId: string): Promise<{
        hasTemporaryPassword: boolean
        temporaryPassword?: string
        passwordExpiresAt?: Date
        isExpired: boolean
    }> {
        try {
            // Check if there's a stored temporary password
            const tempPasswordRecord = await managementDb.tenantAdminTemporaryPassword.findUnique({
                where: {
                    tenantId_userId: {
                        tenantId,
                        userId
                    }
                }
            })

            if (!tempPasswordRecord) {
                return {
                    hasTemporaryPassword: false,
                    isExpired: true,
                    temporaryPassword: undefined,
                    passwordExpiresAt: undefined
                }
            }

            const now = new Date()
            const isExpired = now > tempPasswordRecord.expiresAt || tempPasswordRecord.isUsed

            if (isExpired) {
                return {
                    hasTemporaryPassword: true,
                    isExpired: true,
                    temporaryPassword: undefined,
                    passwordExpiresAt: tempPasswordRecord.expiresAt
                }
            }

            // Decrypt the temporary password
            const encryptedData = DatabaseEncryptionService.deserialize(tempPasswordRecord.encryptedPassword)
            const temporaryPassword = DatabaseEncryptionService.decrypt(encryptedData)

            return {
                hasTemporaryPassword: true,
                temporaryPassword,
                passwordExpiresAt: tempPasswordRecord.expiresAt,
                isExpired: false
            }
        } catch (error) {
            console.error('Failed to get password info:', error)
            return {
                hasTemporaryPassword: false,
                isExpired: true,
                temporaryPassword: undefined,
                passwordExpiresAt: undefined
            }
        }
    }

    /**
     * Delete an administrator account
     */
    static async deleteAdministrator(tenantId: string, userId: string): Promise<void> {
        const databaseTarget = await this.determineTargetDatabase(tenantId)
        let client: Client | null = null

        try {
            if (databaseTarget.type === 'isolated') {
                if (!databaseTarget.connectionString) {
                    throw new Error('Connection string required for isolated deployment')
                }

                client = new Client({ connectionString: databaseTarget.connectionString })
                await client.connect()

                // Delete the user from isolated database
                const result = await client.query(`
          DELETE FROM users
          WHERE id = $1
          RETURNING id, email
        `, [userId])

                if (result.rows.length === 0) {
                    throw new Error(`Administrator not found: ${userId}`)
                }

                // Sync deletion with AuthIdentity
                if (result.rows[0]?.email) {
                    try {
                        await managementDb.authIdentity.deleteMany({
                            where: { email: result.rows[0].email }
                        })
                        console.log(`[ADMIN PROVISIONING] Deleted AuthIdentity for ${result.rows[0].email}`)
                    } catch (e) {
                        console.warn(`Failed to sync deletion to AuthIdentity`, e)
                    }
                }

                console.log(`[ADMIN PROVISIONING] Deleted administrator from isolated database: ${userId}`)
            } else {
                // Delete from shared database
                const result = await querySharedDb(`
          DELETE FROM users
          WHERE id = $1 AND "tenantId" = $2
          RETURNING id, email
        `, [userId, tenantId])

                if (result.rows.length === 0) {
                    throw new Error(`Administrator not found: ${userId}`)
                }

                // Sync deletion with AuthIdentity
                if (result.rows[0]?.email) {
                    try {
                        await managementDb.authIdentity.deleteMany({
                            where: { email: result.rows[0].email }
                        })
                        console.log(`[ADMIN PROVISIONING] Deleted AuthIdentity for ${result.rows[0].email}`)
                    } catch (e) {
                        console.warn(`Failed to sync deletion to AuthIdentity`, e)
                    }
                }

                console.log(`[ADMIN PROVISIONING] Deleted administrator from shared database: ${userId}`)
            }
        } catch (error) {
            throw new Error(
                `Failed to delete administrator: ${error instanceof Error ? error.message : 'Unknown error'}`
            )
        } finally {
            if (client) {
                await client.end()
            }
        }
    }
}
