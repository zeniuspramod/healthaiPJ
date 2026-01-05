import { BaseAnalyticsService } from './base-analytics'
import { cacheService } from '../../shared/cache-service'

interface TenantOverviewFilters {
    status?: string[]
    organizationType?: string[]
    deploymentModel?: 'shared' | 'isolated'
    country?: string[]
    dateRange?: { from: Date; to: Date }
    page?: number
    pageSize?: number
    sortBy?: string
    sortOrder?: 'asc' | 'desc'
}

interface TenantOverviewItem {
    id: string
    name: string
    type: string
    status: string
    deploymentModel: string
    country: string
    createdAt: string
    subscription: {
        planName: string
        status: string
        mrr: number
    } | null
    metrics: {
        activeUsers: number
        totalUsers: number
        storageUsedMB: number
        lastActivityAt: string | null
    }
    healthScore: number
}

export class TenantAnalyticsService extends BaseAnalyticsService {
    /**
     * Get tenant overview with filtering and pagination
     */
    async getTenantOverview(filters: TenantOverviewFilters = {}) {
        const {
            status,
            organizationType,
            deploymentModel,
            country,
            dateRange,
            page = 1,
            pageSize = 50,
            sortBy = 'createdAt',
            sortOrder = 'desc',
        } = filters

        const cacheKey = `tenant:overview:${JSON.stringify(filters)}`

        return cacheService.getOrSet(
            cacheKey,
            async () => {
                // Build where clause
                const where: any = {}

                if (status && status.length > 0) {
                    where.status = { in: status }
                }

                if (organizationType && organizationType.length > 0) {
                    where.type = { in: organizationType }
                }

                if (deploymentModel) {
                    where.deploymentModel = deploymentModel
                }

                if (country && country.length > 0) {
                    where.country = { in: country }
                }

                if (dateRange) {
                    where.createdAt = {
                        gte: dateRange.from,
                        lte: dateRange.to,
                    }
                }

                // Get total count
                const total = await this.prisma.tenant.count({ where })

                // Get paginated tenants
                const tenants = await this.prisma.tenant.findMany({
                    where,
                    select: {
                        id: true,
                        name: true,
                        type: true,
                        status: true,
                        deploymentModel: true,
                        country: true,
                        createdAt: true,
                        subscriptions: {
                            where: { status: 'active' },
                            select: {
                                plan: {
                                    select: {
                                        name: true,
                                    },
                                },
                                status: true,
                                price: true,
                                billingCycle: true,
                            },
                            take: 1,
                        },
                        metrics: {
                            select: {
                                activeUsers: true,
                                totalUsers: true,
                                storageUsedMB: true,
                                lastActivityAt: true,
                            },
                        },
                    },
                    skip: (page - 1) * pageSize,
                    take: pageSize,
                    orderBy: { [sortBy]: sortOrder },
                })

                // Calculate health scores and format data
                const tenantsWithHealth: TenantOverviewItem[] = tenants.map((tenant) => {
                    const subscription = tenant.subscriptions?.[0] || null
                    const metrics = tenant.metrics || null

                    return {
                        id: tenant.id,
                        name: tenant.name,
                        type: tenant.type,
                        status: tenant.status,
                        deploymentModel: tenant.deploymentModel,
                        country: tenant.country || 'Unknown',
                        createdAt: tenant.createdAt.toISOString(),
                        subscription: subscription
                            ? {
                                planName: subscription.plan?.name || 'Unknown',
                                status: subscription.status,
                                mrr: this.normalizeToMonthly(
                                    subscription.price || 0,
                                    subscription.billingCycle
                                ),
                            }
                            : null,
                        metrics: {
                            activeUsers: metrics?.activeUsers || 0,
                            totalUsers: metrics?.totalUsers || 0,
                            storageUsedMB: metrics?.storageUsedMB || 0,
                            lastActivityAt: metrics?.lastActivityAt ? metrics.lastActivityAt.toISOString() : null,
                        },
                        healthScore: this.calculateTenantHealthScore(tenant, metrics),
                    }
                })

                // Get summary statistics
                const summary = await this.getTenantSummary(where)

                return {
                    tenants: tenantsWithHealth,
                    pagination: {
                        total,
                        page,
                        pageSize,
                        totalPages: Math.ceil(total / pageSize),
                    },
                    summary,
                }
            },
            180 // 3 minutes cache
        )
    }

    /**
     * Calculate tenant health score (0-100)
     */
    private calculateTenantHealthScore(tenant: any, metrics: any): number {
        let score = 100

        // Deduct points for inactivity
        if (metrics?.lastActivityAt) {
            const daysSinceActivity = Math.floor(
                (Date.now() - new Date(metrics.lastActivityAt).getTime()) /
                (1000 * 60 * 60 * 24)
            )
            if (daysSinceActivity > 30) score -= 30
            else if (daysSinceActivity > 14) score -= 15
            else if (daysSinceActivity > 7) score -= 5
        } else {
            score -= 40 // No activity recorded
        }

        // Deduct points for low user count
        if (metrics?.totalUsers === 0) score -= 20
        else if (metrics?.totalUsers < 5) score -= 10

        // Deduct points for low active user ratio
        if (metrics?.totalUsers > 0) {
            const activeRatio = metrics.activeUsers / metrics.totalUsers
            if (activeRatio < 0.3) score -= 15
            else if (activeRatio < 0.5) score -= 10
        }

        // Deduct points for status
        if (tenant.status === 'suspended') score -= 50
        else if (tenant.status === 'trial') score -= 10

        return Math.max(0, Math.min(100, this.round(score)))
    }

    /**
     * Get tenant summary statistics
     */
    private async getTenantSummary(where: any) {
        const [byStatus, byType, byDeploymentModel] = await Promise.all([
            this.prisma.tenant.groupBy({
                by: ['status'],
                _count: true,
                where,
            }),
            this.prisma.tenant.groupBy({
                by: ['type'],
                _count: true,
                where,
            }),
            this.prisma.tenant.groupBy({
                by: ['deploymentModel'],
                _count: true,
                where,
            }),
        ])

        const total = await this.prisma.tenant.count({ where })

        return {
            totalTenants: total,
            byStatus: byStatus.reduce(
                (acc, item) => {
                    acc[item.status] = item._count
                    return acc
                },
                {} as Record<string, number>
            ),
            byType: byType.reduce(
                (acc, item) => {
                    acc[item.type] = item._count
                    return acc
                },
                {} as Record<string, number>
            ),
            byDeploymentModel: byDeploymentModel.reduce(
                (acc, item) => {
                    acc[item.deploymentModel] = item._count
                    return acc
                },
                {} as Record<string, number>
            ),
        }
    }

    /**
     * Get tenant health report
     */
    async getTenantHealthReport() {
        const cacheKey = 'tenant:health-report'

        return cacheService.getOrSet(
            cacheKey,
            async () => {
                const tenants = await this.prisma.tenant.findMany({
                    where: { status: 'active' },
                    select: {
                        id: true,
                        name: true,
                        type: true,
                        createdAt: true,
                        metrics: {
                            select: {
                                activeUsers: true,
                                totalUsers: true,
                                lastActivityAt: true,
                            },
                        },
                    },
                })

                const tenantsWithHealth = tenants.map((tenant) => {
                    const metrics = tenant.metrics?.[0] || null
                    const healthScore = this.calculateTenantHealthScore(tenant, metrics)

                    let riskLevel: 'low' | 'medium' | 'high' | 'critical'
                    if (healthScore >= 80) riskLevel = 'low'
                    else if (healthScore >= 60) riskLevel = 'medium'
                    else if (healthScore >= 40) riskLevel = 'high'
                    else riskLevel = 'critical'

                    return {
                        id: tenant.id,
                        name: tenant.name,
                        type: tenant.type,
                        healthScore,
                        riskLevel,
                        lastActivityAt: metrics?.lastActivityAt?.toISOString() || null,
                        activeUsers: metrics?.activeUsers || 0,
                        totalUsers: metrics?.totalUsers || 0,
                    }
                })

                // Sort by health score (lowest first - most at risk)
                tenantsWithHealth.sort((a, b) => a.healthScore - b.healthScore)

                const distribution = {
                    healthy: tenantsWithHealth.filter((t) => t.healthScore >= 80).length,
                    warning: tenantsWithHealth.filter(
                        (t) => t.healthScore >= 60 && t.healthScore < 80
                    ).length,
                    atRisk: tenantsWithHealth.filter(
                        (t) => t.healthScore >= 40 && t.healthScore < 60
                    ).length,
                    critical: tenantsWithHealth.filter((t) => t.healthScore < 40).length,
                }

                return {
                    tenants: tenantsWithHealth,
                    distribution,
                    totalTenants: tenantsWithHealth.length,
                }
            },
            180 // 3 minutes cache
        )
    }
}
