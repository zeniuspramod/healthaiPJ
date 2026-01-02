import { BaseAnalyticsService } from './base-analytics'
import { cacheService } from '../../shared/cache-service'
import { subMonths, startOfMonth, endOfMonth, format } from 'date-fns'

interface RevenueMetrics {
    mrr: number
    arr: number
    mrrGrowth: number
    churnRate: number
    expansionRevenue: number
    contractionRevenue: number
    netRevenue: number
    averageRevenuePerTenant: number
}

interface SubscriptionMetrics {
    total: number
    active: number
    trial: number
    cancelled: number
    expiring30Days: number
    newThisMonth: number
    churnedThisMonth: number
    byPlan: Array<{ planName: string; count: number; revenue: number }>
    byBillingCycle: Array<{ cycle: string; count: number; revenue: number }>
}

interface InvoiceMetrics {
    totalInvoiced: number
    totalPaid: number
    totalPending: number
    totalOverdue: number
    collectionRate: number
    averagePaymentTime: number
    byStatus: Record<string, number>
}

interface PaymentMetrics {
    totalPayments: number
    successfulPayments: number
    failedPayments: number
    successRate: number
    averagePaymentAmount: number
    byMethod: Array<{ method: string; count: number; amount: number }>
}

export class RevenueAnalyticsService extends BaseAnalyticsService {
    /**
     * Get comprehensive revenue metrics
     */
    async getRevenueMetrics(dateRange?: { from: Date; to: Date }): Promise<RevenueMetrics> {
        const cacheKey = `revenue:metrics:${dateRange?.from?.toISOString()}-${dateRange?.to?.toISOString()}`

        return cacheService.getOrSet(
            cacheKey,
            async () => {
                const now = new Date()
                const currentPeriod = dateRange || {
                    from: startOfMonth(now),
                    to: endOfMonth(now),
                }

                // Get active subscriptions
                const activeSubscriptions = await this.prisma.subscription.findMany({
                    where: {
                        status: 'active',
                        startDate: { lte: currentPeriod.to },
                    },
                    select: {
                        price: true,
                        billingCycle: true,
                        startDate: true,
                        tenant: {
                            select: { id: true },
                        },
                    },
                })

                // Calculate MRR
                const mrr = activeSubscriptions.reduce((sum, sub) => {
                    return sum + this.normalizeToMonthly(sub.price, sub.billingCycle)
                }, 0)

                const arr = mrr * 12

                // Get previous period for comparison
                const previousPeriod = this.getPreviousPeriod(dateRange)
                const previousMRR = await this.getPreviousPeriodMRR(previousPeriod)
                const mrrGrowth = this.calculateChange(mrr, previousMRR)

                // Calculate churn rate
                const churnRate = await this.calculateChurnRate(currentPeriod)

                // Get new subscriptions this period
                const newSubscriptions = await this.prisma.subscription.findMany({
                    where: {
                        startDate: {
                            gte: currentPeriod.from,
                            lte: currentPeriod.to,
                        },
                    },
                    select: { price: true, billingCycle: true },
                })

                const expansionRevenue = newSubscriptions.reduce((sum, sub) => {
                    return sum + this.normalizeToMonthly(sub.price, sub.billingCycle)
                }, 0)

                // Get churned subscriptions this period
                const churnedSubscriptions = await this.prisma.subscription.findMany({
                    where: {
                        status: 'cancelled',
                        cancellationDate: {
                            gte: currentPeriod.from,
                            lte: currentPeriod.to,
                        },
                    },
                    select: { price: true, billingCycle: true },
                })

                const contractionRevenue = churnedSubscriptions.reduce((sum, sub) => {
                    return sum + this.normalizeToMonthly(sub.price, sub.billingCycle)
                }, 0)

                const netRevenue = expansionRevenue - contractionRevenue

                // Calculate average revenue per tenant
                const activeTenantCount = new Set(activeSubscriptions.map((s) => s.tenant.id)).size
                const averageRevenuePerTenant = activeTenantCount > 0 ? mrr / activeTenantCount : 0

                return {
                    mrr: this.round(mrr),
                    arr: this.round(arr),
                    mrrGrowth: this.round(mrrGrowth),
                    churnRate: this.round(churnRate),
                    expansionRevenue: this.round(expansionRevenue),
                    contractionRevenue: this.round(contractionRevenue),
                    netRevenue: this.round(netRevenue),
                    averageRevenuePerTenant: this.round(averageRevenuePerTenant),
                }
            },
            300 // 5 minutes cache
        )
    }

    /**
     * Get subscription analytics
     */
    async getSubscriptionMetrics(): Promise<SubscriptionMetrics> {
        const cacheKey = 'revenue:subscription-metrics'

        return cacheService.getOrSet(
            cacheKey,
            async () => {
                const now = new Date()
                const startOfCurrentMonth = startOfMonth(now)
                const thirtyDaysFromNow = new Date()
                thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30)

                const [total, byStatus, byPlan, byBillingCycle] = await Promise.all([
                    this.prisma.subscription.count(),
                    this.prisma.subscription.groupBy({
                        by: ['status'],
                        _count: true,
                    }),
                    this.prisma.subscription.groupBy({
                        by: ['planId'],
                        where: { status: 'active' },
                        _count: true,
                        _sum: { price: true },
                    }),
                    this.prisma.subscription.groupBy({
                        by: ['billingCycle'],
                        where: { status: 'active' },
                        _count: true,
                        _sum: { price: true },
                    }),
                ])

                const statusMap = byStatus.reduce(
                    (acc, item) => {
                        acc[item.status] = item._count
                        return acc
                    },
                    {} as Record<string, number>
                )

                // Get expiring subscriptions
                const expiring30Days = await this.prisma.subscription.count({
                    where: {
                        status: 'active',
                        endDate: {
                            gte: now,
                            lte: thirtyDaysFromNow,
                        },
                    },
                })

                // Get new subscriptions this month
                const newThisMonth = await this.prisma.subscription.count({
                    where: {
                        startDate: {
                            gte: startOfCurrentMonth,
                        },
                    },
                })

                // Get churned subscriptions this month
                const churnedThisMonth = await this.prisma.subscription.count({
                    where: {
                        status: 'cancelled',
                        cancellationDate: {
                            gte: startOfCurrentMonth,
                        },
                    },
                })

                // Get plan names
                const planIds = byPlan.map((p) => p.planId)
                const plans = await this.prisma.subscriptionPlan.findMany({
                    where: { id: { in: planIds } },
                    select: { id: true, name: true },
                })

                const planMap = new Map(plans.map((p) => [p.id, p.name]))

                const byPlanFormatted = byPlan.map((p) => ({
                    planName: planMap.get(p.planId) || 'Unknown',
                    count: p._count,
                    revenue: this.round(p._sum.price || 0),
                }))

                const byBillingCycleFormatted = byBillingCycle.map((b) => ({
                    cycle: b.billingCycle,
                    count: b._count,
                    revenue: this.round(b._sum.price || 0),
                }))

                return {
                    total,
                    active: statusMap.active || 0,
                    trial: statusMap.trial || 0,
                    cancelled: statusMap.cancelled || 0,
                    expiring30Days,
                    newThisMonth,
                    churnedThisMonth,
                    byPlan: byPlanFormatted,
                    byBillingCycle: byBillingCycleFormatted,
                }
            },
            300 // 5 minutes cache
        )
    }

    /**
     * Get invoice metrics
     */
    async getInvoiceMetrics(dateRange?: { from: Date; to: Date }): Promise<InvoiceMetrics> {
        const cacheKey = `revenue:invoice-metrics:${dateRange?.from?.toISOString()}-${dateRange?.to?.toISOString()}`

        return cacheService.getOrSet(
            cacheKey,
            async () => {
                const where: any = {}
                if (dateRange) {
                    where.issueDate = {
                        gte: dateRange.from,
                        lte: dateRange.to,
                    }
                }

                const [invoices, byStatus] = await Promise.all([
                    this.prisma.platformInvoice.findMany({
                        where,
                        select: {
                            totalAmount: true,
                            status: true,
                            issueDate: true,
                            paidAt: true,
                            dueDate: true,
                        },
                    }),
                    this.prisma.platformInvoice.groupBy({
                        by: ['status'],
                        where,
                        _count: true,
                        _sum: { totalAmount: true },
                    }),
                ])

                const totalInvoiced = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0)
                const totalPaid = invoices
                    .filter((inv) => inv.status === 'paid')
                    .reduce((sum, inv) => sum + inv.totalAmount, 0)
                const totalPending = invoices
                    .filter((inv) => inv.status === 'pending')
                    .reduce((sum, inv) => sum + inv.totalAmount, 0)

                const now = new Date()
                const totalOverdue = invoices
                    .filter((inv) => inv.status === 'pending' && inv.dueDate < now)
                    .reduce((sum, inv) => sum + inv.totalAmount, 0)

                const collectionRate = totalInvoiced > 0 ? (totalPaid / totalInvoiced) * 100 : 0

                // Calculate average payment time
                const paidInvoices = invoices.filter((inv) => inv.paidAt)
                const averagePaymentTime =
                    paidInvoices.length > 0
                        ? paidInvoices.reduce((sum, inv) => {
                            const days = Math.floor(
                                (inv.paidAt!.getTime() - inv.issueDate.getTime()) / (1000 * 60 * 60 * 24)
                            )
                            return sum + days
                        }, 0) / paidInvoices.length
                        : 0

                const byStatusMap = byStatus.reduce(
                    (acc, item) => {
                        acc[item.status] = item._count
                        return acc
                    },
                    {} as Record<string, number>
                )

                return {
                    totalInvoiced: this.round(totalInvoiced),
                    totalPaid: this.round(totalPaid),
                    totalPending: this.round(totalPending),
                    totalOverdue: this.round(totalOverdue),
                    collectionRate: this.round(collectionRate),
                    averagePaymentTime: this.round(averagePaymentTime),
                    byStatus: byStatusMap,
                }
            },
            300 // 5 minutes cache
        )
    }

    /**
     * Calculate churn rate
     */
    private async calculateChurnRate(period: { from: Date; to: Date }): Promise<number> {
        const startOfPeriod = await this.prisma.subscription.count({
            where: {
                status: 'active',
                startDate: { lte: period.from },
            },
        })

        const churned = await this.prisma.subscription.count({
            where: {
                status: 'cancelled',
                cancellationDate: {
                    gte: period.from,
                    lte: period.to,
                },
            },
        })

        return startOfPeriod > 0 ? (churned / startOfPeriod) * 100 : 0
    }

    /**
     * Get previous period MRR
     */
    private async getPreviousPeriodMRR(period: { from: Date; to: Date }): Promise<number> {
        const subscriptions = await this.prisma.subscription.findMany({
            where: {
                status: 'active',
                startDate: { lte: period.to },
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
