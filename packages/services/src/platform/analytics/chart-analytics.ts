import { BaseAnalyticsService } from './base-analytics'
import { cacheService } from '../../shared/cache-service'
import { subMonths, format, startOfMonth, endOfMonth } from 'date-fns'

interface RevenueTrendData {
    period: string
    mrr: number
    newRevenue: number
    expansion: number
    contraction: number
    churn: number
    netRevenue: number
}

interface TenantGrowthData {
    period: string
    newTenants: number
    churnedTenants: number
    netGrowth: number
    totalActive: number
}

export class ChartAnalyticsService extends BaseAnalyticsService {
    /**
     * Get revenue trend data for charts
     */
    async getRevenueTrend(
        period: 'monthly' | 'quarterly' = 'monthly',
        months: number = 12
    ): Promise<{
        data: RevenueTrendData[]
        summary: {
            totalMRR: number
            growth: number
            averageMRR: number
        }
    }> {
        const cacheKey = `chart:revenue-trend:${period}:${months}`

        return cacheService.getOrSet(
            cacheKey,
            async () => {
                const endDate = new Date()
                const startDate = subMonths(endDate, months)

                // Get all subscriptions within the period
                const subscriptions = await this.prisma.subscription.findMany({
                    where: {
                        OR: [
                            {
                                startDate: {
                                    gte: startDate,
                                    lte: endDate,
                                },
                            },
                            {
                                status: 'active',
                            },
                        ],
                    },
                    select: {
                        id: true,
                        startDate: true,
                        endDate: true,
                        cancellationDate: true,
                        price: true,
                        billingCycle: true,
                        status: true,
                    },
                    orderBy: {
                        startDate: 'asc',
                    },
                })

                // Generate period data
                const periodData: RevenueTrendData[] = []
                let currentDate = startOfMonth(startDate)

                while (currentDate <= endDate) {
                    const periodEnd = endOfMonth(currentDate)
                    const periodLabel = format(currentDate, 'MMM yyyy')

                    // Calculate metrics for this period
                    const newSubs = subscriptions.filter(
                        (s) =>
                            s.startDate >= currentDate &&
                            s.startDate <= periodEnd &&
                            s.status === 'active'
                    )

                    const churnedSubs = subscriptions.filter(
                        (s) =>
                            s.cancellationDate &&
                            s.cancellationDate >= currentDate &&
                            s.cancellationDate <= periodEnd
                    )

                    const activeSubs = subscriptions.filter(
                        (s) =>
                            s.status === 'active' &&
                            s.startDate <= periodEnd &&
                            (!s.endDate || s.endDate >= currentDate)
                    )

                    const newRevenue = newSubs.reduce(
                        (sum, s) => sum + this.normalizeToMonthly(s.price, s.billingCycle),
                        0
                    )

                    const churnRevenue = churnedSubs.reduce(
                        (sum, s) => sum + this.normalizeToMonthly(s.price, s.billingCycle),
                        0
                    )

                    const mrr = activeSubs.reduce(
                        (sum, s) => sum + this.normalizeToMonthly(s.price, s.billingCycle),
                        0
                    )

                    periodData.push({
                        period: periodLabel,
                        mrr: this.round(mrr),
                        newRevenue: this.round(newRevenue),
                        expansion: 0, // TODO: Track upgrades
                        contraction: 0, // TODO: Track downgrades
                        churn: this.round(churnRevenue),
                        netRevenue: this.round(newRevenue - churnRevenue),
                    })

                    currentDate = subMonths(currentDate, -1)
                }

                const totalMRR = periodData[periodData.length - 1]?.mrr || 0
                const previousMRR = periodData[periodData.length - 2]?.mrr || 0
                const growth = this.calculateChange(totalMRR, previousMRR)
                const averageMRR =
                    periodData.reduce((sum, p) => sum + p.mrr, 0) / periodData.length

                return {
                    data: periodData,
                    summary: {
                        totalMRR: this.round(totalMRR),
                        growth: this.round(growth),
                        averageMRR: this.round(averageMRR),
                    },
                }
            },
            300 // 5 minutes cache
        )
    }

    /**
     * Get tenant growth data for charts
     */
    async getTenantGrowth(
        period: 'monthly' | 'weekly' = 'monthly',
        months: number = 12
    ): Promise<{
        data: TenantGrowthData[]
        summary: {
            totalTenants: number
            growthRate: number
            churnRate: number
        }
    }> {
        const cacheKey = `chart:tenant-growth:${period}:${months}`

        return cacheService.getOrSet(
            cacheKey,
            async () => {
                const endDate = new Date()
                const startDate = subMonths(endDate, months)

                // Get all tenants
                const tenants = await this.prisma.tenant.findMany({
                    select: {
                        id: true,
                        createdAt: true,
                        status: true,
                    },
                    orderBy: {
                        createdAt: 'asc',
                    },
                })

                // Generate period data
                const periodData: TenantGrowthData[] = []
                let currentDate = startOfMonth(startDate)
                let cumulativeTotal = 0

                while (currentDate <= endDate) {
                    const periodEnd = endOfMonth(currentDate)
                    const periodLabel = format(currentDate, 'MMM yyyy')

                    // Count new tenants in this period
                    const newTenants = tenants.filter(
                        (t) => t.createdAt >= currentDate && t.createdAt <= periodEnd
                    ).length

                    // Count churned tenants (status changed to inactive)
                    // Note: This is simplified - in production you'd track status change dates
                    const churnedTenants = 0 // TODO: Track actual churn dates

                    const netGrowth = newTenants - churnedTenants
                    cumulativeTotal += netGrowth

                    periodData.push({
                        period: periodLabel,
                        newTenants,
                        churnedTenants,
                        netGrowth,
                        totalActive: cumulativeTotal,
                    })

                    currentDate = subMonths(currentDate, -1)
                }

                const totalTenants = tenants.filter((t) => t.status === 'active').length
                const firstPeriodTotal = periodData[0]?.totalActive || 0
                const lastPeriodTotal =
                    periodData[periodData.length - 1]?.totalActive || 0
                const growthRate = this.calculateChange(lastPeriodTotal, firstPeriodTotal)

                return {
                    data: periodData,
                    summary: {
                        totalTenants,
                        growthRate: this.round(growthRate),
                        churnRate: 0, // TODO: Calculate actual churn rate
                    },
                }
            },
            300 // 5 minutes cache
        )
    }
}
