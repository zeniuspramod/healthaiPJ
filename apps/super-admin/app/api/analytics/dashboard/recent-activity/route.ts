import { NextRequest, NextResponse } from 'next/server'
import { DashboardVisualizationService } from '@healthai/services'

export const dynamic = 'force-dynamic'

/**
 * GET /api/analytics/dashboard/recent-activity
 */
export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams
        const limit = parseInt(searchParams.get('limit') || '20')

        const service = new DashboardVisualizationService()
        const data = await service.getRecentActivity(limit)
        return NextResponse.json(data)
    } catch (error) {
        console.error('Recent activity error:', error)
        return NextResponse.json(
            { error: 'Failed to fetch recent activity' },
            { status: 500 }
        )
    }
}
