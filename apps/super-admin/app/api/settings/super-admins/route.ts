import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { SuperAdminManagementService } from '@/lib/services/super-admin-management-service'
import { z } from 'zod'

/**
 * Super Administrator CRUD API Endpoints
 * 
 * POST /api/settings/super-admins - Create new super administrator
 * GET /api/settings/super-admins - List all super administrators
 * 
 * Requirements: 1.3, 1.5, 4.2, 4.3
 */

// Validation schema for creating super administrators
const createSuperAdminSchema = z.object({
  email: z.string().email('Invalid email format'),
  firstName: z.string().min(1, 'First name is required').max(50, 'First name too long'),
  lastName: z.string().min(1, 'Last name is required').max(50, 'Last name too long'),
  phone: z.string().optional(),
  passwordOption: z.enum(['generate', 'custom'], {
    message: 'Password option is required'
  }),
  customPassword: z.string().optional()
})

/**
 * POST /api/settings/super-admins
 * Create a new super administrator account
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
    const validationResult = createSuperAdminSchema.safeParse(body)

    if (!validationResult.success) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          details: (validationResult as any).error.errors
        },
        { status: 400 }
      )
    }

    const { email, firstName, lastName, phone, passwordOption, customPassword } = validationResult.data

    // Validate custom password if provided
    if (passwordOption === 'custom' && !customPassword) {
      return NextResponse.json(
        { error: 'Custom password is required when passwordOption is "custom"' },
        { status: 400 }
      )
    }

    // Create super administrator
    const service = new SuperAdminManagementService()
    const result = await service.createSuperAdmin({
      email,
      firstName,
      lastName,
      phone,
      passwordOption,
      customPassword,
      createdBy: session.user.id
    })

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      admin: result.admin,
      password: result.password // Password returned for secure sharing
    }, { status: 201 })

  } catch (error) {
    console.error('Error creating super admin:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * GET /api/settings/super-admins
 * List all super administrators
 */
export async function GET(request: NextRequest) {
  try {
    // Verify authentication
    const session = await getCurrentUser()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Get super administrators
    const service = new SuperAdminManagementService()
    const admins = await service.listSuperAdmins()

    return NextResponse.json({
      success: true,
      admins
    })

  } catch (error) {
    console.error('Error listing super admins:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
