import { NextRequest, NextResponse } from 'next/server'
import { TenantAnalyticsService } from '@healthai/services'

export const dynamic = 'force-dynamic'

/**
 * GET /api/analytics/tenants/overview
 * Returns tenant overview with filtering and pagination
 */
export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams

        // Parse filters
        const filters: any = {}

        const status = searchParams.get('status')
        if (status) filters.status = status.split(',')

        const organizationType = searchParams.get('organizationType')
        if (organizationType) filters.organizationType = organizationType.split(',')

        const deploymentModel = searchParams.get('deploymentModel')
        if (deploymentModel) filters.deploymentModel = deploymentModel

        const country = searchParams.get('country')
        if (country) filters.country = country.split(',')

        const page = parseInt(searchParams.get('page') || '1')
        const pageSize = parseInt(searchParams.get('pageSize') || '50')
        const sortBy = searchParams.get('sortBy') || 'createdAt'
        const sortOrder = (searchParams.get('sortOrder') || 'desc') as 'asc' | 'desc'

        filters.page = page
        filters.pageSize = pageSize
        filters.sortBy = sortBy
        filters.sortOrder = sortOrder

        const service = new TenantAnalyticsService()
        const data = await service.getTenantOverview(filters)

        return NextResponse.json(data)
    } catch (error) {
        console.error('Tenant overview error:', error)
        return NextResponse.json(
            { error: 'Failed to fetch tenant overview' },
            { status: 500 }
        )
    }
}
