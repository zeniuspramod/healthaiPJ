import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { AnalyticsService } from '@/lib/services/analytics-service'

// GET /api/super-admin/analytics/revenue - Get revenue projections
export const GET = withSuperAdmin(async (request: NextRequest) => {
    try {
        const revenue = await AnalyticsService.getRevenueProjections()
        return NextResponse.json(revenue)
    } catch (error) {
        console.error('Error fetching revenue projections:', error)
        return NextResponse.json(
            { error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch revenue projections' } },
            { status: 500 }
        )
    }
})
