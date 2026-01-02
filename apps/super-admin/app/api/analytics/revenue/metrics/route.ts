import { NextRequest, NextResponse } from 'next/server'
import { RevenueAnalyticsService } from '@healthai/services'

export const dynamic = 'force-dynamic'

/**
 * GET /api/analytics/revenue/metrics
 */
export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams
        const fromParam = searchParams.get('from')
        const toParam = searchParams.get('to')

        let dateRange: { from: Date; to: Date } | undefined

        if (fromParam && toParam) {
            dateRange = {
                from: new Date(fromParam),
                to: new Date(toParam),
            }
        }

        const service = new RevenueAnalyticsService()
        const data = await service.getRevenueMetrics(dateRange)

        return NextResponse.json(data)
    } catch (error) {
        console.error('Revenue metrics error:', error)
        return NextResponse.json(
            { error: 'Failed to fetch revenue metrics' },
            { status: 500 }
        )
    }
}
