import { NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { DatabaseIsolationService } from '@/lib/services/database-isolation-service'
import { AuditService } from '@/lib/services/audit-service'

/**
 * POST /api/super-admin/tenants/[id]/test-database
 * Test database connection for a tenant
 */
export const POST = withSuperAdmin(async (request: Request, context: any) => {
  try {
    const params = await context.params
    const tenantId = params.id

    // Test database connection
    const result = await DatabaseIsolationService.testDatabaseConnection(tenantId)

    // Log the test action
    await AuditService.createLog({
      adminId: context.session.user.id,
      adminType: 'super_admin',
      action: 'test_database_connection',
      entityType: 'tenant',
      entityId: tenantId,
      afterState: {
        success: result.success,
        latency: result.latency,
        error: result.error,
      },
      ipAddress: request.headers.get('x-forwarded-for') || undefined,
      userAgent: request.headers.get('user-agent') || undefined,
      severity: result.success ? 'info' : 'warning',
    })

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: result.error,
          timestamp: result.timestamp,
        },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      latency: result.latency,
      timestamp: result.timestamp,
      message: 'Database connection test successful',
    })
  } catch (error) {
    console.error('Error testing database connection:', error)
    const message = error instanceof Error ? error.message : 'Failed to test database connection'

    let statusCode = 500
    let errorCode = 'INTERNAL_ERROR'

    if (message.includes('not found')) {
      statusCode = 404
      errorCode = 'NOT_FOUND'
    }

    return NextResponse.json({ error: { code: errorCode, message } }, { status: statusCode })
  }
})
