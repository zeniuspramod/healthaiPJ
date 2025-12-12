import { prisma } from '@/lib/db'
import { Prisma } from '@healthai/database'
import { sendTenantStatusChangeEmail } from './tenant-notification-service'

export interface TenantAdministrator {
    firstName: string
    lastName: string
    email: string
    phone: string
    password?: string
}

export interface CreateTenantData {
    name: string
    type: 'hospital' | 'clinic' | 'practice'
    // Split address fields
    street?: string
    city?: string
    state?: string
    zipCode?: string
    country?: string
    phone: string
    email: string
    timezone: string
    workingHoursStart?: string
    workingHoursEnd?: string
    appointmentDuration?: number
    maxUsers?: number
    storageQuotaMB?: number
    apiRateLimit?: number
    // New fields for organizational hierarchy and database isolation
    parentTenantId?: string
    // Deployment model fields (Requirements 4.1, 4.7, 6.2, 21.1, 21.2)
    deploymentModel: 'shared' | 'isolated'
    dedicatedDatabaseUrl?: string // Encrypted connection string for isolated deployments
    tenantPortalUrl?: string // URL of dedicated tenant portal instance
    patientPortalUrl?: string // URL of dedicated patient portal instance
    // Individual database configuration fields for isolated deployments
    databaseHost?: string
    databasePort?: number
    databaseName?: string
    databaseUsername?: string
    databasePassword?: string // Encrypted
    databaseSSL?: boolean
    specialtyIds?: string[]
    subscriptionPlanId?: string
    // Integration assignments
    integrationTemplateIds?: string[]
    // Tenant administrators
    administrators?: TenantAdministrator[]
    // Contact information
    primaryContactName?: string
    primaryContactEmail?: string
    primaryContactPhone?: string
    primaryContactTitle?: string
    adminContactName?: string
    adminContactEmail?: string
    adminContactPhone?: string
    adminContactTitle?: string
    billingContactName?: string
    billingContactEmail?: string
    billingContactPhone?: string
    billingContactTitle?: string
    // Subdomain foundation
    subdomain?: string
}

export interface UpdateTenantConfigData {
    name?: string
    type?: string
    phone?: string
    timezone?: string
    workingHoursStart?: string
    workingHoursEnd?: string
    appointmentDuration?: number
    maxUsers?: number
    storageQuotaMB?: number
    apiRateLimit?: number
    // New fields for organizational hierarchy
    parentTenantId?: string | null
    specialtyIds?: string[]
    // Deployment model fields (Requirements 4.1, 4.7, 6.2, 21.1, 21.2)
    deploymentModel?: 'shared' | 'isolated'
    dedicatedDatabaseUrl?: string
    tenantPortalUrl?: string
    patientPortalUrl?: string
}

export interface TenantSearchCriteria {
    search?: string
    type?: string
    status?: string
    createdAfter?: Date
    createdBefore?: Date
    page?: number
    pageSize?: number
}

export class TenantService {
    /**
     * Create a new tenant with validation
     */
    static async createTenant(data: CreateTenantData) {
        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailRegex.test(data.email)) {
            throw new Error('Invalid email format')
        }

        // Validate phone format (basic validation)
        const phoneRegex = /^\+?[\d\s-()]+$/
        if (!phoneRegex.test(data.phone)) {
            throw new Error('Invalid phone format')
        }

        // Validate working hours
        if (data.workingHoursStart && data.workingHoursEnd) {
            if (data.workingHoursStart >= data.workingHoursEnd) {
                throw new Error('Working hours start must be before end')
            }
        }

        // Check if email already exists
        const existingTenant = await prisma.tenant.findUnique({
            where: { email: data.email },
        })

        if (existingTenant) {
            throw new Error('A tenant with this email already exists')
        }

        // Validate parent tenant if provided
        if (data.parentTenantId) {
            const parentTenant = await prisma.tenant.findUnique({
                where: { id: data.parentTenantId },
            })

            if (!parentTenant) {
                throw new Error('Parent tenant not found')
            }

            // Check for circular relationship
            // A new tenant cannot have itself as parent (impossible here)
            // But we need to ensure parent doesn't have this tenant as ancestor
            // Since this is a new tenant, no circular check needed
        }

        // Validate specialties if provided
        if (data.specialtyIds && data.specialtyIds.length > 0) {
            const specialties = await prisma.specialty.findMany({
                where: {
                    id: { in: data.specialtyIds },
                    isActive: true,
                },
            })

            if (specialties.length !== data.specialtyIds.length) {
                throw new Error('One or more specialties not found or inactive')
            }
        }

        // Create tenant with default values
        const tenant = await prisma.tenant.create({
            data: {
                name: data.name,
                type: data.type,
                // Address fields
                street: data.street,
                city: data.city,
                state: data.state,
                zipCode: data.zipCode,
                country: data.country || 'USA',
                phone: data.phone,
                email: data.email,
                timezone: data.timezone,
                workingHoursStart: data.workingHoursStart || '09:00',
                workingHoursEnd: data.workingHoursEnd || '17:00',
                status: 'trial',
                maxUsers: data.maxUsers || 10,
                currentUserCount: 0,
                storageQuotaMB: data.storageQuotaMB || 1000,
                apiRateLimit: data.apiRateLimit || 1000,
                trialEndsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days trial
                parentTenantId: data.parentTenantId,
                // Deployment model fields (Requirements 4.1, 4.7, 6.2, 21.1, 21.2)
                deploymentModel: data.deploymentModel,
                dedicatedDatabaseUrl: data.dedicatedDatabaseUrl,
                tenantPortalUrl: data.tenantPortalUrl,
                patientPortalUrl: data.patientPortalUrl,
                // Individual database configuration fields for isolated deployments
                databaseHost: data.databaseHost,
                databasePort: data.databasePort,
                databaseName: data.databaseName,
                databaseUsername: data.databaseUsername,
                databasePassword: data.databasePassword,
                databaseSSL: data.databaseSSL,
                // Contact information
                primaryContactName: data.primaryContactName,
                primaryContactEmail: data.primaryContactEmail,
                primaryContactPhone: data.primaryContactPhone,
                primaryContactTitle: data.primaryContactTitle,
                adminContactName: data.adminContactName,
                adminContactEmail: data.adminContactEmail,
                adminContactPhone: data.adminContactPhone,
                adminContactTitle: data.adminContactTitle,
                billingContactName: data.billingContactName,
                billingContactEmail: data.billingContactEmail,
                billingContactPhone: data.billingContactPhone,
                billingContactTitle: data.billingContactTitle,
                // Subdomain foundation
                subdomain: data.subdomain,
                subdomainStatus: data.subdomain ? 'active' : null,
                subdomainReservedAt: data.subdomain ? new Date() : null,
            },
        })

        // Create tenant metrics record
        await prisma.tenantMetrics.create({
            data: {
                tenantId: tenant.id,
                activeUsers: 0,
                totalUsers: 0,
                storageUsedMB: 0,
                apiCallsToday: 0,
            },
        })

        // Assign specialties if provided
        if (data.specialtyIds && data.specialtyIds.length > 0) {
            await prisma.tenantSpecialty.createMany({
                data: data.specialtyIds.map((specialtyId) => ({
                    tenantId: tenant.id,
                    specialtyId,
                })),
            })
        }

        // Create subscription and assign licenses if plan is provided
        if (data.subscriptionPlanId) {
            // Fetch the subscription plan with its licenses
            const plan = await prisma.subscriptionPlan.findUnique({
                where: { id: data.subscriptionPlanId },
                include: {
                    licenseTypes: {
                        include: {
                            licenseType: true
                        }
                    }
                }
            })

            if (!plan) {
                throw new Error('Subscription plan not found')
            }

            // Create subscription record
            const subscription = await prisma.subscription.create({
                data: {
                    tenantId: tenant.id,
                    planId: plan.id,
                    planName: plan.name,
                    planType: plan.planType,
                    status: 'active',
                    billingCycle: plan.billingCycle,
                    price: plan.price,
                    currency: plan.currency,
                    startDate: new Date(),
                    endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year from now
                    autoRenew: true
                }
            })

            // Automatically assign all licenses from the plan
            if (plan.licenseTypes.length > 0) {
                await prisma.subscriptionLicense.createMany({
                    data: plan.licenseTypes.map((planLicense) => ({
                        subscriptionId: subscription.id,
                        licenseTypeId: planLicense.licenseTypeId,
                        quantity: planLicense.quantity,
                        isActive: true,
                        activatedAt: new Date()
                    }))
                })
            }
        }

        // Assign integration templates if provided
        if (data.integrationTemplateIds && data.integrationTemplateIds.length > 0) {
            // Validate that all templates exist and are not deprecated
            const templates = await prisma.integrationTemplate.findMany({
                where: {
                    id: { in: data.integrationTemplateIds },
                    isDeprecated: false
                }
            })

            if (templates.length !== data.integrationTemplateIds.length) {
                console.warn('Some integration templates not found or deprecated, skipping invalid ones')
            }

            // Create integration assignments for valid templates
            if (templates.length > 0) {
                await prisma.integrationAssignment.createMany({
                    data: templates.map((template) => ({
                        tenantId: tenant.id,
                        templateId: template.id,
                        assignedBy: 'system', // Will be updated when we have admin context
                        isShared: false
                    })),
                    skipDuplicates: true
                })
            }
        }

        // Provision tenant administrators if provided
        if (data.administrators && data.administrators.length > 0) {
            const { AdministratorProvisioningServiceFixed } = await import('./administrator-provisioning-service-fixed')

            for (const admin of data.administrators) {
                try {
                    await AdministratorProvisioningServiceFixed.createAdministrator(tenant.id, {
                        firstName: admin.firstName,
                        lastName: admin.lastName,
                        email: admin.email,
                        phone: admin.phone,
                        role: 'admin'
                    })

                    console.log(`Successfully provisioned admin: ${admin.email}`)
                } catch (error) {
                    // Log error but don't fail tenant creation
                    // Administrators can be created later
                    console.error(`Failed to provision admin ${admin.email}:`, error)
                }
            }
        }

        // Note: Database provisioning for isolated deployments is now handled 
        // separately after tenant creation via the /api/tenants/[id]/database/provision endpoint
        // This ensures proper tenant context for database naming and credential generation

        return tenant
    }

    /**
     * Update tenant configuration
     */
    static async updateTenantConfig(tenantId: string, data: UpdateTenantConfigData) {
        // Validate working hours if both are provided
        if (data.workingHoursStart && data.workingHoursEnd) {
            if (data.workingHoursStart >= data.workingHoursEnd) {
                throw new Error('Working hours start must be before end')
            }
        }

        // Validate parent tenant if being updated
        if (data.parentTenantId !== undefined) {
            if (data.parentTenantId === null) {
                // Removing parent is allowed
            } else if (data.parentTenantId === tenantId) {
                throw new Error('A tenant cannot be its own parent')
            } else {
                // Validate parent exists
                const parentTenant = await prisma.tenant.findUnique({
                    where: { id: data.parentTenantId },
                })

                if (!parentTenant) {
                    throw new Error('Parent tenant not found')
                }

                // Check for circular relationship using TenantHierarchyService
                const { TenantHierarchyService } = await import('./tenant-hierarchy-service')
                const wouldBeCircular = await (TenantHierarchyService as any).wouldCreateCircularRelationship(
                    tenantId,
                    data.parentTenantId
                )

                if (wouldBeCircular) {
                    throw new Error('Cannot create circular parent-child relationship')
                }
            }
        }

        // Validate specialties if being updated
        if (data.specialtyIds !== undefined && data.specialtyIds.length > 0) {
            const specialties = await prisma.specialty.findMany({
                where: {
                    id: { in: data.specialtyIds },
                    isActive: true,
                },
            })

            if (specialties.length !== data.specialtyIds.length) {
                throw new Error('One or more specialties not found or inactive')
            }
        }

        // Extract specialty IDs for separate handling
        const { specialtyIds, ...tenantData } = data

        // Update tenant
        const tenant = await prisma.tenant.update({
            where: { id: tenantId },
            data: tenantData,
        })

        // Update specialties if provided
        if (specialtyIds !== undefined) {
            // Remove existing specialties
            await prisma.tenantSpecialty.deleteMany({
                where: { tenantId },
            })

            // Add new specialties
            if (specialtyIds.length > 0) {
                await prisma.tenantSpecialty.createMany({
                    data: specialtyIds.map((specialtyId) => ({
                        tenantId,
                        specialtyId,
                    })),
                })
            }
        }

        return tenant
    }

    /**
     * Update tenant status with validation
     */
    static async updateTenantStatus(
        tenantId: string,
        status: 'active' | 'suspended' | 'trial' | 'deactivated',
        reason?: string
    ) {
        const validTransitions: Record<string, string[]> = {
            trial: ['active', 'suspended', 'deactivated'],
            active: ['suspended', 'deactivated'],
            suspended: ['active', 'deactivated'],
            deactivated: ['active'], // Can reactivate
        }

        const tenant = await prisma.tenant.findUnique({
            where: { id: tenantId },
        })

        if (!tenant) {
            throw new Error('Tenant not found')
        }

        // Validate status transition
        if (!validTransitions[tenant.status]?.includes(status)) {
            throw new Error(`Invalid status transition from ${tenant.status} to ${status}`)
        }

        const updatedTenant = await prisma.tenant.update({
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

        return updatedTenant
    }

    /**
     * Get tenant by ID with related data
     */
    static async getTenantById(tenantId: string) {
        const tenant = await prisma.tenant.findUnique({
            where: { id: tenantId },
            include: {
                subscriptions: {
                    where: { status: 'active' },
                    include: {
                        licenses: {
                            include: {
                                licenseType: true,
                            },
                        },
                    },
                },
                metrics: true,
                specialties: {
                    include: {
                        specialty: true,
                    },
                },
                parentTenant: {
                    select: {
                        id: true,
                        name: true,
                        type: true,
                    },
                },
                childTenants: {
                    select: {
                        id: true,
                        name: true,
                        type: true,
                        status: true,
                    },
                },
                databaseInstance: true,
                integrationAssignments: {
                    include: {
                        template: true,
                    },
                },
                _count: {
                    select: {
                        childTenants: true,
                        subscriptions: true,
                        integrationAssignments: true,
                        specialties: true,
                    },
                },
            },
        })

        return tenant
    }

    /**
     * Search and filter tenants
     */
    static async searchTenants(criteria: TenantSearchCriteria) {
        const page = criteria.page || 1
        const pageSize = criteria.pageSize || 20
        const skip = (page - 1) * pageSize

        const where: Prisma.TenantWhereInput = {}

        // Search across multiple fields
        if (criteria.search) {
            where.OR = [
                { name: { contains: criteria.search, mode: 'insensitive' } },
                { email: { contains: criteria.search, mode: 'insensitive' } },
                { phone: { contains: criteria.search, mode: 'insensitive' } },
                { id: { contains: criteria.search, mode: 'insensitive' } },
            ]
        }

        // Filter by type
        if (criteria.type) {
            where.type = criteria.type
        }

        // Filter by status
        if (criteria.status) {
            where.status = criteria.status
        }

        // Filter by creation date
        if (criteria.createdAfter || criteria.createdBefore) {
            where.createdAt = {}
            if (criteria.createdAfter) {
                where.createdAt.gte = criteria.createdAfter
            }
            if (criteria.createdBefore) {
                where.createdAt.lte = criteria.createdBefore
            }
        }

        const [tenants, total] = await Promise.all([
            prisma.tenant.findMany({
                where,
                skip,
                take: pageSize,
                include: {
                    metrics: true,
                    _count: {
                        select: {
                            childTenants: true,
                            subscriptions: true,
                        },
                    },
                },
                orderBy: { createdAt: 'desc' },
            }),
            prisma.tenant.count({ where }),
        ])

        return {
            tenants,
            pagination: {
                page,
                pageSize,
                total,
                totalPages: Math.ceil(total / pageSize),
            },
        }
    }

    /**
     * Get tenant metrics and statistics
     */
    static async getTenantMetrics(tenantId: string) {
        // Note: User, patient, and appointment counts are stored in TenantMetrics
        // which is synced from the Tenant Portal
        const [tenant, metrics, activeSubscription] = await Promise.all([
            prisma.tenant.findUnique({
                where: { id: tenantId },
            }),
            prisma.tenantMetrics.findUnique({
                where: { tenantId },
            }),
            prisma.subscription.findFirst({
                where: {
                    tenantId,
                    status: 'active',
                    endDate: { gte: new Date() },
                },
                include: {
                    licenses: {
                        include: {
                            licenseType: true,
                        },
                    },
                },
            }),
        ])

        if (!tenant) {
            throw new Error('Tenant not found')
        }

        const activeUsers = metrics?.activeUsers || 0
        const totalUsers = metrics?.totalUsers || 0

        return {
            tenant,
            metrics,
            counts: {
                activeUsers,
                totalUsers,
                // Note: Patient and appointment counts would need to be added to TenantMetrics
                // or fetched from Tenant Portal API
            },
            subscription: activeSubscription,
            usage: {
                userSeats: {
                    used: activeUsers,
                    total: tenant.maxUsers,
                    percentage: tenant.maxUsers > 0 ? (activeUsers / tenant.maxUsers) * 100 : 0,
                },
                storage: {
                    used: metrics?.storageUsedMB || 0,
                    total: tenant.storageQuotaMB,
                    percentage: tenant.storageQuotaMB > 0 ? ((metrics?.storageUsedMB || 0) / tenant.storageQuotaMB) * 100 : 0,
                },
            },
        }
    }
}
