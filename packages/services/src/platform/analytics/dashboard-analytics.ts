import { BaseAnalyticsService } from './base-analytics'
import { cacheService } from '../../shared/cache-service'

interface DashboardMetrics {
    totalTenants: {
        value: number
        change: number
        trend: 'up' | 'down' | 'stable'
        byStatus: Record<string, number>
    }
    activeSubscriptions: {
        value: number
        change: number
        trend: 'up' | 'down' | 'stable'
        expiringSoon: number
    }
    platformRevenue: {
        mrr: number
        arr: number
        change: number
        trend: 'up' | 'down' | 'stable'
    }
    systemHealth: {
        score: number
        status: 'healthy' | 'warning' | 'critical'
        activeIntegrations: number
        securityEvents: number
    }
    licenseUtilization: {
        assigned: number
        active: number
        utilizationRate: number
    }
    platformIntegrations: {
        total: number
        active: number
        healthy: number
        degraded: number
    }
}

export class DashboardAnalyticsService extends BaseAnalyticsService {
    /**
     * Get dashboard overview metrics
     */
    async getOverview(dateRange?: { from: Date; to: Date }): Promise<{
        metrics: DashboardMetrics
        timestamp: string
    }> {
        const cacheKey = `dashboard:overview:${dateRange?.from?.toISOString()}-${dateRange?.to?.toISOString()}`

        return cacheService.getOrSet(
            cacheKey,
            async () => {
                const [
                    tenantMetrics,
                    subscriptionMetrics,
                    revenueMetrics,
                    licenseMetrics,
                    integrationMetrics,
                    securityEventCount,
                ] = await Promise.all([
                    this.getTenantMetrics(dateRange),
                    this.getSubscriptionMetrics(dateRange),
                    this.getRevenueMetrics(dateRange),
                    this.getLicenseMetrics(),
                    this.getIntegrationMetrics(),
                    this.getSecurityEventCount(),
                ])

                return {
                    metrics: {
                        totalTenants: tenantMetrics,
                        activeSubscriptions: subscriptionMetrics,
                        platformRevenue: revenueMetrics,
                        licenseUtilization: licenseMetrics,
                        platformIntegrations: integrationMetrics,
                        systemHealth: this.calculateSystemHealth(
                            integrationMetrics,
                            securityEventCount
                        ),
                    },
                    timestamp: new Date().toISOString(),
                }
            },
            300 // 5 minutes cache
        )
    }

    /**
     * Get tenant metrics
     */
    private async getTenantMetrics(dateRange?: { from: Date; to: Date }) {
        const where = dateRange
            ? {
                createdAt: {
                    gte: dateRange.from,
                    lte: dateRange.to,
                },
            }
            : {}

        const [total, byStatus, previousPeriodCount] = await Promise.all([
            this.prisma.tenant.count({ where }),
            this.prisma.tenant.groupBy({
                by: ['status'],
                _count: true,
                where,
            }),
            this.getPreviousPeriodTenantCount(dateRange),
        ])

        const statusMap = byStatus.reduce(
            (acc, item) => {
                acc[item.status] = item._count
                return acc
            },
            {} as Record<string, number>
        )

        const change = this.calculateChange(total, previousPeriodCount)

        return {
            value: total,
            change,
            trend: this.getTrend(change),
            byStatus: statusMap,
        }
    }

    /**
     * Get subscription metrics
     */
    private async getSubscriptionMetrics(dateRange?: { from: Date; to: Date }) {
        const now = new Date()
        const thirtyDaysFromNow = new Date()
        thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30)

        const [activeCount, expiringSoon, previousPeriodCount] = await Promise.all([
            this.prisma.subscription.count({
                where: {
                    status: 'active',
                    ...(dateRange && {
                        startDate: {
                            gte: dateRange.from,
                            lte: dateRange.to,
                        },
                    }),
                },
            }),
            this.prisma.subscription.count({
                where: {
                    status: 'active',
                    endDate: {
                        gte: now,
                        lte: thirtyDaysFromNow,
                    },
                },
            }),
            this.getPreviousPeriodSubscriptionCount(dateRange),
        ])

        const change = this.calculateChange(activeCount, previousPeriodCount)

        return {
            value: activeCount,
            change,
            trend: this.getTrend(change),
            expiringSoon,
        }
    }

    /**
     * Get revenue metrics (MRR/ARR)
     */
    private async getRevenueMetrics(dateRange?: { from: Date; to: Date }) {
        const activeSubscriptions = await this.prisma.subscription.findMany({
            where: {
                status: 'active',
                ...(dateRange && {
                    startDate: {
                        lte: dateRange.to,
                    },
                }),
            },
            select: {
                price: true,
                billingCycle: true,
            },
        })

        const mrr = activeSubscriptions.reduce((sum, sub) => {
            return sum + this.normalizeToMonthly(sub.price, sub.billingCycle)
        }, 0)

        const arr = mrr * 12

        const previousMRR = await this.getPreviousPeriodMRR(dateRange)
        const change = this.calculateChange(mrr, previousMRR)

        return {
            mrr: this.round(mrr),
            arr: this.round(arr),
            change,
            trend: this.getTrend(change),
        }
    }

    /**
     * Get license utilization metrics
     */
    private async getLicenseMetrics() {
        const [assigned, usageLogs] = await Promise.all([
            this.prisma.subscriptionLicense.count({
                where: { isActive: true },
            }),
            this.prisma.licenseUsageLog.groupBy({
                by: ['licenseTypeId'],
                _count: true,
                where: {
                    timestamp: {
                        gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
                    },
                },
            }),
        ])

        const active = usageLogs.length
        const utilizationRate = assigned > 0 ? (active / assigned) * 100 : 0

        return {
            assigned,
            active,
            utilizationRate: this.round(utilizationRate),
        }
    }

    /**
     * Get platform integration metrics
     */
    private async getIntegrationMetrics() {
        const integrations = await this.prisma.platformIntegration.groupBy({
            by: ['status', 'healthStatus'],
            _count: true,
        })

        const total = integrations.reduce((sum, item) => sum + item._count, 0)
        const active = integrations
            .filter((item) => item.status === 'active')
            .reduce((sum, item) => sum + item._count, 0)
        const healthy = integrations
            .filter((item) => item.healthStatus === 'healthy')
            .reduce((sum, item) => sum + item._count, 0)
        const degraded = integrations
            .filter((item) => item.healthStatus === 'degraded')
            .reduce((sum, item) => sum + item._count, 0)

        return {
            total,
            active,
            healthy,
            degraded,
        }
    }

    /**
     * Get security event count (last 24 hours)
     */
    private async getSecurityEventCount(): Promise<number> {
        const yesterday = new Date()
        yesterday.setDate(yesterday.getDate() - 1)

        return this.prisma.securityEvent.count({
            where: {
                timestamp: {
                    gte: yesterday,
                },
            },
        })
    }

    /**
     * Calculate system health score
     */
    private calculateSystemHealth(
        integrations: { total: number; active: number; healthy: number; degraded: number },
        securityEvents: number
    ): {
        score: number
        status: 'healthy' | 'warning' | 'critical'
        activeIntegrations: number
        securityEvents: number
    } {
        let score = 100

        // Deduct points for unhealthy integrations
        if (integrations.total > 0) {
            const healthyRate = integrations.healthy / integrations.total
            score -= (1 - healthyRate) * 30
        }

        // Deduct points for security events
        if (securityEvents > 10) score -= 20
        else if (securityEvents > 5) score -= 10
        else if (securityEvents > 0) score -= 5

        score = Math.max(0, Math.min(100, score))

        let status: 'healthy' | 'warning' | 'critical'
        if (score >= 80) status = 'healthy'
        else if (score >= 60) status = 'warning'
        else status = 'critical'

        return {
            score: this.round(score),
            status,
            activeIntegrations: integrations.active,
            securityEvents,
        }
    }

    /**
     * Helper methods for previous period comparisons
     */
    private async getPreviousPeriodTenantCount(
        dateRange?: { from: Date; to: Date }
    ): Promise<number> {
        const previousPeriod = this.getPreviousPeriod(dateRange)
        return this.prisma.tenant.count({
            where: {
                createdAt: {
                    gte: previousPeriod.from,
                    lte: previousPeriod.to,
                },
            },
        })
    }

    private async getPreviousPeriodSubscriptionCount(
        dateRange?: { from: Date; to: Date }
    ): Promise<number> {
        const previousPeriod = this.getPreviousPeriod(dateRange)
        return this.prisma.subscription.count({
            where: {
                status: 'active',
                startDate: {
                    gte: previousPeriod.from,
                    lte: previousPeriod.to,
                },
            },
        })
    }

    private async getPreviousPeriodMRR(
        dateRange?: { from: Date; to: Date }
    ): Promise<number> {
        const previousPeriod = this.getPreviousPeriod(dateRange)

        const subscriptions = await this.prisma.subscription.findMany({
            where: {
                status: 'active',
                startDate: {
                    lte: previousPeriod.to,
                },
            },
            select: {
                price: true,
                billingCycle: true,
            },
        })

        return subscriptions.reduce((sum, sub) => {
            return sum + this.normalizeToMonthly(sub.price, sub.billingCycle)
        }, 0)
    }
}
