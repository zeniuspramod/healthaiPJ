import { NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { prisma } from '@/lib/db'
import { AdministratorProvisioningServiceFixed } from '@/lib/services/administrator-provisioning-service-fixed'
import { TenantAdminPasswordService } from '@/lib/services/tenant-admin-password-service'

/**
 * GET /api/super-admin/tenants/[id]/admins
 * Get all administrators for a tenant
 * Requirements: 8.1, 8.2, 8.3
 */
export const GET = withSuperAdmin(async (request: Request, context: any) => {
  try {
    const params = await context.params
    const tenantId = params.id

    // Verify tenant exists
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { id: true, name: true, deploymentModel: true }
    })

    if (!tenant) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Tenant not found' } },
        { status: 404 }
      )
    }

    // Use TenantAdminPasswordService to query from correct database
    const rawAdministrators = await TenantAdminPasswordService.getTenantAdmins(tenantId)

    // Map isActive boolean to status string for frontend compatibility
    const administrators = rawAdministrators.map(admin => ({
      id: admin.id,
      name: `${admin.firstName} ${admin.lastName}`,
      email: admin.email,
      phone: admin.phone,
      role: admin.role,
      status: admin.isActive ? 'active' : 'inactive',
      createdAt: admin.createdAt.toISOString(),
      lastLoginAt: admin.lastLoginAt?.toISOString()
    }))

    return NextResponse.json({
      administrators,
      tenant: {
        id: tenant.id,
        name: tenant.name,
        deploymentModel: tenant.deploymentModel
      }
    })
  } catch (error) {
    console.error('Error fetching tenant administrators:', error)
    const message = error instanceof Error ? error.message : 'Failed to fetch tenant administrators'
    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message,
        },
      },
      { status: 500 }
    )
  }
})

/**
 * POST /api/super-admin/tenants/[id]/admins
 * Create a new administrator for a tenant
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 7.1, 7.2, 7.3, 7.4
 */
export const POST = withSuperAdmin(async (request: Request, context: any) => {
  try {
    const params = await context.params
    const tenantId = params.id
    const body = await request.json()

    // Validate required fields
    const requiredFields = ['firstName', 'lastName', 'email']
    for (const field of requiredFields) {
      if (!body[field]?.trim()) {
        return NextResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: `Missing required field: ${field}`, field } },
          { status: 400 }
        )
      }
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(body.email)) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid email format', field: 'email' } },
        { status: 400 }
      )
    }

    // Verify tenant exists
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { id: true, name: true, deploymentModel: true }
    })

    if (!tenant) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Tenant not found' } },
        { status: 404 }
      )
    }

    // Create administrator using the provisioning service
    const result = await AdministratorProvisioningServiceFixed.createAdministrator(tenantId, {
      firstName: body.firstName.trim(),
      lastName: body.lastName.trim(),
      email: body.email.trim().toLowerCase(),
      phone: body.phone?.trim(),
      role: body.role || 'admin',
      passwordMethod: body.passwordMethod || 'generate',
      password: body.password
    })

    return NextResponse.json({
      administrator: {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        role: result.user.role,
        status: 'active',
        temporaryPassword: result.temporaryPassword,
        passwordExpiresAt: result.passwordExpiresAt
      },
      tenant: {
        id: tenant.id,
        name: tenant.name,
        deploymentModel: tenant.deploymentModel
      }
    }, { status: 201 })

  } catch (error) {
    console.error('Error creating tenant administrator:', error)
    
    // Handle specific error types
    let errorCode = 'INTERNAL_ERROR'
    let statusCode = 500
    let message = error instanceof Error ? error.message : 'Failed to create administrator'

    if (message.includes('already exists') || message.includes('duplicate')) {
      errorCode = 'DUPLICATE_ERROR'
      statusCode = 409
      message = 'An administrator with this email already exists'
    } else if (message.includes('invalid email')) {
      errorCode = 'VALIDATION_ERROR'
      statusCode = 400
    } else if (message.includes('database') || message.includes('connection')) {
      errorCode = 'DATABASE_ERROR'
      statusCode = 503
      message = 'Database connection error. Please try again.'
    } else if (message.includes('permission') || message.includes('unauthorized')) {
      errorCode = 'PERMISSION_ERROR'
      statusCode = 403
    }

    return NextResponse.json(
      {
        error: {
          code: errorCode,
          message,
        },
      },
      { status: statusCode }
    )
  }
})
