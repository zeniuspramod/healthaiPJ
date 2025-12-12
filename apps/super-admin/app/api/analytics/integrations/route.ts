import { NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { prisma } from '@/lib/db'

/**
 * GET /api/super-admin/analytics/integrations
 * Get aggregate integration statistics by category
 */
export const GET = withSuperAdmin(async (request: Request) => {
  try {
    const url = new URL(request.url)
    const searchParams = url.searchParams
    const tenantId = searchParams.get('tenantId') || undefined
    const startDate = searchParams.get('startDate') ? new Date(searchParams.get('startDate')!) : undefined
    const endDate = searchParams.get('endDate') ? new Date(searchParams.get('endDate')!) : undefined

    // Build where clause for filtering
    const assignmentWhere: any = {}
    if (tenantId) {
      assignmentWhere.tenantId = tenantId
    }
    if (startDate || endDate) {
      assignmentWhere.assignedAt = {}
      if (startDate) assignmentWhere.assignedAt.gte = startDate
      if (endDate) assignmentWhere.assignedAt.lte = endDate
    }

    const instanceWhere: any = {}
    if (tenantId) {
      instanceWhere.tenantId = tenantId
    }

    // Get all templates with assignment counts
    // Note: Integration instances are stored in tenant databases
    const templates = await prisma.integrationTemplate.findMany({
      include: {
        assignments: {
          where: assignmentWhere,
        },
      },
    })

    // Aggregate statistics by category
    const categoryStats: Record<
      string,
      {
        category: string
        templateCount: number
        assignmentCount: number
        activeInstances: number
        inactiveInstances: number
        errorInstances: number
        totalInstances: number
      }
    > = {}

    templates.forEach((template) => {
      const category = template.category

      if (!categoryStats[category]) {
        categoryStats[category] = {
          category,
          templateCount: 0,
          assignmentCount: 0,
          activeInstances: 0,
          inactiveInstances: 0,
          errorInstances: 0,
          totalInstances: 0,
        }
      }

      categoryStats[category].templateCount++
      categoryStats[category].assignmentCount += template.assignments.length

      // Note: Integration instances are stored in tenant databases
      // Count assignments as proxy for instances
      template.assignments.forEach((assignment) => {
        categoryStats[category].totalInstances++
        if (!assignment.revokedAt) {
          categoryStats[category].activeInstances++
        } else {
          categoryStats[category].inactiveInstances++
        }
      })
    })

    // Convert to array and sort by total assignments
    const statistics = Object.values(categoryStats).sort((a, b) => b.totalInstances - a.totalInstances)

    // Calculate totals
    const totals = {
      templates: templates.length,
      assignments: templates.reduce((sum, t) => sum + t.assignments.length, 0),
      activeInstances: statistics.reduce((sum, s) => sum + s.activeInstances, 0),
      inactiveInstances: statistics.reduce((sum, s) => sum + s.inactiveInstances, 0),
      errorInstances: statistics.reduce((sum, s) => sum + s.errorInstances, 0),
      totalInstances: statistics.reduce((sum, s) => sum + s.totalInstances, 0),
    }

    return NextResponse.json({
      statistics,
      totals,
      filters: {
        tenantId,
        startDate,
        endDate,
      },
    })
  } catch (error) {
    console.error('Error fetching integration analytics:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch integration analytics' } },
      { status: 500 }
    )
  }
})
