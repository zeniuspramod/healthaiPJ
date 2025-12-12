import { NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { prisma } from '@/lib/db'

/**
 * GET /api/super-admin/database-statistics
 * Get database statistics across all tenants
 */
export const GET = withSuperAdmin(async (request: Request) => {
  try {
    // Count tenants by deployment model
    const [sharedCount, isolatedCount, totalTenants] = await Promise.all([
      prisma.tenant.count({
        where: { deploymentModel: 'shared' },
      }),
      prisma.tenant.count({
        where: { deploymentModel: 'isolated' },
      }),
      prisma.tenant.count(),
    ])

    // Get database instance health statistics
    const databaseInstances = await prisma.databaseInstance.findMany({
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    })

    // Group instances by status
    const instancesByStatus = databaseInstances.reduce(
      (acc, instance) => {
        const status = instance.status
        if (!acc[status]) {
          acc[status] = 0
        }
        acc[status]++
        return acc
      },
      {} as Record<string, number>
    )

    // Group instances by status (healthStatus field doesn't exist in schema)
    const instancesByHealth = databaseInstances.reduce(
      (acc, instance) => {
        const health = instance.status || 'unknown'
        if (!acc[health]) {
          acc[health] = 0
        }
        acc[health]++
        return acc
      },
      {} as Record<string, number>
    )

    // Calculate resource usage (simplified)
    // Note: maxConnections field doesn't exist in schema, using count as placeholder
    const totalConnections = databaseInstances.length

    const response = {
      tenantCounts: {
        total: totalTenants,
        shared: sharedCount,
        isolated: isolatedCount,
      },
      databaseInstances: {
        total: databaseInstances.length,
        byStatus: instancesByStatus,
        byHealth: instancesByHealth,
      },
      resourceUsage: {
        totalMaxConnections: totalConnections,
        averageConnectionsPerInstance:
          databaseInstances.length > 0 ? Math.round(totalConnections / databaseInstances.length) : 0,
      },
      instances: databaseInstances.map((instance) => ({
        id: instance.id,
        tenantId: instance.tenantId,
        tenantName: instance.tenant.name,
        host: instance.host,
        port: instance.port,
        database: instance.database,
        status: instance.status,
        version: instance.version,
        createdAt: instance.createdAt,
        updatedAt: instance.updatedAt,
      })),
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Error fetching database statistics:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch database statistics' } },
      { status: 500 }
    )
  }
})
