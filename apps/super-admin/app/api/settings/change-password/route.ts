import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { SuperAdminManagementService } from '@/lib/services/super-admin-management-service'
import { z } from 'zod'

/**
 * Password Change API for Current User
 * 
 * POST /api/settings/change-password - Change current user's password
 * 
 * Requirements: 2.2, 2.3, 2.5
 */

// Validation schema for password change
const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
  confirmPassword: z.string().min(1, 'Password confirmation is required')
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "New password and confirmation don't match",
  path: ["confirmPassword"]
})

/**
 * POST /api/settings/change-password
 * Change the current user's password
 */
export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const session = await getCurrentUser()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Parse and validate request body
    const body = await request.json()
    const validationResult = changePasswordSchema.safeParse(body)
    
    if (!validationResult.success) {
      return NextResponse.json(
        { 
          error: 'Validation failed',
          details: validationResult.error.issues
        },
        { status: 400 }
      )
    }

    const { currentPassword, newPassword } = validationResult.data

    // Change password
    const service = new SuperAdminManagementService()
    const result = await service.changePassword(
      session.user.id,
      currentPassword,
      newPassword
    )

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Password changed successfully'
    })

  } catch (error) {
    console.error('Error changing password:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
