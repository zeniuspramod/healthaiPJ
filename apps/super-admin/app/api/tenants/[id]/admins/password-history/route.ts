import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'


/**
 * GET /api/tenants/[id]/admins/password-history
 * Get password reset history for tenant administrators
 * Requirements: 5.6
 */
export const GET = withSuperAdmin(async (request: NextRequest, context: any) => {
  try {
    const params = await context.params
    const tenantId = params.id

    if (!tenantId) {
      return NextResponse.json(
        {
          error: {
            code: "MISSING_PARAMETERS",
            message: "Tenant ID is required",
          },
        },
        { status: 400 }
      )
    }

    // Get query parameters
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    // Get password reset history from AuditService
    const { AuditService } = await import('@healthai/services')

    // Determine filters
    const filters: any = {
      action: 'reset_tenant_administrator_password',
      entityType: 'tenant_administrator'
    }

    if (userId) {
      filters.entityId = userId
    }

    // Fetch logs (using a reasonable limit, e.g. 50 most recent)
    const { logs } = await AuditService.getLogs({
      ...filters,
      page: 1,
      pageSize: 50
    })

    // Map logs to history format expected by frontend
    const history = logs.map(log => ({
      id: log.id,
      adminName: log.admin ? `${log.admin.firstName} ${log.admin.lastName}` : 'Unknown',
      actionStr: 'Password Reset', // Simplified label
      createdAt: log.createdAt,
      method: (log.afterState as any)?.resetMethod || 'unknown'
    }))

    return NextResponse.json({
      history,
      tenantId,
      userId: userId || null
    })
  } catch (error) {
    console.error('Error fetching password reset history:', error)
    const message = error instanceof Error ? error.message : 'Failed to fetch password reset history'
    return NextResponse.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message,
        },
      },
      { status: 500 }
    )
  }
})