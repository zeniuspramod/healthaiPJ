import { NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { prisma } from '@/lib/db'

/**
 * GET /api/super-admin/tenants/[id]/database-status
 * Get tenant's database strategy, connection status, and health check results
 */
export const GET = withSuperAdmin(async (request: Request, context: any) => {
  try {
    const params = await context.params
    const tenantId = params.id

    // Get tenant with database instance
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        databaseInstance: true,
      },
    })

    if (!tenant) {
      return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'Tenant not found' } }, { status: 404 })
    }

    // Build response based on database strategy
    const response: any = {
      tenantId: tenant.id,
      tenantName: tenant.name,
      deploymentModel: tenant.deploymentModel,
    }

    if (tenant.deploymentModel === 'shared') {
      response.connectionStatus = 'connected'
      response.databaseType = 'shared'
      response.isolationMethod = 'tenant_id_filter'
    } else if (tenant.deploymentModel === 'isolated' && tenant.databaseInstance) {
      const dbInstance = tenant.databaseInstance
      response.connectionStatus = dbInstance.status === 'active' ? 'connected' : dbInstance.status
      response.databaseType = 'isolated'
      response.databaseInstance = {
        id: dbInstance.id,
        host: dbInstance.host,
        port: dbInstance.port,
        database: dbInstance.database,
        status: dbInstance.status,
        version: dbInstance.version,
        createdAt: dbInstance.createdAt,
        updatedAt: dbInstance.updatedAt,
      }
    } else {
      // Isolated deployment but no instance (error state)
      response.connectionStatus = 'error'
      response.databaseType = 'isolated'
      response.error = 'Database instance not found for isolated deployment'
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Error fetching database status:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch database status' } },
      { status: 500 }
    )
  }
})
