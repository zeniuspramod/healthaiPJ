import { managementDb, ApplicationClient, getTenantContext, ManagementTypes } from '@healthai/database'
import { AuditService } from './audit-service'
import { DatabaseIsolationService } from '../infrastructure/database-isolation-service'
import { DatabaseConfigurationService } from '../infrastructure/database-configuration-service'
import { DatabaseEncryptionService } from '../infrastructure/database-encryption-service'
import { AdministratorProvisioningService } from './administrator-provisioning-service'
import { sendTenantAdminWelcomeEmail, sendTenantAdminPasswordResetEmail, sendTenantStatusChangeEmail } from './tenant-notification-service'

// Types
type Tenant = ManagementTypes.Tenant
type CreateTenantInput = ManagementTypes.Prisma.TenantCreateInput
type UpdateTenantInput = ManagementTypes.Prisma.TenantUpdateInput

export interface TenantWithDetails extends Tenant {
    _count?: {
        childTenants?: number
        users?: number
        patients?: number
    }
}

export class TenantService {
    /**
     * Create a new tenant with comprehensive setup
     * Includes database provisioning, admin creation, and initial configuration
     */
    static async createTenant(
        data: CreateTenantInput,
        performedBy: string,
        initialAdmin?: {
            email: string
            firstName: string
            lastName: string
        }
    ): Promise<Tenant> {
        try {
            console.log(`[TENANT SERVICE] Creating new tenant: ${data.name}`)

            // 1. Create the tenant record
            const tenant = await managementDb.tenant.create({
                data: {
                    ...data,
                    status: data.status || 'active',
                }
            })

            console.log(`[TENANT SERVICE] Created tenant record: ${tenant.id}`)

            // Audit log for tenant creation
            await AuditService.logAction(
                performedBy,
                'create',
                'tenant',
                tenant.id,
                {
                    afterState: { name: tenant.name, type: tenant.type }
                }
            )

            // 2. Provision Database (if isolated)
            if (tenant.deploymentModel === 'isolated') {
                console.log(`[TENANT SERVICE] Provisioning isolated database for tenant: ${tenant.id}`)
                try {
                    // Provision database
                    const provisioningResult = await DatabaseConfigurationService.provisionNewDatabase(tenant.id)

                    if (!provisioningResult.success) {
                        console.error(`[TENANT SERVICE] Database provisioning failed: ${provisioningResult.error}`)
                        // We don't rollback creation here, but we log the error
                        // The tenant will be created but might be in a degraded state
                        await AuditService.logAction(
                            'system',
                            'provision_failed',
                            'database',
                            tenant.id,
                            {
                                severity: 'critical',
                                afterState: { error: provisioningResult.error }
                            }
                        )
                    } else {
                        console.log(`[TENANT SERVICE] Isolated database provisioned successfully`)
                        // Run migrations on the new database
                        if (provisioningResult.config) {
                            const connectionString = DatabaseEncryptionService.buildConnectionString(provisioningResult.config)
                            await DatabaseIsolationService.runMigrationsOnDatabase(connectionString)
                        }
                    }
                } catch (dbError) {
                    console.error(`[TENANT SERVICE] Database provisioning error:`, dbError)
                }
            }

            // 3. Create Initial Administrator (if provided)
            if (initialAdmin) {
                console.log(`[TENANT SERVICE] Creating initial administrator: ${initialAdmin.email}`)
                try {
                    await AdministratorProvisioningService.createAdministrator(tenant.id, {
                        firstName: initialAdmin.firstName,
                        lastName: initialAdmin.lastName,
                        email: initialAdmin.email,
                        role: 'admin',
                        passwordMethod: 'generate'
                    })

                    console.log(`[TENANT SERVICE] Initial administrator created`)
                } catch (adminError) {
                    console.error(`[TENANT SERVICE] Failed to create initial administrator:`, adminError)
                    // Log error but don't fail the whole process
                }
            }

            return tenant
        } catch (error) {
            console.error(`[TENANT SERVICE] Failed to create tenant:`, error)
            throw error
        }
    }

    /**
     * Update an existing tenant
     */
    static async updateTenant(id: string, data: UpdateTenantInput, performedBy: string): Promise<Tenant> {
        try {
            // Get current state for audit
            const currentTenant = await managementDb.tenant.findUnique({ where: { id } })

            if (!currentTenant) {
                throw new Error(`Tenant not found: ${id}`)
            }

            const updatedTenant = await managementDb.tenant.update({
                where: { id },
                data
            })

            // Audit log
            await AuditService.logAction(
                performedBy,
                'update',
                'tenant',
                id,
                {
                    afterState: {
                        changes: Object.keys(data).filter(k => (data as any)[k] !== (currentTenant as any)[k])
                    }
                }
            )

            return updatedTenant
        } catch (error) {
            console.error(`[TENANT SERVICE] Failed to update tenant:`, error)
            throw error
        }
    }

    /**
     * Delete a tenant (soft delete or hard delete depending on policy)
     * Currently implements soft delete via status change
     */
    static async deleteTenant(id: string, performedBy: string): Promise<Tenant> {
        try {
            const deletedTenant = await managementDb.tenant.update({
                where: { id },
                data: {
                    status: 'suspended', // Or 'deleted' if we add that status
                    // active: false // if we had an active flag
                }
            })

            // Audit log
            await AuditService.logAction(
                performedBy,
                'delete',
                'tenant',
                id,
                {
                    afterState: { type: 'soft_delete' }
                }
            )

            // We might want to deactivate all users or perform other cleanup here

            return deletedTenant
        } catch (error) {
            console.error(`[TENANT SERVICE] Failed to delete tenant:`, error)
            throw error
        }
    }

    /**
     * Get a tenant by ID
     */
    static async getTenant(id: string): Promise<TenantWithDetails | null> {
        return managementDb.tenant.findUnique({
            where: { id },
            include: {
                _count: {
                    select: {
                        childTenants: true
                    }
                },
                specialties: {
                    include: {
                        specialty: true
                    }
                }
            }
        })
    }

    /**
     * Get tenant by subdomain
     */
    static async getTenantBySubdomain(subdomain: string): Promise<Tenant | null> {
        return managementDb.tenant.findUnique({
            where: { subdomain }
        })
    }

    /**
     * List all tenants
     */
    static async listTenants(params?: {
        page?: number
        pageSize?: number
        search?: string
        status?: string
        type?: string
    }): Promise<{ tenants: TenantWithDetails[], total: number }> {
        const page = params?.page || 1
        const pageSize = params?.pageSize || 10
        const skip = (page - 1) * pageSize

        const where: any = {}

        if (params?.search) {
            where.OR = [
                { name: { contains: params.search, mode: 'insensitive' } },
                { domain: { contains: params.search, mode: 'insensitive' } },
                { email: { contains: params.search, mode: 'insensitive' } }
            ]
        }

        if (params?.status) {
            where.status = params.status
        }

        if (params?.type) {
            where.type = params.type
        }

        const [tenants, total] = await Promise.all([
            managementDb.tenant.findMany({
                where,
                skip,
                take: pageSize,
                orderBy: { createdAt: 'desc' },
                include: {
                    _count: {
                        select: {
                            childTenants: true
                        }
                    }
                }
            }),
            managementDb.tenant.count({ where })
        ])

        return { tenants, total }
    }

    /**
     * Update tenant status with validation
     */
    static async updateTenantStatus(
        tenantId: string,
        status: 'active' | 'suspended' | 'trial' | 'deactivated',
        reason?: string,
        performedBy?: string
    ) {
        const validTransitions: Record<string, string[]> = {
            trial: ['active', 'suspended', 'deactivated'],
            active: ['suspended', 'deactivated'],
            suspended: ['active', 'deactivated'],
            deactivated: ['active'], // Can reactivate
        }

        const tenant = await managementDb.tenant.findUnique({
            where: { id: tenantId },
        })

        if (!tenant) {
            throw new Error('Tenant not found')
        }

        // Validate status transition
        if (!validTransitions[tenant.status]?.includes(status)) {
            throw new Error(`Invalid status transition from ${tenant.status} to ${status}`)
        }

        const updatedTenant = await managementDb.tenant.update({
            where: { id: tenantId },
            data: { status },
        })

        // Send status change notification email
        await sendTenantStatusChangeEmail(tenantId, tenant.email, {
            tenantName: tenant.name,
            oldStatus: tenant.status,
            newStatus: status,
            reason,
        }).catch((error) => {
            // Log error but don't fail the status update
            console.error('Failed to send status change email:', error)
        })

        if (performedBy) {
            await AuditService.logTenantStatusChange(performedBy, tenantId, tenant.status, status, reason)
        }

        return updatedTenant
    }

    // ============================================
    // Additional Functionality from Tenant Portal
    // ============================================

    /**
     * Update tenant branding/settings
     */
    static async updateTenantSettings(tenantId: string, settings: any, performedBy: string): Promise<void> {
        // This assumes there's a way to store arbitrary settings, 
        // or maybe we map them to existing fields.
        // For now, let's assume we update the tenant record itself if fields match
        // Or we might have a specific settings table in the future.

        // Check if we have settings fields in the tenant model
        // Based on schema, we have: name, domain, slug, logo, contact info etc.

        const updateData: any = {}
        if (settings.name) updateData.name = settings.name
        if (settings.logo) updateData.logo = settings.logo
        if (settings.website) updateData.website = settings.website
        // ... map other fields

        if (Object.keys(updateData).length > 0) {
            await this.updateTenant(tenantId, updateData, performedBy)
        }
    }
}
