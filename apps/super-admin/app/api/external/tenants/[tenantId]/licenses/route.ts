/**
 * External API: Get Tenant Licenses
 * 
 * Endpoint for tenant portals to retrieve their assigned licenses
 * GET /api/external/tenants/:tenantId/licenses
 */

import { NextRequest, NextResponse } from 'next/server'
import { withApiAuth, ApiAuthContext } from '@/lib/api-auth'
import { PrismaClient } from '@healthai/database'

const prisma = new PrismaClient()

async function handleGetLicenses(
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

    // Extract licenses from active subscriptions
    const licenses = tenant.subscriptions.flatMap((subscription) =>
      subscription.licenses.map((license) => ({
        id: license.id,
        key: license.licenseType.key,
        name: license.licenseType.name,
        description: license.licenseType.description,
        category: license.licenseType.category,
        hasQuantity: license.licenseType.hasQuantity,
        quantity: license.quantity,
        activatedAt: license.activatedAt,
        expiresAt: license.expiresAt,
      }))
    )

    // Get active subscription info
    const subscription = tenant.subscriptions[0] || null

    return NextResponse.json({
      licenses,
      subscription: subscription
        ? {
          id: subscription.id,
          planName: subscription.planName,
          planType: subscription.planType,
          status: subscription.status,
          billingCycle: subscription.billingCycle,
          startDate: subscription.startDate,
          endDate: subscription.endDate,
          renewalDate: subscription.renewalDate,
        }
        : null,
    })
  } catch (error) {
    console.error('Error fetching licenses:', error)
    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to fetch licenses',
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

    return handleGetLicenses(request, context, { tenantId })
  }
)

export { handler as GET }
