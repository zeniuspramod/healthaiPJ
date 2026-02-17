import { NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { prisma } from '@/lib/db'
import { AdministratorProvisioningService } from '@healthai/services'

// Force dynamic ensures the route is not statically optimized
export const dynamic = 'force-dynamic'

export const GET = withSuperAdmin(async (request: Request, context: any) => {
  try {
    const params = await context.params
    const tenantId = params.id
console.log("TRying to debug pramod ")
console.log("TRying to debug pramod Contaxt value ", context)
//console.log("TRying to debug pramod prisma value ", prisma)
    // 1. Get Tenant details
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        name: true,
        deploymentModel: true,
        type: true,
      },
    })

    if (!tenant) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Tenant not found' } },
        { status: 404 }
      )
    }
console.log("find tenant  ")
    // 2. Use AdministratorProvisioningService directly instead of HTTP call
    console.log(
      `[SuperAdmin] Fetching administrators for tenant: ${tenantId} (type: ${tenant.type}, deployment: ${tenant.deploymentModel})`
    )

    try {
      const administrators = await AdministratorProvisioningService.listAdministrators(tenantId)

      console.log(`[SuperAdmin] Found ${administrators.length} administrators`)

      return NextResponse.json({
        administrators: administrators.map((admin) => ({
          id: admin.id,
          name: `${admin.firstName} ${admin.lastName}`,
          email: admin.email,
          phone: admin.phone,
          role: 'role' in admin ? admin.role : 'admin',
          status: admin.isActive ? 'active' : 'inactive',
          createdAt: admin.createdAt,
          lastLoginAt: null, // lastLoginAt is not available in Administrator type, only in AdministratorDetails
        })),
        tenant: {
          id: tenant.id,
          name: tenant.name,
          deploymentModel: tenant.deploymentModel,
        },
      })
    } catch (serviceError: any) {
      console.error(`[SuperAdmin] Service Error:`, serviceError)
      return NextResponse.json({
        administrators: [],
        tenant: {
          id: tenant.id,
          name: tenant.name,
          deploymentModel: tenant.deploymentModel,
        },
        _metadata: {
          source: 'service_error',
          error: serviceError.message,
        },
      })
    }
  } catch (error: any) {
    console.error('Error in GET /tenants/[id]/admins:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: error.message } },
      { status: 500 }
    )
  }
})

export const POST = withSuperAdmin(async (request: Request, context: any) => {
  try {
    const params = await context.params
    const tenantId = params.id
    const body = await request.json()

    if (!body.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
      return NextResponse.json({ error: { message: 'Invalid email' } }, { status: 400 })
    }

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { id: true, name: true, deploymentModel: true },
    })

    if (!tenant)
      return NextResponse.json({ error: { message: 'Tenant not found' } }, { status: 404 })

    const result = await AdministratorProvisioningService.createAdministrator(tenantId, {
      firstName: body.firstName,
      lastName: body.lastName,
      email: body.email.toLowerCase(),
      role: body.role || 'admin',
      passwordMethod: body.passwordMethod || 'generate',
      password: body.password,
    })

    return NextResponse.json(
      {
        administrator: {
          id: result.user.id,
          name: result.user.name,
          email: result.user.email,
          role: result.user.role,
          status: 'active',
        },
        tenant: { id: tenant.id, name: tenant.name, deploymentModel: tenant.deploymentModel },
      },
      { status: 201 }
    )
  } catch (error: any) {
    console.error('Create Admin Error:', error)
    return NextResponse.json({ error: { message: error.message } }, { status: 500 })
  }
})
