import { NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { DatabaseIsolationService } from '@/lib/services/database-isolation-service'
import { AuditService } from '@/lib/services/audit-service'

/**
 * POST /api/super-admin/tenants/[id]/migrate-database
 * Migrate tenant from shared database to dedicated database
 */
export const POST = withSuperAdmin(async (request: Request, context: any) => {
  try {
    const params = await context.params
    const tenantId = params.id

    // Perform migration
    const result = await DatabaseIsolationService.migrateToDedicatedDatabase(tenantId)

    if (!result.success) {
      // Log failed migration
      await AuditService.createLog({
        adminId: context.session.user.id,
        adminType: 'super_admin',
        action: 'migrate_database_failed',
        entityType: 'tenant',
        entityId: tenantId,
        afterState: { errors: result.errors },
        ipAddress: request.headers.get('x-forwarded-for') || undefined,
        userAgent: request.headers.get('user-agent') || undefined,
        severity: 'critical',
      })

      return NextResponse.json(
        {
          error: {
            code: 'MIGRATION_FAILED',
            message: 'Database migration failed',
            details: result.errors,
          },
        },
        { status: 500 }
      )
    }

    // Log successful migration
    await AuditService.createLog({
      adminId: context.session.user.id,
      adminType: 'super_admin',
      action: 'migrate_database',
      entityType: 'tenant',
      entityId: tenantId,
      afterState: {
        recordsCopied: result.recordsCopied,
        duration: result.duration,
      },
      ipAddress: request.headers.get('x-forwarded-for') || undefined,
      userAgent: request.headers.get('user-agent') || undefined,
      severity: 'warning',
    })

    return NextResponse.json({
      success: true,
      message: 'Database migration completed successfully',
      recordsCopied: result.recordsCopied,
      duration: result.duration,
    })
  } catch (error) {
    console.error('Error migrating database:', error)
    const message = error instanceof Error ? error.message : 'Failed to migrate database'

    // Determine appropriate status code
    let statusCode = 500
    let errorCode = 'INTERNAL_ERROR'

    if (message.includes('not found')) {
      statusCode = 404
      errorCode = 'NOT_FOUND'
    } else if (message.includes('not using shared') || message.includes('already has')) {
      statusCode = 400
      errorCode = 'VALIDATION_ERROR'
    }

    return NextResponse.json({ error: { code: errorCode, message } }, { status: statusCode })
  }
})
