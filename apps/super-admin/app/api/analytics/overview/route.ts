import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { AnalyticsService } from '@/lib/services/analytics-service'

// GET /api/super-admin/analytics/overview - Get dashboard overview
export const GET = withSuperAdmin(async (request: NextRequest) => {
    try {
        const overview = await AnalyticsService.getDashboardOverview()
        return NextResponse.json(overview)
    } catch (error) {
        console.error('Error fetching analytics overview:', error)
        return NextResponse.json(
            { error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch analytics overview' } },
            { status: 500 }
        )
    }
})
