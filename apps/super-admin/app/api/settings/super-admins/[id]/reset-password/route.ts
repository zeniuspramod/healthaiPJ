import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { SuperAdminManagementService } from '@/lib/services/super-admin-management-service'
import { z } from 'zod'

/**
 * Super Administrator Password Reset API
 * 
 * POST /api/settings/super-admins/[id]/reset-password - Reset super administrator password
 * 
 * Requirements: 4.3, 4.6
 */

// Validation schema for password reset
const resetPasswordSchema = z.object({
  passwordOption: z.enum(['generate', 'custom'], {
    message: 'Password option is required'
  }),
  customPassword: z.string().optional()
})

/**
 * POST /api/settings/super-admins/[id]/reset-password
 * Reset super administrator password
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Verify authentication
    const session = await getCurrentUser()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Validate admin ID parameter
    const { id: adminId } = await params
    if (!adminId) {
      return NextResponse.json(
        { error: 'Administrator ID is required' },
        { status: 400 }
      )
    }

    // Parse and validate request body
    const body = await request.json()
    const validationResult = resetPasswordSchema.safeParse(body)

    if (!validationResult.success) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          details: (validationResult as any).error.errors
        },
        { status: 400 }
      )
    }

    const { passwordOption, customPassword } = validationResult.data

    // Validate custom password if provided
    if (passwordOption === 'custom' && !customPassword) {
      return NextResponse.json(
        { error: 'Custom password is required when passwordOption is "custom"' },
        { status: 400 }
      )
    }

    // Reset administrator password
    const service = new SuperAdminManagementService()
    const result = await service.resetSuperAdminPassword(adminId, {
      generatePassword: passwordOption === 'generate',
      customPassword: passwordOption === 'custom' ? customPassword : undefined,
      resetById: session.user.id
    })

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      password: result.password, // Password returned for secure sharing
      message: 'Password reset successfully'
    })

  } catch (error) {
    console.error('Error resetting super admin password:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}