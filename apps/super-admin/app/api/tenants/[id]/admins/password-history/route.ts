import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { TenantAdminPasswordService } from '@/lib/services/tenant-admin-password-service'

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

    // Get password reset history
    const history = await TenantAdminPasswordService.getPasswordResetHistory(
      tenantId,
      userId || undefined
    )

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