import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { SuperAdminManagementService } from '@/lib/services/super-admin-management-service'
import { z } from 'zod'

/**
 * Super Administrator Individual Management API
 * 
 * PATCH /api/settings/super-admins/[id] - Update super administrator details
 * GET /api/settings/super-admins/[id] - Get super administrator details
 * 
 * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5
 */

// Validation schema for updating super administrators
const updateSuperAdminSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(50, 'First name too long'),
  lastName: z.string().min(1, 'Last name is required').max(50, 'Last name too long'),
  email: z.string().email('Invalid email format'),
  phoneNumber: z.string().optional()
})

/**
 * PATCH /api/settings/super-admins/[id]
 * Update super administrator details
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

    const { id: adminId } = await params

    // Parse and validate request body
    const body = await request.json()
    const validationResult = updateSuperAdminSchema.safeParse(body)

    if (!validationResult.success) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          details: (validationResult as any).error.errors
        },
        { status: 400 }
      )
    }

    const { firstName, lastName, email, phoneNumber } = validationResult.data

    // Update super administrator
    const service = new SuperAdminManagementService()
    const result = await service.updateSuperAdmin(
      adminId,
      {
        firstName,
        lastName,
        email,
        phoneNumber
      },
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
      admin: result.admin
    })

  } catch (error) {
    console.error('Error updating super admin:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * GET /api/settings/super-admins/[id]
 * Get super administrator details
 */
export async function GET(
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

    const { id: adminId } = await params

    // Get super administrator
    const service = new SuperAdminManagementService()
    const admin = await service.getSuperAdminById(adminId)

    if (!admin) {
      return NextResponse.json(
        { error: 'Super administrator not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      admin
    })

  } catch (error) {
    console.error('Error getting super admin:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/settings/super-admins/[id]
 * Delete super administrator account
 */
export async function DELETE(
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

    const { id: adminId } = await params

    // Delete super administrator
    const service = new SuperAdminManagementService()
    const result = await service.deleteSuperAdmin(
      adminId,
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
      message: 'Administrator deleted successfully'
    })

  } catch (error) {
    console.error('Error deleting super admin:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}