import { NextRequest, NextResponse } from 'next/server'
import { RevenueAnalyticsService } from '@healthai/services'

export const dynamic = 'force-dynamic'

/**
 * GET /api/analytics/revenue/subscriptions
 */
export async function GET(request: NextRequest) {
    try {
        const service = new RevenueAnalyticsService()
        const data = await service.getSubscriptionMetrics()

        return NextResponse.json(data)
    } catch (error) {
        console.error('Subscription metrics error:', error)
        return NextResponse.json(
            { error: 'Failed to fetch subscription metrics' },
            { status: 500 }
        )
    }
}
