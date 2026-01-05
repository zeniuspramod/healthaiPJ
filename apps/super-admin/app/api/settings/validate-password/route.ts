import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { PasswordManagementService } from '@/lib/services/password-management-service'

/**
 * POST /api/settings/validate-password
 * Validate password strength and compliance
 * Requirements: 5.2, 5.3
 */
export const POST = withSuperAdmin(async (request: NextRequest) => {
  try {
    const body = await request.json()
    const { password, type = 'tenant_admin' } = body

    if (!password) {
      return NextResponse.json(
        {
          error: {
            code: "MISSING_PASSWORD",
            message: "Password is required",
          },
        },
        { status: 400 }
      )
    }

    // Validate password based on type
    let result
    if (type === 'super_admin') {
      result = PasswordManagementService.validateSuperAdminPassword(password)
    } else {
      result = PasswordManagementService.validateTenantAdminPassword(password)
    }

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error validating password:', error)
    const message = error instanceof Error ? error.message : 'Failed to validate password'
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
