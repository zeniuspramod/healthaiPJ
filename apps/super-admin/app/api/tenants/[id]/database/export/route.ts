import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { DatabaseConfigurationService } from '@/lib/services/database-configuration-service'
import { prisma } from '@/lib/db'

/**
 * POST /api/tenants/[id]/database/export
 * Export database configuration for backup purposes
 */
export const POST = withSuperAdmin(async (request: NextRequest, context: any) => {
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
        { error: { code: 'INVALID_OPERATION', message: 'Configuration export is only available for isolated deployments' } },
        { status: 400 }
      )
    }

    // Export configuration
    const exportData = await DatabaseConfigurationService.exportConfiguration(
      tenantId,
      context.session.user.id
    )

    // Set headers for file download
    const filename = `database-config-${tenant.name}-${new Date().toISOString().split('T')[0]}.json`
    
    return new NextResponse(JSON.stringify(exportData, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    })
  } catch (error) {
    console.error('Error exporting database configuration:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to export database configuration' } },
      { status: 500 }
    )
  }
})