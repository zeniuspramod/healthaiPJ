/**
 * User Resolver Service
 * Resolves user context from email/password for unified login
 */

import { managementDb, ApplicationClient, getTenantContext, getDiagnosticTenantContext, ManagementTypes } from '@healthai/database'
import { DatabaseIsolationService } from '../infrastructure/database-isolation-service'
import { AuthIdentityService } from './auth-identity-service'

export interface UserResolution {
    userId: string
    email: string
    firstName: string
    lastName: string
    role: string
    tenantId: string | null
    tenantName: string | null
    tenantType: string | null
    deploymentModel: string | null
    databaseUrl: string | null
    targetPortal: string // 'super_admin' | 'tenant' | 'patient' | 'diagnostic'
    redirectUrl: string
    identityId: string
    // Security fields
    mfaEnabled: boolean
    mfaMethod: string | null
    phone: string | null
}

export class UserResolverService {
    /**
     * Resolve user by email and verify password
     * "Zero Legacy" Implementation: Helper fallback logic REMOVED.
     */
    static async resolveUser(email: string, password?: string): Promise<UserResolution | null> {
        // 1. Find Identity
        const identity = await AuthIdentityService.findIdentity(email)

        if (!identity) {
            console.warn(`[AUTH] Login failed: Identity not found for ${email}`)
            return null
        }

        if (!identity.isActive) {
            console.warn(`[AUTH] Login failed: Account disabled for ${email}`)
            throw new Error('Account is disabled')
        }

        // 2. Verify Password (if provided)
        if (password) {
            const isValid = await AuthIdentityService.verifyPassword(identity, password)
            if (!isValid) {
                console.warn(`[AUTH] Login failed: Invalid password for ${email}`)
                return null
            }
        }

        // 3. Resolve Tenant Context (if applicable)
        let tenantName = null
        let tenantType = null
        let deploymentModel = null
        let databaseUrl = null

        if (identity.tenantId) {
            const tenant = await managementDb.tenant.findUnique({
                where: { id: identity.tenantId }
            })
            if (tenant) {
                tenantName = tenant.name
                tenantType = tenant.type
                deploymentModel = tenant.deploymentModel
                databaseUrl = tenant.dedicatedDatabaseUrl // Decrypt if necessary via service
            }
        } else if (identity.portal === 'super_admin') {
            tenantName = 'Platform Admin'
        }

        // 4. Resolve Profile Data (firstName/lastName) - "Context Aware"
        // We still fetch profile for UI usage, but AUTH is already done.
        const profile = await UserResolverService.getUserDetails(identity.userId, identity.portal, identity.tenantId)

        // 5. Construct Resolution
        const redirectUrl = UserResolverService.buildRedirectUrl(identity.portal)

        return {
            userId: identity.userId,
            email: identity.email,
            firstName: profile.firstName,
            lastName: profile.lastName,
            role: identity.role,
            tenantId: identity.tenantId,
            tenantName,
            tenantType,
            deploymentModel,
            databaseUrl,
            targetPortal: identity.portal,
            redirectUrl,
            identityId: identity.id,
            mfaEnabled: identity.mfaEnabled,
            mfaMethod: identity.mfaMethod,
            phone: identity.phone
        }
    }

    /**
     * Resolve user context from an existing Identity object (e.g. after MFA)
     */
    static async resolveByIdentity(identity: ManagementTypes.AuthIdentity): Promise<UserResolution | null> {
        // 1. Resolve Tenant Context (if applicable)
        let tenantName = null
        let tenantType = null
        let deploymentModel = null
        let databaseUrl = null

        if (identity.tenantId) {
            const tenant = await managementDb.tenant.findUnique({
                where: { id: identity.tenantId }
            })
            if (tenant) {
                tenantName = tenant.name
                tenantType = tenant.type
                deploymentModel = tenant.deploymentModel
                databaseUrl = tenant.dedicatedDatabaseUrl
            }
        } else if (identity.portal === 'super_admin') {
            tenantName = 'Platform Admin'
        }

        // 2. Resolve Profile Data
        const profile = await UserResolverService.getUserDetails(identity.userId, identity.portal, identity.tenantId)

        // 3. Construct Resolution
        const redirectUrl = UserResolverService.buildRedirectUrl(identity.portal)

        return {
            userId: identity.userId,
            email: identity.email,
            firstName: profile.firstName,
            lastName: profile.lastName,
            role: identity.role,
            tenantId: identity.tenantId,
            tenantName,
            tenantType,
            deploymentModel,
            databaseUrl,
            targetPortal: identity.portal,
            redirectUrl,
            identityId: identity.id,
            mfaEnabled: identity.mfaEnabled,
            mfaMethod: identity.mfaMethod,
            phone: identity.phone
        }
    }

    /**
     * Get user details by ID for session enrichment
     */
    static async getUserDetails(userId: string, portal: string, tenantId: string | null): Promise<{ firstName: string, lastName: string, tenantName: string | null }> {
        // Default result
        const result = {
            firstName: '',
            lastName: '',
            tenantName: null as string | null
        }

        try {
            // 1. Super Admin
            if (portal === 'super_admin') {
                const superAdmin = await managementDb.superAdmin.findUnique({
                    where: { id: userId },
                    select: { firstName: true, lastName: true }
                })
                if (superAdmin) {
                    result.firstName = superAdmin.firstName
                    result.lastName = superAdmin.lastName
                }
                return result
            }

            // 2. Tenant Context (if applicable)
            if (tenantId) {
                const tenant = await managementDb.tenant.findUnique({
                    where: { id: tenantId },
                    select: { name: true, deploymentModel: true, dedicatedDatabaseUrl: true }
                })
                if (tenant) {
                    result.tenantName = tenant.name
                }
            }

            // 3. Application/Diagnostic User
            if (tenantId) {
                const connection = await DatabaseIsolationService.getTenantDatabaseConnection(tenantId, portal)

                let db: any

                if (portal === 'diagnostic' || portal === 'diagnostic_center') {
                    const { DiagnosticClient } = await import('@healthai/database')
                    db = new DiagnosticClient({
                        datasources: { db: { url: connection.connectionString } }
                    })
                } else {
                    db = new ApplicationClient({
                        datasources: { db: { url: connection.connectionString } }
                    })
                }

                try {
                    const user = await db.user.findUnique({
                        where: { id: userId },
                        select: { firstName: true, lastName: true }
                    })

                    if (user) {
                        result.firstName = user.firstName
                        result.lastName = user.lastName
                    }
                } finally {
                    if (connection.type === 'dedicated') {
                        await db.$disconnect()
                    }
                }
            }

            return result
        } catch (error) {
            console.error('[UserResolverService] Error fetching user details:', error)
            return result
        }
    }

    /**
    * Build redirect URL based on target portal
    */
    private static buildRedirectUrl(portal: string): string {
        const baseUrls: Record<string, string> = {
            super_admin: process.env.SUPER_ADMIN_URL || 'http://localhost:3000',
            tenant: process.env.TENANT_PORTAL_URL || 'http://localhost:3001',
            patient: process.env.PATIENT_PORTAL_URL || 'http://localhost:3002',
            diagnostic: process.env.DIAGNOSTIC_PORTAL_URL || 'http://localhost:3003'
        }

        return `${baseUrls[portal]}/api/auth/callback`
    }
}
