import { NextRequest, NextResponse } from 'next/server'
import { ChartAnalyticsService } from '@healthai/services'

export const dynamic = 'force-dynamic'

/**
 * GET /api/analytics/dashboard/revenue-trend
 * Returns revenue trend data for charts
 */
export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams
        const period = (searchParams.get('period') as 'monthly' | 'quarterly') || 'monthly'
        const months = parseInt(searchParams.get('months') || '12')

        const service = new ChartAnalyticsService()
        const data = await service.getRevenueTrend(period, months)

        return NextResponse.json(data)
    } catch (error) {
        console.error('Revenue trend error:', error)
        return NextResponse.json(
            { error: 'Failed to fetch revenue trend' },
            { status: 500 }
        )
    }
}
