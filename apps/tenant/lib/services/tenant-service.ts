import { dbConnectionManager } from '@/lib/services/database-connection-manager'
import { Prisma } from '@prisma/client'
import { sendTenantStatusChangeEmail } from './tenant-notification-service'

export interface CreateTenantData {
    name: string
    type: 'hospital' | 'clinic' | 'practice'
    address: string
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
    databaseStrategy: 'shared' | 'dedicated'
    specialtyIds?: string[]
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
}

export interface UpdateTenantConfigData {
    name?: string
    type?: string
    address?: string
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
     * NOTE: This method creates tenant records in the shared database
     * and should be called from the Super Admin Portal context
     */
    static async createTenant(data: CreateTenantData, adminTenantId: string = 'system') {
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

        // Get database connection (using system/admin context for tenant creation)
        const connection = await dbConnectionManager.getConnection(adminTenantId)
        const prisma = connection.client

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
                address: data.address,
                // Split address fields
                street: data.street,
                city: data.city,
                state: data.state,
                zipCode: data.zipCode,
                country: data.country,
                phone: data.phone,
                email: data.email,
                timezone: data.timezone,
                workingHoursStart: data.workingHoursStart || '09:00',
                workingHoursEnd: data.workingHoursEnd || '17:00',
                appointmentDuration: data.appointmentDuration || 30,
                status: 'trial',
                maxUsers: data.maxUsers || 10,
                currentUserCount: 0,
                storageQuotaMB: data.storageQuotaMB || 1000,
                apiRateLimit: data.apiRateLimit || 1000,
                trialEndsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days trial
                parentTenantId: data.parentTenantId,
                databaseStrategy: data.databaseStrategy,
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

        // If dedicated database strategy, provision database
        if (data.databaseStrategy === 'dedicated') {
            // Import DatabaseIsolationService dynamically to avoid circular dependency
            const { DatabaseIsolationService } = await import('./database-isolation-service')
            try {
                await DatabaseIsolationService.provisionDedicatedDatabase(tenant.id)
            } catch (error) {
                // Log error but don't fail tenant creation
                // Database can be provisioned later
                console.error('Failed to provision dedicated database:', error)
            }
        }

        return tenant
    }

    /**
     * Update tenant configuration
     * CRITICAL: Uses tenantId for database connection and filtering
     */
    static async updateTenantConfig(tenantId: string, data: UpdateTenantConfigData) {
        // Get database connection for this tenant
        const connection = await dbConnectionManager.getConnection(tenantId)
        const prisma = connection.client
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
        const contactUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000'
        await sendTenantStatusChangeEmail(tenantId, tenant.email, {
            tenantName: tenant.name,
            oldStatus: tenant.status,
            newStatus: status,
            reason,
            contactUrl: `${contactUrl}/dashboard`,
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
                        users: true,
                        patients: true,
                        appointments: true,
                        childTenants: true,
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
                            users: true,
                            patients: true,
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
        const [tenant, metrics, userCount, patientCount, appointmentCount, activeSubscription] = await Promise.all([
            prisma.tenant.findUnique({
                where: { id: tenantId },
            }),
            prisma.tenantMetrics.findUnique({
                where: { tenantId },
            }),
            prisma.user.count({
                where: { tenantId, isActive: true },
            }),
            prisma.patient.count({
                where: { tenantId },
            }),
            prisma.appointment.count({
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

        return {
            tenant,
            metrics,
            counts: {
                activeUsers: userCount,
                patients: patientCount,
                appointments: appointmentCount,
            },
            subscription: activeSubscription,
            usage: {
                userSeats: {
                    used: userCount,
                    total: tenant.maxUsers,
                    percentage: (userCount / tenant.maxUsers) * 100,
                },
                storage: {
                    used: metrics?.storageUsedMB || 0,
                    total: tenant.storageQuotaMB,
                    percentage: ((metrics?.storageUsedMB || 0) / tenant.storageQuotaMB) * 100,
                },
            },
        }
    }
}
