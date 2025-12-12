import { NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { prisma } from '@/lib/db'

/**
 * GET /api/super-admin/analytics/integrations/usage
 * Get integration usage statistics by provider
 * 
 * Note: Integration logs are stored in tenant databases.
 * This endpoint returns assignment-based statistics from Super Admin DB.
 * For detailed usage logs, query tenant databases directly.
 */
export const GET = withSuperAdmin(async (request: Request) => {
  try {
    const url = new URL(request.url)
    const searchParams = url.searchParams
    const tenantId = searchParams.get('tenantId') || undefined

    // Build where clause for assignments
    const assignmentWhere: any = {}
    if (tenantId) {
      assignmentWhere.tenantId = tenantId
    }

    // Get all templates with their assignments
    const templates = await prisma.integrationTemplate.findMany({
      include: {
        assignments: {
          where: assignmentWhere,
        },
      },
    })

    // Aggregate by provider
    const providerStats: Record<
      string,
      {
        provider: string
        templateCount: number
        assignmentCount: number
        activeAssignments: number
        revokedAssignments: number
      }
    > = {}

    templates.forEach((template) => {
      const provider = template.provider

      if (!providerStats[provider]) {
        providerStats[provider] = {
          provider,
          templateCount: 0,
          assignmentCount: 0,
          activeAssignments: 0,
          revokedAssignments: 0,
        }
      }

      providerStats[provider].templateCount++
      providerStats[provider].assignmentCount += template.assignments.length
      providerStats[provider].activeAssignments += template.assignments.filter(a => !a.revokedAt).length
      providerStats[provider].revokedAssignments += template.assignments.filter(a => a.revokedAt).length
    })

    // Convert to array and sort by assignment count
    const usage = Object.values(providerStats).sort((a, b) => b.assignmentCount - a.assignmentCount)

    // Calculate totals
    const totals = {
      providers: usage.length,
      templates: templates.length,
      totalAssignments: usage.reduce((sum, u) => sum + u.assignmentCount, 0),
      activeAssignments: usage.reduce((sum, u) => sum + u.activeAssignments, 0),
      revokedAssignments: usage.reduce((sum, u) => sum + u.revokedAssignments, 0),
    }

    return NextResponse.json({
      usage,
      totals,
      filters: {
        tenantId,
      },
      note: 'Usage statistics based on assignments. For detailed logs, query tenant databases.',
    })
  } catch (error) {
    console.error('Error fetching integration usage analytics:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch integration usage analytics' } },
      { status: 500 }
    )
  }
})
