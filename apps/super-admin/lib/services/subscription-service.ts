import { prisma } from '@/lib/db'
import { sendSubscriptionExpirationWarning } from '@healthai/services'

export interface CreateSubscriptionData {
    tenantId: string
    planName: string
    planType: 'free' | 'basic' | 'professional' | 'enterprise'
    price: number
    currency?: string
    startDate: Date
    endDate: Date
    autoRenew?: boolean
    billingCycle: 'monthly' | 'yearly'
    licenses?: { licenseTypeId: string; quantity: number }[] // Changed from licenseTypeIds
}

export interface UpdateSubscriptionData {
    planId?: string
    planName?: string
    planType?: 'free' | 'basic' | 'professional' | 'enterprise'
    price?: number
    currency?: string
    endDate?: Date
    autoRenew?: boolean
    billingCycle?: string
    status?: 'active' | 'expired' | 'cancelled' | 'trial'
    licenses?: { licenseTypeId: string; quantity: number }[] // Changed from licenseTypeIds
}

export class SubscriptionService {
    /**
     * Create a new subscription with date validation
     */
    static async createSubscription(data: CreateSubscriptionData) {
        // Validate dates
        if (data.endDate <= data.startDate) {
            throw new Error('End date must be after start date')
        }

        // Check if tenant exists
        const tenant = await prisma.tenant.findUnique({
            where: { id: data.tenantId },
        })

        if (!tenant) {
            throw new Error('Tenant not found')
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

        // Create subscription
        const subscription = await prisma.subscription.create({
            data: {
                tenantId: data.tenantId,
                planName: data.planName,
                planType: data.planType,
                price: data.price,
                currency: data.currency || 'USD',
                status: 'active',
                startDate: data.startDate,
                endDate: data.endDate,
                autoRenew: data.autoRenew || false,
                billingCycle: data.billingCycle,
            },
        })

        // Assign licenses if provided
        if (data.licenses && data.licenses.length > 0) {
            await Promise.all(
                data.licenses.map((license) =>
                    prisma.subscriptionLicense.create({
                        data: {
                            subscriptionId: subscription.id,
                            licenseTypeId: license.licenseTypeId,
                            quantity: license.quantity,
                        },
                    })
                )
            )
        }

        // Update tenant status to active if it was trial
        if (tenant.status === 'trial') {
            await prisma.tenant.update({
                where: { id: data.tenantId },
                data: { status: 'active' },
            })
        }

        return subscription
    }

    /**
     * Update an existing subscription
     */
    static async updateSubscription(subscriptionId: string, data: UpdateSubscriptionData) {
        // Validate dates if endDate is being updated
        if (data.endDate) {
            const subscription = await prisma.subscription.findUnique({
                where: { id: subscriptionId },
            })

            if (!subscription) {
                throw new Error('Subscription not found')
            }

            if (data.endDate <= subscription.startDate) {
                throw new Error('End date must be after start date')
            }
        }

        // Extract licenses before updating subscription
        const { licenses, ...subscriptionData } = data

        const updatedSubscription = await prisma.subscription.update({
            where: { id: subscriptionId },
            data: subscriptionData,
        })

        // Update licenses if provided
        if (licenses !== undefined) {
            // Delete existing licenses
            await prisma.subscriptionLicense.deleteMany({
                where: { subscriptionId },
            })

            // Create new licenses
            if (licenses.length > 0) {
                await Promise.all(
                    licenses.map((license) =>
                        prisma.subscriptionLicense.create({
                            data: {
                                subscriptionId,
                                licenseTypeId: license.licenseTypeId,
                                quantity: license.quantity,
                            },
                        })
                    )
                )
            }
        }

        // Sync tenant limits
        const subscription = await prisma.subscription.findUnique({
            where: { id: subscriptionId }
        })

        if (subscription) {
            await this.syncTenantLimits(subscription.tenantId)
        }

        // Return subscription with updated licenses
        return await prisma.subscription.findUnique({
            where: { id: subscriptionId },
            include: {
                licenses: {
                    include: {
                        licenseType: true,
                    },
                },
            },
        })
    }

    /**
     * Renew a subscription by extending the end date
     */
    static async renewSubscription(subscriptionId: string, durationDays: number) {
        const subscription = await prisma.subscription.findUnique({
            where: { id: subscriptionId },
        })

        if (!subscription) {
            throw new Error('Subscription not found')
        }

        if (!subscription.endDate) {
            throw new Error('Subscription has no end date')
        }

        // Calculate new end date from current end date
        const newEndDate = new Date(subscription.endDate)
        newEndDate.setDate(newEndDate.getDate() + durationDays)

        const renewedSubscription = await prisma.subscription.update({
            where: { id: subscriptionId },
            data: {
                endDate: newEndDate,
                status: 'active',
            },
        })

        return renewedSubscription
    }

    /**
     * Cancel a subscription
     */
    static async cancelSubscription(subscriptionId: string) {
        const subscription = await prisma.subscription.update({
            where: { id: subscriptionId },
            data: {
                status: 'cancelled',
                autoRenew: false,
            },
        })

        return subscription
    }

    /**
     * Get active subscription for a tenant
     */
    static async getActiveSubscription(tenantId: string) {
        const subscription = await prisma.subscription.findFirst({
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
        })

        return subscription
    }

    /**
     * Check if a tenant has an active subscription
     */
    static async checkSubscriptionStatus(tenantId: string): Promise<boolean> {
        const subscription = await prisma.subscription.findFirst({
            where: {
                tenantId,
                status: 'active',
                endDate: { gte: new Date() },
            },
        })

        return !!subscription
    }

    /**
     * Get subscriptions expiring within specified days
     */
    static async getExpiringSubscriptions(days: number) {
        const futureDate = new Date()
        futureDate.setDate(futureDate.getDate() + days)

        const subscriptions = await prisma.subscription.findMany({
            where: {
                status: 'active',
                endDate: {
                    gte: new Date(),
                    lte: futureDate,
                },
            },
            include: {
                tenant: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        phone: true,
                    },
                },
            },
            orderBy: {
                endDate: 'asc',
            },
        })

        return subscriptions
    }

    /**
     * Mark expired subscriptions
     * This should be run as a scheduled job
     */
    static async markExpiredSubscriptions() {
        const expiredSubscriptions = await prisma.subscription.updateMany({
            where: {
                status: 'active',
                endDate: { lt: new Date() },
            },
            data: {
                status: 'expired',
            },
        })

        // Get tenant IDs of expired subscriptions
        const expiredSubs = await prisma.subscription.findMany({
            where: {
                status: 'expired',
                endDate: { lt: new Date() },
            },
            select: {
                tenantId: true,
            },
        })

        // Suspend tenants with expired subscriptions (if they have no other active subscription)
        for (const sub of expiredSubs) {
            const hasActiveSubscription = await this.checkSubscriptionStatus(sub.tenantId)
            if (!hasActiveSubscription) {
                await prisma.tenant.update({
                    where: { id: sub.tenantId },
                    data: { status: 'suspended' },
                })
            }
        }

        return expiredSubscriptions
    }

    /**
     * Send expiration warnings for subscriptions expiring soon
     * This should be run as a scheduled job (daily)
     */
    static async sendExpirationWarnings(daysThreshold: number = 30) {
        const subscriptions = await this.getExpiringSubscriptions(daysThreshold)
        const renewalUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000'

        const results = []
        for (const subscription of subscriptions) {
            if (!subscription.endDate) {
                continue // Skip subscriptions without end dates
            }

            const daysRemaining = Math.ceil(
                (subscription.endDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
            )

            // Only send warnings at specific intervals: 30, 14, 7 days
            if (![30, 14, 7].includes(daysRemaining)) {
                continue
            }

            const result = await sendSubscriptionExpirationWarning(
                subscription.tenantId,
                subscription.tenant.email,
                {
                    tenantName: subscription.tenant.name,
                    planName: subscription.planName,
                    expirationDate: subscription.endDate,
                    daysRemaining,
                    renewalUrl: `${renewalUrl}/dashboard`,
                }
            ).catch((error) => {
                console.error(`Failed to send expiration warning to ${subscription.tenant.email}:`, error)
                return { success: false, error }
            })

            results.push({
                tenantId: subscription.tenantId,
                tenantName: subscription.tenant.name,
                daysRemaining,
                ...result,
            })
        }

        return results
    }

    /**
     * Sync tenant limits (maxUsers, storageQuotaMB) from active subscription licenses
     */
    static async syncTenantLimits(tenantId: string) {
        try {
            const subscription = await this.getActiveSubscription(tenantId)

            // If no active subscription, we might revert to trial defaults or keep as is.
            // For now, we only sync if there IS an active subscription.
            if (!subscription) return

            let maxUsers: number | undefined
            let storageQuotaMB: number | undefined

            for (const license of subscription.licenses) {
                if (!license.isActive) continue

                const key = license.licenseType.key
                const quantity = license.quantity

                if (quantity === null || quantity === undefined) continue

                // Check for Users license (case-insensitive match for safety, though user specified 'Users')
                if (key === 'Users' || key === 'users') {
                    maxUsers = quantity
                }

                // Check for Storage license
                if (key === 'STORAGE_QUOTA') {
                    storageQuotaMB = quantity
                }
            }

            // Only update if we found values to sync
            if (maxUsers !== undefined || storageQuotaMB !== undefined) {
                await prisma.tenant.update({
                    where: { id: tenantId },
                    data: {
                        ...(maxUsers !== undefined && { maxUsers }),
                        ...(storageQuotaMB !== undefined && { storageQuotaMB }),
                    }
                })
            }
        } catch (error) {
            console.error(`Failed to sync tenant limits for ${tenantId}:`, error)
            // Don't throw, just log error so we don't block the main operation
        }
    }
}
