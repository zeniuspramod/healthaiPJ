import { prisma } from '@/lib/db'
import { LicenseValidationService } from '@healthai/services'

export interface PlanPricingInput {
    countryCode: string | null // null for global
    currency: string
    price: number
}

export interface PlanLicenseInput {
    licenseTypeId: string
    quantity: number
}

export interface CreateSubscriptionPlanData {
    name: string
    description?: string
    planType: 'free' | 'basic' | 'professional' | 'enterprise'
    billingCycle: 'monthly' | 'quarterly' | 'annual'

    // New Pricing Structure
    pricing?: PlanPricingInput[]

    // New License Structure
    licenses?: PlanLicenseInput[]

    // Legacy/Fallback (Optional)
    price?: number
    currency?: string
    licenseTypeIds?: string[] // Backwards compatibility
}

export interface UpdateSubscriptionPlanData {
    name?: string
    description?: string
    planType?: 'free' | 'basic' | 'professional' | 'enterprise'
    billingCycle?: 'monthly' | 'quarterly' | 'annual'

    pricing?: PlanPricingInput[]
    licenses?: PlanLicenseInput[]

    // Legacy
    price?: number
    currency?: string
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

        // Normalize Pricing
        let pricingData: PlanPricingInput[] = data.pricing || [];
        if (pricingData.length === 0 && data.price !== undefined) {
            // Fallback: Create global pricing from legacy fields
            pricingData.push({
                countryCode: null,
                currency: data.currency || 'USD',
                price: data.price
            });
        }

        if (pricingData.length === 0) {
            throw new Error('At least one pricing configuration is required');
        }

        // Normalize Licenses
        let licenseData: PlanLicenseInput[] = data.licenses || [];
        if (licenseData.length === 0 && data.licenseTypeIds) {
            // Fallback: Convert legacy IDs to Quantity 1
            licenseData = data.licenseTypeIds.map(id => ({
                licenseTypeId: id,
                quantity: 1
            }));
        }

        // Check if plan name already exists
        const existingPlan = await prisma.subscriptionPlan.findUnique({
            where: { name: data.name },
        })

        if (existingPlan) {
            throw new Error('A subscription plan with this name already exists')
        }

        // Validate license types exist
        if (licenseData.length > 0) {
            const ids = licenseData.map(l => l.licenseTypeId);
            const licenseTypes = await prisma.licenseType.findMany({
                where: {
                    id: { in: ids },
                    isActive: true,
                },
            })

            if (licenseTypes.length !== new Set(ids).size) {
                // Note: logic slightly strict, ensures all passed IDs exist. 
                // If duplicates in input, Set size handles it.
                // We should match found count with unique requested IDs.
                const foundIds = new Set(licenseTypes.map(l => l.id));
                const missing = ids.filter(id => !foundIds.has(id));
                if (missing.length > 0) {
                    throw new Error(`License types not found or inactive: ${missing.join(', ')}`);
                }
            }
        }

        // Create the subscription plan
        // We still populate legacy price/currency for now if available, or take first global pricing
        const defaultPricing = pricingData.find(p => p.countryCode === null) || pricingData[0];

        const plan = await prisma.subscriptionPlan.create({
            data: {
                name: data.name,
                description: data.description,
                planType: data.planType,
                billingCycle: data.billingCycle,
                // Legacy fields population for safety
                price: defaultPricing.price,
                currency: defaultPricing.currency,

                pricing: {
                    create: pricingData.map(p => ({
                        countryCode: p.countryCode,
                        currency: p.currency,
                        price: p.price
                    }))
                },

                licenseTypes: {
                    create: licenseData.map(l => ({
                        licenseTypeId: l.licenseTypeId,
                        quantity: l.quantity
                    }))
                }
            },
            include: {
                pricing: true,
                licenseTypes: {
                    include: {
                        licenseType: true
                    }
                }
            }
        })

        return plan
    }

    /**
     * Get all subscription plans with optional filtering
     * Requirements: 4.2, 7.1, 9.1
     */
    static async getAll(options?: { available?: boolean, organizationTypeId?: string }) {
        const where: any = {}

        // Filter by Organization Type
        // Include both organization-specific plans AND global plans (organizationTypeId = null)
        if (options?.organizationTypeId) {
            where.OR = [
                { organizationTypeId: options.organizationTypeId },
                { organizationTypeId: null }
            ]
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
                organizationType: true,
                pricing: true,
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
                pricing: true,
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

        // Normalize Pricing
        // If data.pricing is provided, we replace all pricing.
        // If data.price is provided but not pricing, we update Global pricing.

        let newPricing = data.pricing;
        if (!newPricing && data.price !== undefined) {
            // Backward compat: Treat as update to Global Pricing
            newPricing = [{
                countryCode: null,
                currency: data.currency || existingPlan.currency || 'USD',
                price: data.price
            }];
        }

        // Normalize Licenses
        // If data.licenses provided, replace. 
        // If data.licenseTypeIds provided, replace with quantity 1.
        let newLicenses = data.licenses;
        if (!newLicenses && data.licenseTypeIds) {
            newLicenses = data.licenseTypeIds.map(id => ({
                licenseTypeId: id,
                quantity: 1
            }));
        }

        // Validate license types
        if (newLicenses && newLicenses.length > 0) {
            const ids = newLicenses.map(l => l.licenseTypeId);
            const licenseTypes = await prisma.licenseType.findMany({
                where: {
                    id: { in: ids },
                    isActive: true,
                },
            })

            if (licenseTypes.length !== new Set(ids).size) {
                const foundIds = new Set(licenseTypes.map(l => l.id));
                const missing = ids.filter(id => !foundIds.has(id));
                if (missing.length > 0) {
                    throw new Error(`License types not found or inactive: ${missing.join(', ')}`);
                }
            }
        }

        // Extract specialized fields
        const { licenseTypeIds, pricing, licenses, ...planData } = data

        // Update basic fields
        if (Object.keys(planData).length > 0) {
            await prisma.subscriptionPlan.update({
                where: { id: planId },
                data: planData,
            })
        }

        // Update Pricing (Replace All strategy for simplicity, or upsert?)
        // Replace strategy: Delete all for this plan, insert new.
        if (newPricing) {
            // Transactional update recommended
            await prisma.$transaction(async (tx) => {
                await tx.subscriptionPlanPricing.deleteMany({ where: { planId } });
                await tx.subscriptionPlanPricing.createMany({
                    data: newPricing!.map(p => ({
                        planId,
                        countryCode: p.countryCode,
                        currency: p.currency,
                        price: p.price
                    }))
                });

                // Update legacy fields if global pricing is present
                const global = newPricing!.find(p => p.countryCode === null);
                if (global) {
                    await tx.subscriptionPlan.update({
                        where: { id: planId },
                        data: { price: global.price, currency: global.currency }
                    });
                }
            });
        }

        // Update Licenses
        if (newLicenses) {
            await prisma.$transaction(async (tx) => {
                // Remove existing
                await tx.subscriptionPlanLicense.deleteMany({ where: { planId } });

                // Add new
                if (newLicenses!.length > 0) {
                    await tx.subscriptionPlanLicense.createMany({
                        data: newLicenses!.map(l => ({
                            planId,
                            licenseTypeId: l.licenseTypeId,
                            quantity: l.quantity
                        }))
                    });
                }
            });

            // Propagate license changes
            // Note: This only adds/removes licenses. It doesn't update quantity if we don't implement that logic in sync.
            // But existing syncLicensesToSubscriptions logic handles list of IDs.
            // We need to update syncLicensesToSubscriptions to handle Quantities too?
            // Currently it just takes IDs.
            // We should improve it.
            await this.syncLicensesToSubscriptions(planId, newLicenses.map(l => ({ id: l.licenseTypeId, quantity: l.quantity })));
        }

        return await this.getById(planId)
    }

    /**
     * Sync plan licenses to all active subscriptions using this plan
     * This ensures that when a plan's licenses are updated, all tenants using that plan get the updated licenses
     */
    /**
     * Sync plan licenses to all active subscriptions using this plan
     * This ensures that when a plan's licenses are updated, all tenants using that plan get the updated licenses
     */
    static async syncLicensesToSubscriptions(planId: string, licenses: { id: string, quantity: number }[]) {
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
            if (licenses.length > 0) {
                await prisma.subscriptionLicense.createMany({
                    data: licenses.map((l) => ({
                        subscriptionId: subscription.id,
                        licenseTypeId: l.id,
                        quantity: l.quantity,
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
                price: plan.price ?? 0,
                currency: plan.currency ?? 'USD',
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



        // ... existing imports

        // Update tenant status to active if it was trial
        if (tenant.status === 'trial') {
            await prisma.tenant.update({
                where: { id: data.tenantId },
                data: { status: 'active' },
            })
        }

        // Force refresh license cache
        try {
            await LicenseValidationService.forceRefreshLicenses(data.tenantId)
        } catch (error) {
            console.error(`Failed to refresh license cache for tenant ${data.tenantId}:`, error)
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
            // ... existing code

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
