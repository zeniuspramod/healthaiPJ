import { NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { prisma } from '@/lib/db'

// Force dynamic ensures the route is not statically optimized
export const dynamic = 'force-dynamic'

export const GET = withSuperAdmin(async (request: Request, context: any) => {
  try {
    const params = await context.params
    const tenantId = params.id

    // 1. Get Tenant details
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        name: true,
        deploymentModel: true,
        tenantPortalUrl: true
      }
    })

    if (!tenant) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Tenant not found' } },
        { status: 404 }
      )
    }

    // 2. Determine Portal URL
    let portalUrl = tenant.tenantPortalUrl
    if (!portalUrl) {
      portalUrl = 'http://localhost:3001'
    }
    if (portalUrl.endsWith('/')) {
      portalUrl = portalUrl.slice(0, -1)
    }

    // 3. Call Tenant Portal Internal API
    const apiKey = process.env.SUPER_ADMIN_API_KEY || 'development-super-admin-key'
    const targetUrl = `${portalUrl}/api/internal/admins?tenantId=${tenantId}`
    console.log(`[SuperAdmin] Fetching from: ${targetUrl}`)

    try {
      // Use manual redirect to catch 3xx responses instead of following them
      const response = await fetch(targetUrl, {
        headers: {
          'x-super-admin-key': apiKey,
          'Content-Type': 'application/json'
        },
        cache: 'no-store',
        redirect: 'manual'
      })

      console.log(`[SuperAdmin] API Status: ${response.status}`)
      const contentType = response.headers.get('content-type')
      console.log(`[SuperAdmin] API Content-Type: ${contentType}`)

      // Handle Redirects
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location')
        console.error(`[SuperAdmin] API REDIRECTED to: ${location}`)
        throw new Error(`API Request was redirected to ${location}. Auth/Middleware likely blocking it.`)
      }

      // Handle Errors
      if (!response.ok) {
        const errorText = await response.text()
        console.error(`[SuperAdmin] API Failed: ${response.status} ${response.statusText}`)
        // Log first 500 chars to see if HTML
        console.error(`[SuperAdmin] Response Preview: ${errorText.substring(0, 500)}`)
        throw new Error(`Tenant Portal API returned ${response.status}: ${errorText.substring(0, 50)}...`)
      }

      // Handle Content Type Mismatch (HTML 200 OK)
      if (contentType && !contentType.includes('application/json')) {
        const text = await response.text()
        console.error(`[SuperAdmin] API returned NON-JSON (Status ${response.status}): ${text.substring(0, 200)}`)
        throw new Error(`API returned ${contentType}, expected JSON. Body: ${text.substring(0, 50)}...`)
      }

      // Parse JSON
      const text = await response.text()
      try {
        const data = JSON.parse(text)
        return NextResponse.json({
          administrators: data.administrators || [],
          tenant: {
            id: tenant.id,
            name: tenant.name,
            deploymentModel: tenant.deploymentModel
          }
        })
      } catch (jsonError: any) {
        console.error(`[SuperAdmin] JSON Parse Error. Raw body: ${text.substring(0, 200)}`)
        throw new Error(`Invalid JSON response: ${jsonError.message}`)
      }

    } catch (fetchError: any) {
      console.error(`[SuperAdmin] Fetch Error Details:`, fetchError)
      return NextResponse.json({
        administrators: [],
        tenant: {
          id: tenant.id,
          name: tenant.name,
          deploymentModel: tenant.deploymentModel
        },
        _metadata: {
          source: 'api_error',
          error: fetchError.message
        }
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

import { AdministratorProvisioningService } from '@healthai/services'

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
      select: { id: true, name: true, deploymentModel: true }
    })

    if (!tenant) return NextResponse.json({ error: { message: 'Tenant not found' } }, { status: 404 })

    const result = await AdministratorProvisioningService.createAdministrator(tenantId, {
      firstName: body.firstName,
      lastName: body.lastName,
      email: body.email.toLowerCase(),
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
        status: 'active'
      },
      tenant: { id: tenant.id, name: tenant.name, deploymentModel: tenant.deploymentModel }
    }, { status: 201 })

  } catch (error: any) {
    console.error('Create Admin Error:', error)
    return NextResponse.json({ error: { message: error.message } }, { status: 500 })
  }
})
