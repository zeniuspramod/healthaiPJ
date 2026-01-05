import { BaseAnalyticsService } from './base-analytics'
import { cacheService } from '../../shared/cache-service'

interface SubscriptionDistribution {
    byPlan: Array<{ name: string; value: number; percentage: number }>
    byBillingCycle: Array<{ name: string; value: number; percentage: number }>
    total: number
}

interface GeographicDistribution {
    byCountry: Array<{ country: string; tenants: number; revenue: number }>
    byRegion: Array<{ region: string; tenants: number; revenue: number }>
}

interface ActivityEvent {
    id: string
    type: string
    description: string
    adminName: string
    timestamp: string
    severity: 'info' | 'warning' | 'high'
    entityType: string
    entityId: string
}

export class DashboardVisualizationService extends BaseAnalyticsService {
    /**
     * Get subscription distribution data
     */
    async getSubscriptionDistribution(): Promise<SubscriptionDistribution> {
        const cacheKey = 'dashboard:subscription-distribution'

        return cacheService.getOrSet(
            cacheKey,
            async () => {
                const subscriptions = await this.prisma.subscription.findMany({
                    where: { status: 'active' },
                    select: {
                        plan: {
                            select: {
                                name: true,
                                planType: true,
                            },
                        },
                        billingCycle: true,
                    },
                })

                const total = subscriptions.length

                // Group by plan
                const planMap = new Map<string, number>()
                subscriptions.forEach((sub) => {
                    const planName = sub.plan?.name || 'Unknown'
                    planMap.set(planName, (planMap.get(planName) || 0) + 1)
                })

                const byPlan = Array.from(planMap.entries()).map(([name, value]) => ({
                    name,
                    value,
                    percentage: this.round((value / total) * 100),
                }))

                // Group by billing cycle
                const cycleMap = new Map<string, number>()
                subscriptions.forEach((sub) => {
                    const cycle = sub.billingCycle
                    cycleMap.set(cycle, (cycleMap.get(cycle) || 0) + 1)
                })

                const byBillingCycle = Array.from(cycleMap.entries()).map(([name, value]) => ({
                    name: name.charAt(0).toUpperCase() + name.slice(1),
                    value,
                    percentage: this.round((value / total) * 100),
                }))

                const activity = await this.getRecentActivity(5)

                return {
                    byPlan,
                    byBillingCycle,
                    // byCountry, // If needed or remove
                    // activity,  // If needed or remove
                    total,
                }

            },
            300 // 5 minutes cache
        )
    }

    /**
     * Get geographic distribution
     */
    async getGeographicDistribution(): Promise<GeographicDistribution> {
        const cacheKey = 'dashboard:geographic-distribution'

        return cacheService.getOrSet(
            cacheKey,
            async () => {
                const tenants = await this.prisma.tenant.findMany({
                    where: { status: 'active' },
                    select: {
                        country: true,
                        state: true,
                        subscriptions: {
                            where: { status: 'active' },
                            select: {
                                price: true,
                                billingCycle: true,
                            },
                            take: 1,
                        },
                    },
                })

                // Group by country
                const countryMap = new Map<string, { tenants: number; revenue: number }>()
                tenants.forEach((tenant) => {
                    const country = tenant.country || 'Unknown'
                    const existing = countryMap.get(country) || { tenants: 0, revenue: 0 }

                    const subscription = tenant.subscriptions[0]
                    const mrr = subscription
                        ? this.normalizeToMonthly(subscription.price, subscription.billingCycle)
                        : 0

                    countryMap.set(country, {
                        tenants: existing.tenants + 1,
                        revenue: existing.revenue + mrr,
                    })
                })

                const byCountry = Array.from(countryMap.entries())
                    .map(([country, data]) => ({
                        country,
                        tenants: data.tenants,
                        revenue: this.round(data.revenue),
                    }))
                    .sort((a, b) => b.tenants - a.tenants)
                    .slice(0, 10) // Top 10 countries

                // Simplified region grouping (can be enhanced)
                const regionMap = new Map<string, { tenants: number; revenue: number }>()
                tenants.forEach((tenant) => {
                    const region = this.getRegion(tenant.country || 'Unknown')
                    const existing = regionMap.get(region) || { tenants: 0, revenue: 0 }

                    const subscription = tenant.subscriptions[0]
                    const mrr = subscription
                        ? this.normalizeToMonthly(subscription.price, subscription.billingCycle)
                        : 0

                    regionMap.set(region, {
                        tenants: existing.tenants + 1,
                        revenue: existing.revenue + mrr,
                    })
                })

                const byRegion = Array.from(regionMap.entries()).map(([region, data]) => ({
                    region,
                    tenants: data.tenants,
                    revenue: this.round(data.revenue),
                }))

                return {
                    byCountry,
                    byRegion,
                }
            },
            300 // 5 minutes cache
        )
    }

    /**
     * Get recent activity events
     */
    async getRecentActivity(limit: number = 20): Promise<ActivityEvent[]> {
        const cacheKey = `dashboard:recent-activity:${limit}`

        return cacheService.getOrSet(
            cacheKey,
            async () => {
                const auditLogs = await this.prisma.auditLog.findMany({
                    take: limit,
                    orderBy: { createdAt: 'desc' },
                    select: {
                        id: true,
                        action: true,
                        entityType: true,
                        entityId: true,
                        adminId: true,
                        adminType: true,
                        createdAt: true,
                        severity: true,
                    },
                })

                // Get admin names
                const adminIds = Array.from(new Set(auditLogs.map((log) => log.adminId)))
                const admins = await this.prisma.superAdmin.findMany({
                    where: { id: { in: adminIds } },
                    select: { id: true, firstName: true, lastName: true },
                })

                const adminMap = new Map(admins.map((a) => [a.id, `${a.firstName} ${a.lastName}`]))

                return auditLogs.map((log) => ({
                    id: log.id,
                    type: log.action,
                    description: this.formatActivityDescription(log),
                    adminName: adminMap.get(log.adminId) || 'Unknown',
                    timestamp: log.createdAt.toISOString(),
                    severity: log.severity as 'info' | 'warning' | 'high',
                    entityType: log.entityType,
                    entityId: log.entityId,
                }))
            },
            60 // 1 minute cache for activity feed
        )
    }

    /**
     * Format activity description
     */
    private formatActivityDescription(log: any): string {
        const action = log.action.replace(/_/g, ' ').toLowerCase()
        const entity = log.entityType.replace(/_/g, ' ').toLowerCase()
        return `${action} ${entity}`
    }

    /**
     * Get region from country (simplified)
     */
    private getRegion(country: string): string {
        const regions: Record<string, string> = {
            US: 'North America',
            CA: 'North America',
            MX: 'North America',
            IN: 'Asia',
            CN: 'Asia',
            JP: 'Asia',
            KR: 'Asia',
            GB: 'Europe',
            DE: 'Europe',
            FR: 'Europe',
            IT: 'Europe',
            ES: 'Europe',
            AU: 'Oceania',
            NZ: 'Oceania',
            BR: 'South America',
            AR: 'South America',
        }
        return regions[country] || 'Other'
    }
}
