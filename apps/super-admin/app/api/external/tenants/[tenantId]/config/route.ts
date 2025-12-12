/**
 * External API: Get Tenant Configuration
 * 
 * Endpoint for tenant portals to retrieve their configuration and status
 * GET /api/external/tenants/:tenantId/config
 */

import { NextRequest, NextResponse } from 'next/server'
import { withApiAuth, ApiAuthContext } from '@/lib/api-auth'
import { PrismaClient } from '@healthai/database'

const prisma = new PrismaClient()

async function handleGetConfig(
  request: NextRequest,
  context: ApiAuthContext,
  params: { tenantId: string }
): Promise<NextResponse> {
  const { tenantId } = params

  // Verify the requesting tenant matches the requested tenant
  if (context.tenantId !== tenantId) {
    return NextResponse.json(
      {
        error: {
          code: 'FORBIDDEN',
          message: 'Access denied to this tenant data',
          timestamp: new Date().toISOString(),
        },
      },
      { status: 403 }
    )
  }

  try {
    // Get tenant configuration
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        name: true,
        status: true,
        deploymentModel: true,
        subdomain: true,
        timezone: true,
        workingHoursStart: true,
        workingHoursEnd: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    if (!tenant) {
      return NextResponse.json(
        {
          error: {
            code: 'NOT_FOUND',
            message: 'Tenant not found',
            timestamp: new Date().toISOString(),
          },
        },
        { status: 404 }
      )
    }

    // Return tenant configuration
    const config = {
      id: tenant.id,
      name: tenant.name,
      status: tenant.status,
      deploymentModel: tenant.deploymentModel,
      subdomain: tenant.subdomain,
      timezone: tenant.timezone,
      workingHours: {
        start: tenant.workingHoursStart,
        end: tenant.workingHoursEnd,
      },
      metadata: {
        createdAt: tenant.createdAt,
        updatedAt: tenant.updatedAt,
      },
    }

    return NextResponse.json(config)
  } catch (error) {
    console.error('Error fetching tenant config:', error)
    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to fetch tenant configuration',
          timestamp: new Date().toISOString(),
        },
      },
      { status: 500 }
    )
  }
}

// Export GET handler with authentication
const handler = withApiAuth(
  async (request: NextRequest, context: ApiAuthContext) => {
    const url = new URL(request.url)
    const pathParts = url.pathname.split('/')
    const tenantId = pathParts[pathParts.indexOf('tenants') + 1]

    return handleGetConfig(request, context, { tenantId })
  }
)

export { handler as GET }