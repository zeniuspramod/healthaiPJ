import { NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { prisma } from '@/lib/db'

/**
 * GET /api/super-admin/analytics/integrations/[templateId]/tenants
 * List tenants using a specific integration template
 */
export const GET = withSuperAdmin(async (request: Request, context: any) => {
  try {
    const params = await context.params
    const templateId = params.templateId

    const url = new URL(request.url)
    const searchParams = url.searchParams
    const statusFilter = searchParams.get('status') || undefined

    // Get template with assignments
    const template = await prisma.integrationTemplate.findUnique({
      where: { id: templateId },
      include: {
        assignments: {
          include: {
            tenant: {
              select: {
                id: true,
                name: true,
                type: true,
                status: true,
              },
            },
          },
        },
      },
    })

    if (!template) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Integration template not found' } },
        { status: 404 }
      )
    }

    // Build tenant usage data
    // Note: Integration instances are stored in tenant databases
    // This shows assignment information from Super Admin DB
    const tenantUsage = template.assignments.map((assignment) => {
      const tenantData = {
        tenantId: assignment.tenant.id,
        tenantName: assignment.tenant.name,
        tenantType: assignment.tenant.type,
        tenantStatus: assignment.tenant.status,
        assignedAt: assignment.assignedAt,
        isRevoked: assignment.revokedAt !== null,
        revokedAt: assignment.revokedAt,
        configurationStatus: assignment.revokedAt ? 'revoked' : 'assigned',
        usageQuotas: {
          requestsPerDay: assignment.requestsPerDay,
          requestsPerMonth: assignment.requestsPerMonth,
          rateLimit: assignment.rateLimit,
        },
        usageStats: {
          // These would be populated from integration logs in a real implementation
          requestCount: 0,
          lastUsed: null,
        },
      }

      return tenantData
    })

    // Filter by status if provided
    const filteredUsage = statusFilter
      ? tenantUsage.filter((t) => t.configurationStatus === statusFilter)
      : tenantUsage

    // Sort by tenant name
    filteredUsage.sort((a, b) => a.tenantName.localeCompare(b.tenantName))

    return NextResponse.json({
      template: {
        id: template.id,
        name: template.name,
        provider: template.provider,
        category: template.category,
      },
      tenants: filteredUsage,
      summary: {
        totalAssignments: template.assignments.length,
        assigned: tenantUsage.filter((t) => t.configurationStatus === 'assigned').length,
        revoked: tenantUsage.filter((t) => t.configurationStatus === 'revoked').length,
      },
    })
  } catch (error) {
    console.error('Error fetching template tenant usage:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch template tenant usage' } },
      { status: 500 }
    )
  }
})
