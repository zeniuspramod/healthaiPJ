import { managementDb, ApplicationClient, getTenantContext, ManagementTypes } from '@healthai/database'
import { AuditService } from './audit-service'
// Dynamic import for server-only service
// import { DatabaseIsolationService } from '../infrastructure/database-isolation-service'
import { DatabaseConfigurationService } from '../infrastructure/database-configuration-service'
import { DatabaseEncryptionService } from '../infrastructure/database-encryption-service'
import { AdministratorProvisioningService } from './administrator-provisioning-service'
import { sendTenantAdminWelcomeEmail, sendTenantAdminPasswordResetEmail, sendTenantStatusChangeEmail } from './tenant-notification-service'
import { LicenseValidationService } from './license-validation-service'
import { CampaignTriggerService } from './campaign-trigger-service'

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

            // 0. Extract auxiliary fields that are not part of the Tenant model
            const {
                specialtyIds,
                subscriptionPlanId,
                integrationTemplateIds,
                administrators,
                ...tenantData
            } = data as any

            // 0.1 Fetch subscription plan if provided to derive tenant properties
            let subscriptionPlan: any = null
            let derivedStatus = tenantData.status || 'trial'  // Default to trial
            let derivedMaxUsers = tenantData.maxUsers || 10   // Default limit
            let derivedStorageQuota = tenantData.storageQuotaMB || 1024  // Default 1GB

            if (subscriptionPlanId) {
                try {
                    subscriptionPlan = await managementDb.subscriptionPlan.findUnique({
                        where: { id: subscriptionPlanId },
                        include: {
                            licenseTypes: {
                                include: {
                                    licenseType: true
                                }
                            }
                        }
                    })

                    if (subscriptionPlan) {
                        console.log(`[TENANT SERVICE] Using subscription plan: ${subscriptionPlan.name}`)
                        // Derive status from plan type (free plans → trial, paid plans → active)
                        derivedStatus = subscriptionPlan.planType === 'free' ? 'trial' : 'active'
                        // Set limits based on plan type
                        derivedMaxUsers = this.getPlanUserLimit(subscriptionPlan.planType)
                        derivedStorageQuota = this.getPlanStorageLimit(subscriptionPlan.planType)
                    }
                } catch (planError) {
                    console.error(`[TENANT SERVICE] Failed to fetch subscription plan:`, planError)
                    // Continue with defaults
                }
            }

            // 1. Create the tenant record with derived properties and relations
            const tenant = await managementDb.tenant.create({
                data: {
                    ...tenantData,
                    status: derivedStatus,
                    maxUsers: derivedMaxUsers,
                    storageQuotaMB: derivedStorageQuota,
                    specialties: specialtyIds && specialtyIds.length > 0 ? {
                        create: specialtyIds.map((id: string) => ({
                            specialty: { connect: { id } }
                        }))
                    } : undefined,
                    integrationAssignments: integrationTemplateIds && integrationTemplateIds.length > 0 ? {
                        create: integrationTemplateIds.map((id: string) => ({
                            template: { connect: { id } },
                            assignedBy: performedBy
                        }))
                    } : undefined
                }
            })

            console.log(`[TENANT SERVICE] Created tenant record: ${tenant.id} (status: ${derivedStatus}, maxUsers: ${derivedMaxUsers})`)

            // Audit log for tenant creation
            await AuditService.logAction(
                performedBy,
                'create',
                'tenant',
                tenant.id,
                {
                    afterState: {
                        name: tenant.name,
                        type: tenant.type,
                        status: derivedStatus,
                        subscriptionPlan: subscriptionPlan?.name
                    }
                }
            )

            // Trigger potential automated campaigns
            try {
                await CampaignTriggerService.fireEvent('TENANT_CREATED', tenant)
            } catch (triggerError) {
                console.error('[TENANT SERVICE] Failed to trigger manual automations:', triggerError)
            }

            // 1.5. Seed Tenant Configuration (MUST happen before subscription creation)
            // This is required because subscription creation tries to refresh licenses,
            // which needs the tenant config to exist
            try {
                console.log(`[TENANT SERVICE] Seeding tenant configuration for: ${tenant.id}`)

                // Determine timezone based on country
                let timezone = tenant.timezone || 'UTC'

                // Simple mapping (expand as needed)
                const countryUpper = tenant.country?.toUpperCase() || 'USA'

                if (countryUpper === 'INDIA' || countryUpper === 'IN') {
                    if (!tenant.timezone) timezone = 'Asia/Kolkata'
                } else if (countryUpper === 'UK' || countryUpper === 'UNITED KINGDOM' || countryUpper === 'GB') {
                    if (!tenant.timezone) timezone = 'Europe/London'
                }

                // Check if this is a diagnostic center - use diagnostic DB
                if (tenant.type === 'diagnostic_center') {
                    console.log(`[TENANT SERVICE] Provisioning diagnostic center configuration`)
                    const { getDiagnosticTenantContext } = await import('@healthai/database')

                    // Connect to diagnostic DB
                    const diagnosticContext = await getDiagnosticTenantContext(tenant.id)

                    // Check if config already exists
                    // Note: We must explicitly select fields to avoid querying non-existent columns
                    const existingConfig = await diagnosticContext.db.tenantConfig.findUnique({
                        where: { tenantId: tenant.id },
                        select: {
                            id: true,
                            tenantId: true,
                            tenantName: true,
                            deploymentModel: true,
                            superAdminApiUrl: true,
                            superAdminApiKey: true,
                            timezone: true,
                            workingHoursStart: true,
                            workingHoursEnd: true,
                            createdAt: true,
                            updatedAt: true
                        }
                    })

                    console.log(`[TENANT SERVICE] Existing config check:`, existingConfig ? 'Found' : 'Not found')

                    if (!existingConfig) {
                        // Create with only essential fields that exist in the database
                        const configData = {
                            tenantId: tenant.id,
                            tenantName: tenant.name,
                            deploymentModel: tenant.deploymentModel,
                            superAdminApiUrl: process.env.SUPER_ADMIN_API_BASE_URL || 'http://localhost:3000/api',
                            superAdminApiKey: 'encrypted_placeholder',
                            timezone,
                            workingHoursStart: '09:00',
                            workingHoursEnd: '17:00'
                        }

                        console.log(`[TENANT SERVICE] Creating diagnostic config with data:`, JSON.stringify(configData, null, 2))

                        const createdConfig = await diagnosticContext.db.tenantConfig.create({
                            data: configData,
                            select: { id: true }
                        })

                        console.log(`[TENANT SERVICE] Diagnostic center configuration created successfully:`, createdConfig.id)
                    } else {
                        console.log(`[TENANT SERVICE] Diagnostic center configuration already exists, skipping creation`)
                    }
                } else {
                    // Hospital/Clinic - use Application DB
                    console.log(`[TENANT SERVICE] Provisioning hospital/clinic configuration`)
                    const context = await getTenantContext(tenant.id)

                    // Check if config already exists
                    // Note: We must explicitly select fields to avoid querying non-existent columns
                    const existingConfig = await context.db.tenantConfig.findUnique({
                        where: { tenantId: tenant.id },
                        select: {
                            id: true,
                            tenantId: true,
                            tenantName: true,
                            deploymentModel: true,
                            superAdminApiUrl: true,
                            superAdminApiKey: true,
                            timezone: true,
                            workingHoursStart: true,
                            workingHoursEnd: true,
                            appointmentDuration: true,
                            createdAt: true,
                            updatedAt: true
                        }
                    })

                    console.log(`[TENANT SERVICE] Existing config check:`, existingConfig ? 'Found' : 'Not found')

                    if (!existingConfig) {
                        // Create with only essential fields that exist in the database
                        const configData = {
                            tenantId: tenant.id,
                            tenantName: tenant.name,
                            deploymentModel: tenant.deploymentModel,
                            superAdminApiUrl: process.env.SUPER_ADMIN_API_BASE_URL || 'http://localhost:3000/api',
                            superAdminApiKey: 'encrypted_placeholder',
                            timezone,
                            workingHoursStart: '09:00',
                            workingHoursEnd: '17:00',
                            appointmentDuration: tenant.appointmentDuration || 30
                        }

                        console.log(`[TENANT SERVICE] Creating tenant config with data:`, JSON.stringify(configData, null, 2))

                        const createdConfig = await context.db.tenantConfig.create({
                            data: configData,
                            select: { id: true }
                        })

                        console.log(`[TENANT SERVICE] Tenant configuration created successfully:`, createdConfig.id)
                    } else {
                        console.log(`[TENANT SERVICE] Tenant configuration already exists, skipping creation`)
                    }
                }
            } catch (configError) {
                console.error(`[TENANT SERVICE] Failed to seed tenant configuration:`, configError)
                console.error(`[TENANT SERVICE] Error details:`, JSON.stringify(configError, Object.getOwnPropertyNames(configError)))
                // This is not critical for creation, but important for app function
            }

            // 2. Create subscription if plan was selected
            if (subscriptionPlan) {
                console.log(`[TENANT SERVICE] Creating subscription for tenant: ${tenant.id}`)
                try {
                    await this.createSubscriptionForTenant(tenant.id, subscriptionPlan)
                    console.log(`[TENANT SERVICE] Subscription created successfully`)
                } catch (subError) {
                    console.error(`[TENANT SERVICE] Failed to create subscription:`, subError)
                    // Log error but don't fail tenant creation
                }
            }

            // 3. Provision Database (if isolated)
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
                        // Run migrations on the new database with correct schema based on org type
                        if (provisioningResult.config) {
                            const connectionString = DatabaseEncryptionService.buildConnectionString(provisioningResult.config)
                            // Dynamic import for server-only service
                            const { DatabaseIsolationService } = await import('../infrastructure/database-isolation-service')
                            await DatabaseIsolationService.runMigrationsOnDatabase(connectionString, false, tenant.type)
                        }
                    }
                } catch (dbError) {
                    console.error(`[TENANT SERVICE] Database provisioning error:`, dbError)
                }
            }

            // 4. Create Initial Administrator (if provided or found in data)
            const adminToCreate = initialAdmin || (administrators && administrators.length > 0 ? administrators[0] : undefined)

            if (adminToCreate) {
                console.log(`[TENANT SERVICE] Creating initial administrator: ${adminToCreate.email}`)
                try {
                    await AdministratorProvisioningService.createAdministrator(tenant.id, {
                        firstName: adminToCreate.firstName,
                        lastName: adminToCreate.lastName,
                        email: adminToCreate.email,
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

    /**
     * Get user limit based on subscription plan type
     */
    private static getPlanUserLimit(planType: string): number {
        const limits: Record<string, number> = {
            'free': 5,
            'basic': 25,
            'professional': 100,
            'enterprise': 500
        }
        return limits[planType] || 10
    }

    /**
     * Get storage limit (in MB) based on subscription plan type
     */
    private static getPlanStorageLimit(planType: string): number {
        const limits: Record<string, number> = {
            'free': 1024,      // 1GB
            'basic': 10240,    // 10GB
            'professional': 51200,  // 50GB
            'enterprise': 512000    // 500GB
        }
        return limits[planType] || 1024
    }



    // ... existing imports

    /**
     * Create subscription and license assignments for a tenant based on plan
     */
    private static async createSubscriptionForTenant(
        tenantId: string,
        plan: any
    ): Promise<void> {
        const startDate = new Date()
        const endDate = new Date()

        // Set end date based on billing cycle
        if (plan.billingCycle === 'monthly') {
            endDate.setMonth(endDate.getMonth() + 1)
        } else if (plan.billingCycle === 'quarterly') {
            endDate.setMonth(endDate.getMonth() + 3)
        } else if (plan.billingCycle === 'annual' || plan.billingCycle === 'annually') {
            endDate.setFullYear(endDate.getFullYear() + 1)
        }

        // Create subscription
        const subscription = await managementDb.subscription.create({
            data: {
                tenantId,
                planId: plan.id,
                planName: plan.name,
                planType: plan.planType,
                status: 'active',
                billingCycle: plan.billingCycle,
                price: plan.price,
                currency: plan.currency,
                startDate,
                endDate,
                autoRenew: true,
            }
        })

        console.log(`[TENANT SERVICE] Created subscription: ${subscription.id}`)

        // Create license assignments from plan
        if (plan.licenseTypes && plan.licenseTypes.length > 0) {
            for (const planLicense of plan.licenseTypes) {
                await managementDb.subscriptionLicense.create({
                    data: {
                        subscriptionId: subscription.id,
                        licenseTypeId: planLicense.licenseTypeId,
                        quantity: planLicense.quantity || 1,
                        isActive: true,
                        activatedAt: new Date(),
                    }
                })
            }
            console.log(`[TENANT SERVICE] Created ${plan.licenseTypes.length} license assignments`)
        }

        // Force refresh license cache
        try {
            await LicenseValidationService.forceRefreshLicenses(tenantId)
            console.log(`[TENANT SERVICE] Refreshed license cache for tenant: ${tenantId}`)
        } catch (error) {
            console.error(`[TENANT SERVICE] Failed to refresh license cache:`, error)
        }
    }
}
