/**
 * External API: Get Tenant Integrations
 * 
 * Endpoint for tenant portals to retrieve their assigned integrations
 * GET /api/external/tenants/:tenantId/integrations
 */

import { NextRequest, NextResponse } from 'next/server'
import { withApiAuth, ApiAuthContext } from '@/lib/api-auth'
import { PrismaClient } from '@healthai/database'

const prisma = new PrismaClient()

async function handleGetIntegrations(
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
    // Get tenant's integration assignments (not revoked)
    const integrationAssignments = await prisma.integrationAssignment.findMany({
      where: {
        tenantId,
        revokedAt: null, // Only active assignments
      },
      include: {
        template: true,
      },
    })

    // Map to response format
    const integrations = integrationAssignments.map((assignment) => ({
      id: assignment.id,
      provider: assignment.template.provider,
      category: assignment.template.category,
      name: assignment.template.name,
      description: assignment.template.description,
      isShared: assignment.isShared,
      requestsPerDay: assignment.requestsPerDay,
      requestsPerMonth: assignment.requestsPerMonth,
      rateLimit: assignment.rateLimit,
      assignedAt: assignment.assignedAt,
    }))

    return NextResponse.json({
      integrations,
    })
  } catch (error) {
    console.error('Error fetching integrations:', error)
    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to fetch integrations',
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

    return handleGetIntegrations(request, context, { tenantId })
  }
)

export { handler as GET }
