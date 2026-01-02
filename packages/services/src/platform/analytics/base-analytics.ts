import { managementDb } from '@healthai/database'

/**
 * Base class for all analytics services
 * Provides common functionality like caching and database access
 */
export abstract class BaseAnalyticsService {
    protected prisma = managementDb

    /**
     * Calculate percentage change between two values
     */
    protected calculateChange(current: number, previous: number): number {
        if (previous === 0) return current > 0 ? 100 : 0
        return Math.round(((current - previous) / previous) * 100 * 10) / 10
    }

    /**
     * Determine trend direction based on change percentage
     */
    protected getTrend(change: number): 'up' | 'down' | 'stable' {
        if (change > 0) return 'up'
        if (change < 0) return 'down'
        return 'stable'
    }

    /**
     * Normalize subscription price to monthly equivalent
     */
    protected normalizeToMonthly(price: number, billingCycle: string): number {
        switch (billingCycle.toLowerCase()) {
            case 'monthly':
                return price
            case 'quarterly':
                return price / 3
            case 'annual':
            case 'yearly':
                return price / 12
            default:
                return price
        }
    }

    /**
     * Get date range for previous period (for comparison)
     */
    protected getPreviousPeriod(dateRange?: { from: Date; to: Date }): {
        from: Date
        to: Date
    } {
        if (!dateRange) {
            // Default to last 30 days
            const to = new Date()
            const from = new Date()
            from.setDate(from.getDate() - 30)

            const previousTo = new Date(from)
            const previousFrom = new Date(from)
            previousFrom.setDate(previousFrom.getDate() - 30)

            return { from: previousFrom, to: previousTo }
        }

        const duration = dateRange.to.getTime() - dateRange.from.getTime()
        const previousTo = new Date(dateRange.from)
        const previousFrom = new Date(dateRange.from.getTime() - duration)

        return { from: previousFrom, to: previousTo }
    }

    /**
     * Format number as currency
     */
    protected formatCurrency(amount: number, currency: string = 'USD'): string {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency,
        }).format(amount)
    }

    /**
     * Format number with abbreviation (K, M, B)
     */
    protected formatNumber(num: number): string {
        if (num >= 1000000000) {
            return (num / 1000000000).toFixed(1) + 'B'
        }
        if (num >= 1000000) {
            return (num / 1000000).toFixed(1) + 'M'
        }
        if (num >= 1000) {
            return (num / 1000).toFixed(1) + 'K'
        }
        return num.toString()
    }

    /**
     * Round to 2 decimal places
     */
    protected round(num: number): number {
        return Math.round(num * 100) / 100
    }
}
