/**
 * External API: Receive Tenant Metrics
 * 
 * Endpoint for tenant portals to report their usage metrics
 * POST /api/external/tenants/:tenantId/metrics
 */

import { NextRequest, NextResponse } from 'next/server'
import { withApiAuth, ApiAuthContext } from '@/lib/api-auth'
import { PrismaClient } from '@healthai/database'
import { z } from 'zod'

const prisma = new PrismaClient()

const metricsSchema = z.object({
  activeUsers: z.number().int().min(0),
  totalUsers: z.number().int().min(0),
  storageUsedMB: z.number().min(0),
  apiCallsToday: z.number().int().min(0),
  lastActivityAt: z.string().datetime().optional(),
})

async function handlePostMetrics(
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
    const body = await request.json()

    // Validate request body
    const validationResult = metricsSchema.safeParse(body)
    if (!validationResult.success) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid metrics data',
            details: validationResult.error.issues,
            timestamp: new Date().toISOString(),
          },
        },
        { status: 400 }
      )
    }

    const metrics = validationResult.data

    // Update or create tenant metrics
    await prisma.tenantMetrics.upsert({
      where: { tenantId },
      create: {
        tenantId,
        activeUsers: metrics.activeUsers,
        totalUsers: metrics.totalUsers,
        storageUsedMB: metrics.storageUsedMB,
        apiCallsToday: metrics.apiCallsToday,
        lastActivityAt: metrics.lastActivityAt ? new Date(metrics.lastActivityAt) : null,
        lastSyncAt: new Date(),
      },
      update: {
        activeUsers: metrics.activeUsers,
        totalUsers: metrics.totalUsers,
        storageUsedMB: metrics.storageUsedMB,
        apiCallsToday: metrics.apiCallsToday,
        lastActivityAt: metrics.lastActivityAt ? new Date(metrics.lastActivityAt) : undefined,
        lastSyncAt: new Date(),
      },
    })

    return NextResponse.json({
      success: true,
      message: 'Metrics updated successfully',
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Error updating metrics:', error)
    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to update metrics',
          timestamp: new Date().toISOString(),
        },
      },
      { status: 500 }
    )
  }
}

// Export POST handler with authentication
const handler = withApiAuth(
  async (request: NextRequest, context: ApiAuthContext) => {
    const url = new URL(request.url)
    const pathParts = url.pathname.split('/')
    const tenantId = pathParts[pathParts.indexOf('tenants') + 1]

    return handlePostMetrics(request, context, { tenantId })
  }
)

export { handler as POST }
