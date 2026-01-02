import { NextRequest, NextResponse } from 'next/server'
import { TenantAnalyticsService } from '@healthai/services'

export const dynamic = 'force-dynamic'

/**
 * GET /api/analytics/tenants/health
 * Returns tenant health report
 */
export async function GET(request: NextRequest) {
    try {
        const service = new TenantAnalyticsService()
        const data = await service.getTenantHealthReport()

        return NextResponse.json(data)
    } catch (error) {
        console.error('Tenant health error:', error)
        return NextResponse.json(
            { error: 'Failed to fetch tenant health report' },
            { status: 500 }
        )
    }
}
