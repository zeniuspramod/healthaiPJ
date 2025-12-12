import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { DatabaseConfigurationService } from '@/lib/services/database-configuration-service'
import { prisma } from '@/lib/db'

/**
 * GET /api/tenants/[id]/database/health
 * Get database health metrics for an isolated deployment tenant
 */
export const GET = withSuperAdmin(async (request: NextRequest, context: any) => {
  try {
    const params = await context.params
    const tenantId = params.id

    // Verify tenant exists and is isolated deployment
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        name: true,
        deploymentModel: true,
      },
    })

    if (!tenant) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Tenant not found' } },
        { status: 404 }
      )
    }

    if (tenant.deploymentModel !== 'isolated') {
      return NextResponse.json(
        { error: { code: 'INVALID_OPERATION', message: 'Health metrics are only available for isolated deployments' } },
        { status: 400 }
      )
    }

    // Get database configuration
    const configuration = await DatabaseConfigurationService.getConfiguration(tenantId)
    if (!configuration) {
      return NextResponse.json(
        { error: { code: 'NOT_CONFIGURED', message: 'Database configuration not found' } },
        { status: 404 }
      )
    }

    // Get health metrics
    const healthMetrics = await DatabaseConfigurationService.getHealthMetrics(configuration)

    return NextResponse.json({
      tenantId: tenant.id,
      tenantName: tenant.name,
      healthMetrics,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Error fetching database health metrics:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch database health metrics' } },
      { status: 500 }
    )
  }
})