import { NextRequest, NextResponse } from 'next/server'
import { DashboardVisualizationService } from '@healthai/services'

export const dynamic = 'force-dynamic'

/**
 * GET /api/analytics/dashboard/subscription-distribution
 */
export async function GET(request: NextRequest) {
    try {
        const service = new DashboardVisualizationService()
        const data = await service.getSubscriptionDistribution()
        return NextResponse.json(data)
    } catch (error) {
        console.error('Subscription distribution error:', error)
        return NextResponse.json(
            { error: 'Failed to fetch subscription distribution' },
            { status: 500 }
        )
    }
}
