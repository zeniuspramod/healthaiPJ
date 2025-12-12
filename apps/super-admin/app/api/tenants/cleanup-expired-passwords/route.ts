import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { TenantAdminPasswordService } from '@/lib/services/tenant-admin-password-service'
import { AuditService } from '@/lib/services/audit-service'

/**
 * POST /api/tenants/cleanup-expired-passwords
 * Clean up expired temporary passwords
 * Requirements: 5.6
 */
export const POST = withSuperAdmin(async (request: NextRequest, context: any) => {
  try {
    // Clean up expired passwords
    const cleanedCount = await TenantAdminPasswordService.cleanupExpiredPasswords()

    // Log the cleanup action
    await AuditService.logSuperAdminAction(
      context.session.user.id,
      'cleanup_expired_passwords',
      'system',
      'tenant_admin_passwords',
      {
        afterState: { cleanedCount },
        ipAddress: request.headers.get('x-forwarded-for') || undefined,
        userAgent: request.headers.get('user-agent') || undefined,
        severity: 'info'
      }
    )

    return NextResponse.json({
      success: true,
      message: `Cleaned up ${cleanedCount} expired temporary passwords`,
      cleanedCount
    })
  } catch (error) {
    console.error('Error cleaning up expired passwords:', error)
    const message = error instanceof Error ? error.message : 'Failed to cleanup expired passwords'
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