import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'

import { AuditService } from '@healthai/services'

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

    // Use the shared administrator provisioning service
    const result = await import('@healthai/services').then(m =>
      m.AdministratorProvisioningService.resetTenantAdminPassword(
        tenantId,
        userId,
        {
          generate: generatePassword,
          custom: customPassword
        }
      )
    )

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
      emailSent: result.temporaryPassword && result.temporaryPassword.startsWith('http') ? true : false, // In new logic, link means email sent/initiated
      password: result.temporaryPassword, // This might be a link or a password string depending on logic
      message: 'Password reset successfully.',
      note: result.temporaryPassword.startsWith('http') ? 'Activation link sent.' : 'Use the provided password.'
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