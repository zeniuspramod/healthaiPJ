import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { AuditService, withRateLimit, RateLimitPresets } from '@healthai/services'

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

// No request body validation needed for this endpoint

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

type RouteContext = {
  params: Promise<{
    id: string // tenantId
    userId: string // administratorId
  }>
  session: {
    user: {
      id: string
    }
  }
}

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * POST /api/tenants/[id]/admins/[userId]/reset-password
 *
 * Description: Reset administrator password by sending a password reset email
 *
 * Authentication: Required (Super Admin only)
 * Authorization: Super Admin
 *
 * Request:
 * - Params: tenantId (id), userId
 *
 * Response:
 * - 200: Password reset email sent successfully
 *   - { success: true, emailSent: true, expiresAt: Date, message: string }
 * - 400: Missing parameters
 * - 404: Administrator not found
 * - 500: Server error
 *
 * Rate Limit: 30 requests per minute (userManagement preset)
 *
 * Requirements: 5.2, 5.3, 5.4, 5.5, 5.6
 */
async function resetPasswordHandler(
  request: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  try {
    // ------------------------------------------------------------------------
    // Step 1: Extract and Validate Parameters
    // ------------------------------------------------------------------------
    const params = await context.params
    const tenantId = params.id
    const userId = params.userId

    if (!tenantId || !userId) {
      return NextResponse.json(
        {
          error: 'Missing parameters',
          message: 'Tenant ID and User ID are required',
        },
        { status: 400 }
      )
    }

    // ------------------------------------------------------------------------
    // Step 2: Call Service Layer
    // ------------------------------------------------------------------------
    const result = await import('@healthai/services').then((m) =>
      m.AdministratorProvisioningService.resetPassword(tenantId, userId)
    )

    // ------------------------------------------------------------------------
    // Step 3: Audit Logging
    // ------------------------------------------------------------------------
    await AuditService.logSuperAdminAction(
      context.session.user.id,
      'reset_tenant_administrator_password',
      'tenant_administrator',
      userId,
      {
        beforeState: { tenantId },
        afterState: {
          tenantId,
          resetMethod: 'email_link',
          expiresAt: result.expiresAt,
        },
        ipAddress: request.headers.get('x-forwarded-for') || undefined,
        userAgent: request.headers.get('user-agent') || undefined,
        severity: 'warning',
      }
    )

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json({
      success: true,
      emailSent: true,
      expiresAt: result.expiresAt,
      message: 'Password reset link sent successfully',
      note: 'Administrator will receive an email with password reset instructions',
    })
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error('[API] Error resetting administrator password:', error)

    if (error instanceof Error) {
      if (error.message.includes('not found')) {
        return NextResponse.json(
          {
            error: 'Not found',
            message: 'Administrator not found',
          },
          { status: 404 }
        )
      }

      return NextResponse.json(
        {
          error: 'Internal server error',
          message: error.message,
        },
        { status: 500 }
      )
    }

    return NextResponse.json(
      {
        error: 'Internal server error',
        message: 'Failed to reset administrator password',
      },
      { status: 500 }
    )
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Export handler with authentication and rate limiting
 * Uses userManagement preset: 30 requests per minute
 */
export const POST = withRateLimit(
  withSuperAdmin(resetPasswordHandler),
  RateLimitPresets.userManagement
)
