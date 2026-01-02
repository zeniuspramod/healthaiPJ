import { NextRequest, NextResponse } from 'next/server'
import { ChartAnalyticsService } from '@healthai/services'

export const dynamic = 'force-dynamic'

/**
 * GET /api/analytics/dashboard/tenant-growth
 * Returns tenant growth data for charts
 */
export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams
        const period = (searchParams.get('period') as 'monthly' | 'weekly') || 'monthly'
        const months = parseInt(searchParams.get('months') || '12')

        const service = new ChartAnalyticsService()
        const data = await service.getTenantGrowth(period, months)

        return NextResponse.json(data)
    } catch (error) {
        console.error('Tenant growth error:', error)
        return NextResponse.json(
            { error: 'Failed to fetch tenant growth' },
            { status: 500 }
        )
    }
}
