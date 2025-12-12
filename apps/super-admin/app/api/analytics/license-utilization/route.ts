import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { AnalyticsService } from '@/lib/services/analytics-service'

// GET /api/super-admin/analytics/license-utilization - Get license utilization
export const GET = withSuperAdmin(async (request: NextRequest) => {
    try {
        const utilization = await AnalyticsService.getLicenseUtilization()
        return NextResponse.json(utilization)
    } catch (error) {
        console.error('Error fetching license utilization:', error)
        return NextResponse.json(
            { error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch license utilization' } },
            { status: 500 }
        )
    }
})
