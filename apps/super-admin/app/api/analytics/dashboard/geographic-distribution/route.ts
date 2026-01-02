import { NextRequest, NextResponse } from 'next/server'
import { DashboardVisualizationService } from '@healthai/services'

export const dynamic = 'force-dynamic'

/**
 * GET /api/analytics/dashboard/geographic-distribution
 */
export async function GET(request: NextRequest) {
    try {
        const service = new DashboardVisualizationService()
        const data = await service.getGeographicDistribution()
        return NextResponse.json(data)
    } catch (error) {
        console.error('Geographic distribution error:', error)
        return NextResponse.json(
            { error: 'Failed to fetch geographic distribution' },
            { status: 500 }
        )
    }
}
