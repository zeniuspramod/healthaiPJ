import { NextRequest, NextResponse } from 'next/server'
import { DashboardAnalyticsService } from '@healthai/services'

export const dynamic = 'force-dynamic'

/**
 * GET /api/analytics/dashboard/overview
 * Returns dashboard overview metrics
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

        const service = new DashboardAnalyticsService()
        const data = await service.getOverview(dateRange)

        return NextResponse.json(data)
    } catch (error) {
        console.error('Dashboard overview error:', error)
        return NextResponse.json(
            { error: 'Failed to fetch dashboard overview' },
            { status: 500 }
        )
    }
}
