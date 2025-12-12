import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { prisma } from '@/lib/db'

/**
 * GET /api/tenants/[id]/database/history
 * Get database configuration change history for a tenant
 */
export const GET = withSuperAdmin(async (request: NextRequest, context: any) => {
  try {
    const params = await context.params
    const tenantId = params.id
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const pageSize = parseInt(url.searchParams.get('pageSize') || '10')
    const skip = (page - 1) * pageSize

    // Verify tenant exists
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

    // Get configuration history
    const [history, total] = await Promise.all([
      prisma.databaseConfigHistory.findMany({
        where: { tenantId },
        include: {
          changedByUser: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
        orderBy: { timestamp: 'desc' },
        skip,
        take: pageSize,
      }),
      prisma.databaseConfigHistory.count({
        where: { tenantId },
      }),
    ])

    // Format the response
    const formattedHistory = history.map((entry) => ({
      id: entry.id,
      action: entry.action,
      timestamp: entry.timestamp,
      changedBy: {
        id: entry.changedByUser.id,
        name: `${entry.changedByUser.firstName} ${entry.changedByUser.lastName}`,
        email: entry.changedByUser.email,
      },
      changes: entry.changes,
      metadata: entry.metadata,
    }))

    return NextResponse.json({
      tenantId: tenant.id,
      tenantName: tenant.name,
      history: formattedHistory,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    })
  } catch (error) {
    console.error('Error fetching database configuration history:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch configuration history' } },
      { status: 500 }
    )
  }
})