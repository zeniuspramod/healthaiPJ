/**
 * External API: Get Tenant Features
 * 
 * Endpoint for tenant portals to retrieve their enabled features and limits
 * GET /api/external/tenants/:tenantId/features
 */

import { NextRequest, NextResponse } from 'next/server'
import { withApiAuth, ApiAuthContext } from '@/lib/api-auth'
import { PrismaClient } from '@healthai/database'

const prisma = new PrismaClient()

async function handleGetFeatures(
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
    // Get tenant with subscription and licenses
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        subscriptions: {
          where: {
            status: 'active',
          },
          include: {
            licenses: {
              include: {
                licenseType: true,
              },
            },
          },
        },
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

    // Extract feature keys from licenses
    const features = tenant.subscriptions.flatMap((subscription) =>
      subscription.licenses.map((license) => license.licenseType.key)
    )

    // Build limits object
    const limits: Record<string, number> = {
      maxUsers: tenant.maxUsers,
      storageQuotaMB: tenant.storageQuotaMB,
      apiRateLimit: tenant.apiRateLimit,
    }

    // Add quantity-based limits from licenses
    tenant.subscriptions.forEach((subscription) => {
      subscription.licenses.forEach((license) => {
        if (license.licenseType.hasQuantity && license.quantity) {
          limits[`${license.licenseType.key}_quantity`] = license.quantity
        }
      })
    })

    return NextResponse.json({
      features,
      limits,
      status: tenant.status,
      trialEndsAt: tenant.trialEndsAt,
    })
  } catch (error) {
    console.error('Error fetching features:', error)
    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to fetch features',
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

    return handleGetFeatures(request, context, { tenantId })
  }
)

export { handler as GET }
