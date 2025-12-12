import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { AdministratorProvisioningServiceFixed } from '@/lib/services/administrator-provisioning-service-fixed'
import { TenantAdminPasswordService } from '@/lib/services/tenant-admin-password-service'
import { AuditService } from '@/lib/services/audit-service'

/**
 * POST /api/tenants/[id]/admins/[userId]/reset-password
 * Reset administrator password with enhanced options
 * Requirements: 5.2, 5.3, 5.4, 5.5, 5.6
 */
export const POST = withSuperAdmin(async (request: NextRequest, context: any) => {
  try {
    const params = await context.params
    const tenantId = params.id
    const userId = params.userId

    if (!tenantId || !userId) {
      return NextResponse.json(
        {
          error: {
            code: "MISSING_PARAMETERS",
            message: "Tenant ID and User ID are required",
          },
        },
        { status: 400 }
      )
    }

    // Parse request body for enhanced options
    const body = await request.json().catch(() => ({}))
    const {
      generatePassword = true,
      customPassword,
      sendEmail = true
    } = body

    // Validate inputs
    if (!generatePassword && !customPassword) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "Either generatePassword must be true or customPassword must be provided",
          },
        },
        { status: 400 }
      )
    }

    // Use the enhanced tenant admin password service
    const result = await TenantAdminPasswordService.resetTenantAdminPassword(
      tenantId,
      userId,
      {
        generatePassword,
        customPassword,
        sendEmail
      }
    )

    if (!result.success) {
      return NextResponse.json(
        {
          error: {
            code: "RESET_FAILED",
            message: result.error || "Failed to reset password",
          },
        },
        { status: 400 }
      )
    }

    // Log the action
    await AuditService.logSuperAdminAction(
      context.session.user.id,
      'reset_tenant_administrator_password',
      'tenant_administrator',
      userId,
      {
        beforeState: { tenantId },
        afterState: { 
          tenantId, 
          passwordGenerated: generatePassword,
          emailSent: result.emailSent,
          resetMethod: generatePassword ? 'generated' : 'custom'
        },
        ipAddress: request.headers.get('x-forwarded-for') || undefined,
        userAgent: request.headers.get('user-agent') || undefined,
        severity: 'warning'
      }
    )

    // Prepare response based on email sending
    const response: any = {
      success: true,
      emailSent: result.emailSent
    }

    if (result.emailSent) {
      response.message = 'Password reset successfully. New password sent via email.'
    } else {
      response.message = 'Password reset successfully.'
      response.password = result.password
      response.note = 'Please share this password securely with the administrator.'
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Error resetting administrator password:', error)
    const message = error instanceof Error ? error.message : 'Failed to reset administrator password'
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