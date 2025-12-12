import { dbConnectionManager } from '@/lib/services/database-connection-manager'

export class AnalyticsService {
    /**
     * Get tenant growth metrics over time
     * NOTE: This method should be called from Super Admin context
     */
    static async getTenantGrowthMetrics(adminTenantId: string = 'system', days: number = 30) {
        // Get database connection (using system/admin context for cross-tenant analytics)
        const connection = await dbConnectionManager.getConnection(adminTenantId)
        const prisma = connection.client
        const startDate = new Date()
        startDate.setDate(startDate.getDate() - days)

        // Get tenants created in the period
        const tenants = await prisma.tenant.findMany({
            where: {
                createdAt: {
                    gte: startDate,
                },
            },
            select: {
                id: true,
                createdAt: true,
                status: true,
            },
            orderBy: {
                createdAt: 'asc',
            },
        })

        // Group by date
        const groupedByDate = tenants.reduce(
            (acc, tenant) => {
                const date = tenant.createdAt.toISOString().split('T')[0]
                if (!acc[date]) {
                    acc[date] = { date, count: 0, active: 0, trial: 0, suspended: 0 }
                }
                acc[date].count++
                if (tenant.status === 'active') acc[date].active++
                if (tenant.status === 'trial') acc[date].trial++
                if (tenant.status === 'suspended') acc[date].suspended++
                return acc
            },
            {} as Record<string, any>
        )

        return {
            period: { days, startDate, endDate: new Date() },
            data: Object.values(groupedByDate),
            summary: {
                totalNew: tenants.length,
                active: tenants.filter((t) => t.status === 'active').length,
                trial: tenants.filter((t) => t.status === 'trial').length,
                suspended: tenants.filter((t) => t.status === 'suspended').length,
            },
        }
    }

    /**
     * Get license utilization across all tenants
     */
    static async getLicenseUtilization() {
        // Get all license types with assignment counts
        const licenseTypes = await prisma.licenseType.findMany({
            where: { isActive: true },
            include: {
                subscriptionLicenses: {
                    include: {
                        subscription: true,
                    },
                },
            },
        })

        const totalTenants = await prisma.tenant.count({
            where: { status: { in: ['active', 'trial'] } },
        })

        const utilization = licenseTypes.map((licenseType) => {
            const activeAssignments = licenseType.subscriptionLicenses.filter(
                (sl: any) => sl.subscription.status === 'active' && sl.subscription.endDate >= new Date()
            ).length

            return {
                key: licenseType.key,
                name: licenseType.name,
                category: licenseType.category,
                totalAssignments: activeAssignments,
                utilizationPercentage: totalTenants > 0 ? (activeAssignments / totalTenants) * 100 : 0,
            }
        })

        return {
            totalTenants,
            licenses: utilization,
            summary: {
                mostUsed: utilization.sort((a, b) => b.totalAssignments - a.totalAssignments)[0],
                leastUsed: utilization.sort((a, b) => a.totalAssignments - b.totalAssignments)[0],
                averageUtilization:
                    utilization.reduce((sum, l) => sum + l.utilizationPercentage, 0) / utilization.length || 0,
            },
        }
    }

    /**
     * Get module adoption statistics
     */
    static async getModuleAdoption() {
        const modules = ['inpatient', 'outpatient', 'pharmacy', 'laboratory', 'telehealth', 'surgery', 'referrals']

        const adoption = await Promise.all(
            modules.map(async (moduleKey) => {
                const licenseType = await prisma.licenseType.findUnique({
                    where: { key: moduleKey },
                    include: {
                        subscriptionLicenses: {
                            include: {
                                subscription: true,
                            },
                        },
                    },
                })

                if (!licenseType) return null

                const activeAssignments = licenseType.subscriptionLicenses.filter(
                    (sl: any) => sl.subscription.status === 'active' && sl.subscription.endDate >= new Date()
                ).length

                return {
                    module: moduleKey,
                    name: licenseType.name,
                    tenantsUsing: activeAssignments,
                }
            })
        )

        const totalTenants = await prisma.tenant.count({
            where: { status: { in: ['active', 'trial'] } },
        })

        return {
            totalTenants,
            modules: adoption.filter((m) => m !== null),
            summary: {
                mostAdopted: adoption.filter((m) => m !== null).sort((a, b) => b!.tenantsUsing - a!.tenantsUsing)[0],
                leastAdopted: adoption.filter((m) => m !== null).sort((a, b) => a!.tenantsUsing - b!.tenantsUsing)[0],
            },
        }
    }

    /**
     * Get revenue projections based on subscriptions
     */
    static async getRevenueProjections() {
        const subscriptions = await prisma.subscription.findMany({
            where: {
                status: 'active',
            },
            include: {
                tenant: {
                    select: {
                        name: true,
                    },
                },
            },
        })

        // Simple revenue calculation (in production, use actual pricing data)
        const planPricing: Record<string, number> = {
            'Enterprise Trial': 0,
            Basic: 99,
            Professional: 299,
            Enterprise: 999,
        }

        const monthlyRevenue = subscriptions.reduce((sum, sub) => {
            const price = planPricing[sub.planName] || 0
            return sum + price
        }, 0)

        const annualRevenue = monthlyRevenue * 12

        // Calculate upcoming renewals
        const next30Days = new Date()
        next30Days.setDate(next30Days.getDate() + 30)

        const upcomingRenewals = subscriptions.filter((sub) => sub.endDate <= next30Days && sub.autoRenew).length

        return {
            monthlyRevenue,
            annualRevenue,
            activeSubscriptions: subscriptions.length,
            upcomingRenewals,
            byPlan: Object.entries(
                subscriptions.reduce(
                    (acc, sub) => {
                        if (!acc[sub.planName]) {
                            acc[sub.planName] = { count: 0, revenue: 0 }
                        }
                        acc[sub.planName].count++
                        acc[sub.planName].revenue += planPricing[sub.planName] || 0
                        return acc
                    },
                    {} as Record<string, { count: number; revenue: number }>
                )
            ).map(([plan, data]) => ({
                plan,
                subscriptions: data.count,
                monthlyRevenue: data.revenue,
            })),
        }
    }

    /**
     * Get user activity metrics across all tenants
     */
    static async getUserActivityMetrics() {
        const [totalUsers, activeUsers, tenantMetrics] = await Promise.all([
            prisma.user.count(),
            prisma.user.count({ where: { isActive: true } }),
            prisma.tenantMetrics.findMany({
                include: {
                    tenant: {
                        select: {
                            name: true,
                            status: true,
                        },
                    },
                },
            }),
        ])

        const totalTenants = await prisma.tenant.count({
            where: { status: { in: ['active', 'trial'] } },
        })

        return {
            totalUsers,
            activeUsers,
            inactiveUsers: totalUsers - activeUsers,
            averageUsersPerTenant: totalTenants > 0 ? totalUsers / totalTenants : 0,
            tenantActivity: tenantMetrics
                .map((metric) => ({
                    tenantName: metric.tenant.name,
                    tenantStatus: metric.tenant.status,
                    activeUsers: metric.activeUsers,
                    totalUsers: metric.totalUsers,
                    lastActivity: metric.lastActivityAt,
                }))
                .sort((a, b) => b.activeUsers - a.activeUsers)
                .slice(0, 10), // Top 10 most active tenants
        }
    }

    /**
     * Get comprehensive dashboard overview
     */
    static async getDashboardOverview() {
        const [tenantStats, userStats, subscriptionStats, licenseStats] = await Promise.all([
            // Tenant statistics
            prisma.tenant.groupBy({
                by: ['status'],
                _count: true,
            }),
            // User statistics
            prisma.user.aggregate({
                _count: true,
                where: { isActive: true },
            }),
            // Subscription statistics
            prisma.subscription.groupBy({
                by: ['status'],
                _count: true,
            }),
            // License statistics
            prisma.subscriptionLicense.count({
                where: {
                    subscription: {
                        status: 'active',
                        endDate: { gte: new Date() },
                    },
                },
            }),
        ])

        // Get expiring subscriptions (next 30 days)
        const next30Days = new Date()
        next30Days.setDate(next30Days.getDate() + 30)

        const expiringSubscriptions = await prisma.subscription.count({
            where: {
                status: 'active',
                endDate: {
                    gte: new Date(),
                    lte: next30Days,
                },
            },
        })

        return {
            tenants: {
                total: tenantStats.reduce((sum, stat) => sum + stat._count, 0),
                byStatus: tenantStats.map((stat) => ({
                    status: stat.status,
                    count: stat._count,
                })),
            },
            users: {
                total: userStats._count,
            },
            subscriptions: {
                total: subscriptionStats.reduce((sum, stat) => sum + stat._count, 0),
                byStatus: subscriptionStats.map((stat) => ({
                    status: stat.status,
                    count: stat._count,
                })),
                expiringSoon: expiringSubscriptions,
            },
            licenses: {
                totalAssignments: licenseStats,
            },
        }
    }
}
