import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { AnalyticsService } from '@/lib/services/analytics-service'

// GET /api/super-admin/analytics/module-adoption - Get module adoption statistics
export const GET = withSuperAdmin(async (request: NextRequest) => {
    try {
        const adoption = await AnalyticsService.getModuleAdoption()
        return NextResponse.json(adoption)
    } catch (error) {
        console.error('Error fetching module adoption:', error)
        return NextResponse.json(
            { error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch module adoption' } },
            { status: 500 }
        )
    }
})
