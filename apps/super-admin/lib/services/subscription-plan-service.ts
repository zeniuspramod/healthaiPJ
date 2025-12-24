import { prisma } from '@/lib/db'

export interface CreateSubscriptionPlanData {
    name: string
    description?: string
    planType: 'free' | 'basic' | 'professional' | 'enterprise'
    price: number
    currency?: string
    billingCycle: 'monthly' | 'quarterly' | 'annual'
    licenseTypeIds: string[] // Licenses to include in this plan
}

export interface UpdateSubscriptionPlanData {
    name?: string
    description?: string
    planType?: 'free' | 'basic' | 'professional' | 'enterprise'
    price?: number
    currency?: string
    billingCycle?: 'monthly' | 'quarterly' | 'annual'
    licenseTypeIds?: string[]
}

export interface AssignPlanToTenantData {
    tenantId: string
    planId: string
    startDate?: Date
    endDate?: Date
    autoRenew?: boolean
}

export class SubscriptionPlanService {
    /**
     * Create a new subscription plan template
     * Requirements: 4.2, 7.2, 9.1
     */
    static async create(data: CreateSubscriptionPlanData) {
        // Validate required fields
        if (!data.name || data.name.trim() === '') {
            throw new Error('Plan name is required')
        }

        if (data.price < 0) {
            throw new Error('Price cannot be negative')
        }

        // Check if plan name already exists
        const existingPlan = await prisma.subscriptionPlan.findUnique({
            where: { name: data.name },
        })

        if (existingPlan) {
            throw new Error('A subscription plan with this name already exists')
        }

        // Validate license types exist
        if (data.licenseTypeIds && data.licenseTypeIds.length > 0) {
            const licenseTypes = await prisma.licenseType.findMany({
                where: {
                    id: { in: data.licenseTypeIds },
                    isActive: true,
                },
            })

            if (licenseTypes.length !== data.licenseTypeIds.length) {
                throw new Error('One or more license types not found or inactive')
            }
        }

        // Create the subscription plan
        const plan = await prisma.subscriptionPlan.create({
            data: {
                name: data.name,
                description: data.description,
                planType: data.planType,
                price: data.price,
                currency: data.currency || 'USD',
                billingCycle: data.billingCycle,
            },
        })

        // Create license associations
        if (data.licenseTypeIds && data.licenseTypeIds.length > 0) {
            await prisma.subscriptionPlanLicense.createMany({
                data: data.licenseTypeIds.map((licenseTypeId) => ({
                    planId: plan.id,
                    licenseTypeId,
                    quantity: 1, // Default quantity
                })),
            })
        }

        // Return plan with license types
        return await this.getById(plan.id)
    }

    /**
     * Get all subscription plans with optional filtering
     * Requirements: 4.2, 7.1, 9.1
     */
    static async getAll(options?: { available?: boolean, organizationTypeId?: string }) {
        const where: any = {}

        // Filter by Organization Type
        if (options?.organizationTypeId) {
            where.organizationTypeId = options.organizationTypeId
        }

        // If filtering for available (unassigned) plans
        if (options?.available) {
            // Get plans that have no active subscriptions
            const plansWithSubscriptions = await prisma.subscription.findMany({
                where: {
                    status: 'active',
                    planId: { not: null },
                },
                select: {
                    planId: true,
                },
                distinct: ['planId'],
            })

            const assignedPlanIds = plansWithSubscriptions
                .map((s) => s.planId)
                .filter((id): id is string => id !== null)

            if (assignedPlanIds.length > 0) {
                where.id = { notIn: assignedPlanIds }
            }
        }

        const plans = await prisma.subscriptionPlan.findMany({
            where,
            include: {
                licenseTypes: {
                    include: {
                        licenseType: true,
                    },
                },
                _count: {
                    select: {
                        subscriptions: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        })

        return plans
    }

    /**
     * Get subscription plan by ID with license types included
     * Requirements: 4.2, 7.1, 9.1
     */
    static async getById(planId: string) {
        const plan = await prisma.subscriptionPlan.findUnique({
            where: { id: planId },
            include: {
                licenseTypes: {
                    include: {
                        licenseType: true,
                    },
                },
                _count: {
                    select: {
                        subscriptions: true,
                    },
                },
            },
        })

        if (!plan) {
            throw new Error('Subscription plan not found')
        }

        return plan
    }

    /**
     * Update an existing subscription plan
     * Requirements: 4.2, 9.1
     */
    static async update(planId: string, data: UpdateSubscriptionPlanData) {
        // Check if plan exists
        const existingPlan = await prisma.subscriptionPlan.findUnique({
            where: { id: planId },
        })

        if (!existingPlan) {
            throw new Error('Subscription plan not found')
        }

        // If updating name, check for duplicates
        if (data.name && data.name !== existingPlan.name) {
            const duplicatePlan = await prisma.subscriptionPlan.findUnique({
                where: { name: data.name },
            })

            if (duplicatePlan) {
                throw new Error('A subscription plan with this name already exists')
            }
        }

        // Validate price if provided
        if (data.price !== undefined && data.price < 0) {
            throw new Error('Price cannot be negative')
        }

        // Validate license types if provided
        if (data.licenseTypeIds && data.licenseTypeIds.length > 0) {
            const licenseTypes = await prisma.licenseType.findMany({
                where: {
                    id: { in: data.licenseTypeIds },
                    isActive: true,
                },
            })

            if (licenseTypes.length !== data.licenseTypeIds.length) {
                throw new Error('One or more license types not found or inactive')
            }
        }

        // Extract license type IDs for separate handling
        const { licenseTypeIds, ...planData } = data

        // Update the plan
        const updatedPlan = await prisma.subscriptionPlan.update({
            where: { id: planId },
            data: planData,
        })

        // Update license associations if provided
        if (licenseTypeIds !== undefined) {
            // Remove existing license associations
            await prisma.subscriptionPlanLicense.deleteMany({
                where: { planId },
            })

            // Add new license associations
            if (licenseTypeIds.length > 0) {
                await prisma.subscriptionPlanLicense.createMany({
                    data: licenseTypeIds.map((licenseTypeId) => ({
                        planId,
                        licenseTypeId,
                        quantity: 1,
                    })),
                })
            }

            // Propagate license changes to all active subscriptions using this plan
            await this.syncLicensesToSubscriptions(planId, licenseTypeIds)
        }

        // Return updated plan with license types
        return await this.getById(planId)
    }

    /**
     * Sync plan licenses to all active subscriptions using this plan
     * This ensures that when a plan's licenses are updated, all tenants using that plan get the updated licenses
     */
    static async syncLicensesToSubscriptions(planId: string, licenseTypeIds: string[]) {
        // Find all active subscriptions using this plan
        const subscriptions = await prisma.subscription.findMany({
            where: {
                planId,
                status: 'active',
            },
            select: {
                id: true,
                tenantId: true,
            },
        })

        if (subscriptions.length === 0) {
            return { updated: 0, message: 'No active subscriptions found for this plan' }
        }

        // Update licenses for each subscription
        for (const subscription of subscriptions) {
            // Delete existing subscription licenses
            await prisma.subscriptionLicense.deleteMany({
                where: { subscriptionId: subscription.id },
            })

            // Create new subscription licenses based on the plan
            if (licenseTypeIds.length > 0) {
                await prisma.subscriptionLicense.createMany({
                    data: licenseTypeIds.map((licenseTypeId) => ({
                        subscriptionId: subscription.id,
                        licenseTypeId,
                        quantity: 1,
                        isActive: true,
                        activatedAt: new Date(),
                    })),
                })
            }
        }

        return {
            updated: subscriptions.length,
            message: `Updated licenses for ${subscriptions.length} active subscription(s)`,
        }
    }

    /**
     * Assign a subscription plan to a tenant
     * Creates a Subscription record and automatically assigns all included licenses
     * Requirements: 4.5, 6.3, 9.2
     */
    static async assignToTenant(data: AssignPlanToTenantData) {
        // Validate tenant exists
        const tenant = await prisma.tenant.findUnique({
            where: { id: data.tenantId },
        })

        if (!tenant) {
            throw new Error('Tenant not found')
        }

        // Validate plan exists and get license types
        const plan = await this.getById(data.planId)

        if (!plan) {
            throw new Error('Subscription plan not found')
        }

        // Check for existing active subscription
        const existingSubscription = await prisma.subscription.findFirst({
            where: {
                tenantId: data.tenantId,
                status: 'active',
                endDate: { gte: new Date() },
            },
        })

        if (existingSubscription) {
            throw new Error('Tenant already has an active subscription')
        }

        // Set default dates if not provided
        const startDate = data.startDate || new Date()
        const endDate =
            data.endDate ||
            new Date(startDate.getTime() + 365 * 24 * 60 * 60 * 1000) // 1 year from start

        // Validate dates
        if (endDate <= startDate) {
            throw new Error('End date must be after start date')
        }

        // Create subscription record
        const subscription = await prisma.subscription.create({
            data: {
                tenantId: data.tenantId,
                planId: plan.id,
                planName: plan.name,
                planType: plan.planType,
                status: 'active',
                billingCycle: plan.billingCycle,
                price: plan.price,
                currency: plan.currency,
                startDate,
                endDate,
                autoRenew: data.autoRenew !== undefined ? data.autoRenew : true,
            },
        })

        // Automatically assign all licenses from the plan
        const assignedLicenses = []
        if (plan.licenseTypes && plan.licenseTypes.length > 0) {
            for (const planLicense of plan.licenseTypes) {
                const subscriptionLicense = await prisma.subscriptionLicense.create({
                    data: {
                        subscriptionId: subscription.id,
                        licenseTypeId: planLicense.licenseTypeId,
                        quantity: planLicense.quantity,
                        isActive: true,
                        activatedAt: new Date(),
                    },
                })

                assignedLicenses.push({
                    licenseTypeId: planLicense.licenseTypeId,
                    licenseName: planLicense.licenseType.name,
                    quantity: planLicense.quantity,
                })
            }
        }

        // Update tenant status to active if it was trial
        if (tenant.status === 'trial') {
            await prisma.tenant.update({
                where: { id: data.tenantId },
                data: { status: 'active' },
            })
        }

        return {
            subscription,
            assignedLicenses,
        }
    }

    /**
     * Delete a subscription plan
     * Prevents deletion if active subscriptions exist
     * Requirements: 9.4
     */
    static async delete(planId: string) {
        // Check if plan exists
        const plan = await prisma.subscriptionPlan.findUnique({
            where: { id: planId },
            include: {
                subscriptions: {
                    where: {
                        status: 'active',
                    },
                },
            },
        })

        if (!plan) {
            throw new Error('Subscription plan not found')
        }

        // Check for active subscriptions
        if (plan.subscriptions && plan.subscriptions.length > 0) {
            throw new Error(
                `Cannot delete subscription plan. ${plan.subscriptions.length} active subscription(s) exist.`
            )
        }

        // Delete the plan (cascade will delete SubscriptionPlanLicense records)
        await prisma.subscriptionPlan.delete({
            where: { id: planId },
        })

        return { success: true, message: 'Subscription plan deleted successfully' }
    }
}
