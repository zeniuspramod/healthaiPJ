import { prisma } from '@/lib/db'

export class AnalyticsService {
    /**
     * Get tenant statistics
     */
    static async getTenantStats() {
        const [total, active, trial, suspended] = await Promise.all([
            prisma.tenant.count(),
            prisma.tenant.count({ where: { status: 'active' } }),
            prisma.tenant.count({ where: { status: 'trial' } }),
            prisma.tenant.count({ where: { status: 'suspended' } }),
        ])

        return {
            total,
            active,
            trial,
            suspended,
            deactivated: total - active - trial - suspended,
        }
    }

    /**
     * Get subscription statistics
     */
    static async getSubscriptionStats() {
        const subscriptions = await prisma.subscription.findMany({
            where: { status: 'active' },
        })

        const monthlyRevenue = subscriptions
            .filter((sub) => sub.billingCycle === 'monthly')
            .reduce((sum, sub) => sum + sub.price, 0)

        const annualRevenue = subscriptions
            .filter((sub) => sub.billingCycle === 'yearly')
            .reduce((sum, sub) => sum + sub.price, 0)

        const next30Days = new Date()
        next30Days.setDate(next30Days.getDate() + 30)

        const expiringSoon = subscriptions.filter(
            (sub) => sub.endDate && sub.endDate <= next30Days
        ).length

        return {
            total: await prisma.subscription.count(),
            active: subscriptions.length,
            expiringSoon,
            revenue: monthlyRevenue + annualRevenue,
        }
    }

    /**
     * Get license statistics
     */
    static async getLicenseStats() {
        const [totalLicenses, assignedLicenses] = await Promise.all([
            prisma.licenseType.count({ where: { isActive: true } }),
            prisma.subscriptionLicense.count({ where: { isActive: true } }),
        ])

        return {
            total: totalLicenses,
            assigned: assignedLicenses,
            available: totalLicenses - assignedLicenses,
            utilizationRate: totalLicenses > 0 
                ? Math.round((assignedLicenses / totalLicenses) * 100) 
                : 0,
        }
    }

    /**
     * Get integration statistics
     */
    static async getIntegrationStats() {
        const [total, active, deprecated] = await Promise.all([
            prisma.integrationTemplate.count(),
            prisma.integrationTemplate.count({ where: { isDeprecated: false } }),
            prisma.integrationTemplate.count({ where: { isDeprecated: true } }),
        ])

        return {
            total,
            active,
            deprecated,
        }
    }

    /**
     * Get tenant growth data
     */
    static async getTenantGrowthData(months: number = 12) {
        // TODO: Implement actual growth tracking
        // For now, return mock data
        return Array.from({ length: months }, (_, i) => ({
            month: new Date(2024, i, 1).toLocaleDateString('en-US', { month: 'short' }),
            tenants: Math.floor(Math.random() * 10) + 30 + i,
        }))
    }

    /**
     * Get revenue data
     */
    static async getRevenueData(months: number = 12) {
        // TODO: Implement actual revenue tracking
        // For now, return mock data
        return Array.from({ length: months }, (_, i) => ({
            month: new Date(2024, i, 1).toLocaleDateString('en-US', { month: 'short' }),
            revenue: Math.floor(Math.random() * 50000) + 80000,
        }))
    }

    /**
     * Get license utilization by license type
     */
    static async getLicenseUtilization() {
        const licenseTypes = await prisma.licenseType.findMany({
            where: { isActive: true },
            include: {
                subscriptionLicenses: {
                    where: { isActive: true },
                },
            },
        })

        const utilization = licenseTypes.map((licenseType) => {
            const totalAssigned = licenseType.subscriptionLicenses.reduce(
                (sum, sl) => sum + (sl.quantity || 1),
                0
            )
            const activeAssignments = licenseType.subscriptionLicenses.filter(sl => sl.isActive).length

            return {
                licenseTypeId: licenseType.id,
                name: licenseType.name,
                category: licenseType.category,
                totalAssigned,
                activeAssignments,
                utilizationRate: totalAssigned > 0 ? Math.round((activeAssignments / totalAssigned) * 100) : 0,
            }
        })

        return {
            utilization,
            summary: {
                totalLicenseTypes: licenseTypes.length,
                totalAssigned: utilization.reduce((sum, u) => sum + u.totalAssigned, 0),
                activeAssignments: utilization.reduce((sum, u) => sum + u.activeAssignments, 0),
                overallUtilization:
                    utilization.reduce((sum, u) => sum + u.totalAssigned, 0) > 0
                        ? Math.round(
                              (utilization.reduce((sum, u) => sum + u.activeAssignments, 0) /
                                  utilization.reduce((sum, u) => sum + u.totalAssigned, 0)) *
                                  100
                          )
                        : 0,
            },
        }
    }

    /**
     * Get module adoption statistics
     * Note: Module usage is tracked in tenant databases
     * This returns license-based adoption from Super Admin DB
     */
    static async getModuleAdoption() {
        const licenseTypes = await prisma.licenseType.findMany({
            where: { isActive: true },
            include: {
                subscriptionLicenses: {
                    where: { isActive: true },
                    include: {
                        subscription: {
                            include: {
                                tenant: {
                                    select: {
                                        id: true,
                                        name: true,
                                        status: true,
                                    },
                                },
                            },
                        },
                    },
                },
            },
        })

        const adoption = licenseTypes.map((licenseType) => {
            const activeTenants = new Set(
                licenseType.subscriptionLicenses
                    .filter(sl => sl.subscription.tenant.status === 'active')
                    .map(sl => sl.subscription.tenantId)
            ).size

            const totalAssigned = licenseType.subscriptionLicenses.length

            return {
                module: licenseType.name,
                category: licenseType.category,
                totalAssigned,
                activeTenants,
                adoptionRate: totalAssigned > 0 ? Math.round((activeTenants / totalAssigned) * 100) : 0,
            }
        })

        return {
            adoption: adoption.sort((a, b) => b.activeTenants - a.activeTenants),
            summary: {
                totalModules: licenseTypes.length,
                totalAssignments: adoption.reduce((sum, a) => sum + a.totalAssigned, 0),
                averageAdoption: adoption.length > 0
                    ? Math.round(adoption.reduce((sum, a) => sum + a.adoptionRate, 0) / adoption.length)
                    : 0,
            },
        }
    }

    /**
     * Get dashboard overview with all key metrics
     */
    static async getDashboardOverview() {
        const [tenantStats, subscriptionStats, licenseStats, integrationStats] = await Promise.all([
            this.getTenantStats(),
            this.getSubscriptionStats(),
            this.getLicenseStats(),
            this.getIntegrationStats(),
        ])

        return {
            tenants: tenantStats,
            subscriptions: subscriptionStats,
            licenses: licenseStats,
            integrations: integrationStats,
        }
    }

    /**
     * Get revenue projections based on active subscriptions
     */
    static async getRevenueProjections() {
        const subscriptions = await prisma.subscription.findMany({
            where: { status: 'active' },
            include: {
                tenant: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
        })

        const monthlyRevenue = subscriptions
            .filter((sub) => sub.billingCycle === 'monthly')
            .reduce((sum, sub) => sum + sub.price, 0)

        const annualRevenue = subscriptions
            .filter((sub) => sub.billingCycle === 'yearly')
            .reduce((sum, sub) => sum + sub.price, 0)

        const projectedAnnualRevenue = (monthlyRevenue * 12) + annualRevenue

        return {
            current: {
                monthly: monthlyRevenue,
                annual: annualRevenue,
            },
            projected: {
                annual: projectedAnnualRevenue,
                monthly: Math.round(projectedAnnualRevenue / 12),
            },
            breakdown: {
                monthlySubscriptions: subscriptions.filter((sub) => sub.billingCycle === 'monthly').length,
                annualSubscriptions: subscriptions.filter((sub) => sub.billingCycle === 'yearly').length,
            },
        }
    }

    /**
     * Get tenant growth metrics over time
     */
    static async getTenantGrowthMetrics(days: number = 30) {
        const startDate = new Date()
        startDate.setDate(startDate.getDate() - days)

        // Get tenants created in the period
        const newTenants = await prisma.tenant.findMany({
            where: {
                createdAt: {
                    gte: startDate,
                },
            },
            orderBy: {
                createdAt: 'asc',
            },
        })

        // Group by day
        const dailyGrowth: Record<string, number> = {}
        newTenants.forEach((tenant) => {
            const date = tenant.createdAt.toISOString().split('T')[0]
            dailyGrowth[date] = (dailyGrowth[date] || 0) + 1
        })

        // Fill in missing days with 0
        const growth = []
        for (let i = 0; i < days; i++) {
            const date = new Date()
            date.setDate(date.getDate() - (days - i - 1))
            const dateStr = date.toISOString().split('T')[0]
            growth.push({
                date: dateStr,
                count: dailyGrowth[dateStr] || 0,
            })
        }

        return {
            growth,
            summary: {
                totalNew: newTenants.length,
                averagePerDay: Math.round(newTenants.length / days),
                period: days,
            },
        }
    }
}
