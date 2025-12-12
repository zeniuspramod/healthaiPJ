import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { AnalyticsService } from '@/lib/services/analytics-service'

// GET /api/super-admin/analytics/tenant-growth - Get tenant growth metrics
export const GET = withSuperAdmin(async (request: NextRequest) => {
    try {
        const searchParams = request.nextUrl.searchParams
        const days = parseInt(searchParams.get('days') || '30')

        const growth = await AnalyticsService.getTenantGrowthMetrics(days)
        return NextResponse.json(growth)
    } catch (error) {
        console.error('Error fetching tenant growth:', error)
        return NextResponse.json(
            { error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch tenant growth metrics' } },
            { status: 500 }
        )
    }
})
