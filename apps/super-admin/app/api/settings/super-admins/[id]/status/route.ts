import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { SuperAdminManagementService } from '@/lib/services/super-admin-management-service'
import { z } from 'zod'

/**
 * Super Administrator Status Management API
 * 
 * PATCH /api/settings/super-admins/[id]/status - Activate/deactivate super administrator
 * 
 * Requirements: 4.2, 4.6
 */

// Validation schema for status updates
const updateStatusSchema = z.object({
  isActive: z.boolean({
    message: 'isActive is required'
  })
})

/**
 * PATCH /api/settings/super-admins/[id]/status
 * Update super administrator account status (activate/deactivate)
 */
export async function PATCH(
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
    const validationResult = updateStatusSchema.safeParse(body)

    if (!validationResult.success) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          details: (validationResult as any).error.errors
        },
        { status: 400 }
      )
    }

    const { isActive } = validationResult.data

    // Update administrator status
    const service = new SuperAdminManagementService()
    const result = await service.updateSuperAdminStatus(
      adminId,
      isActive,
      session.user.id
    )

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      message: `Administrator ${isActive ? 'activated' : 'deactivated'} successfully`
    })

  } catch (error) {
    console.error('Error updating super admin status:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}