import { NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { prisma } from '@/lib/db'

/**
 * GET /api/super-admin/analytics/integrations/export
 * Export integration usage data as CSV
 */
export const GET = withSuperAdmin(async (request: Request) => {
  try {
    const url = new URL(request.url)
    const searchParams = url.searchParams
    const tenantId = searchParams.get('tenantId') || undefined
    const category = searchParams.get('category') || undefined
    const status = searchParams.get('status') || undefined

    // Build where clauses
    const assignmentWhere: any = {}
    if (tenantId) {
      assignmentWhere.tenantId = tenantId
    }

    const templateWhere: any = {}
    if (category) {
      templateWhere.category = category
    }

    // Get all assignments with related data
    const assignments = await prisma.integrationAssignment.findMany({
      where: assignmentWhere,
      include: {
        template: true,
        tenant: {
          select: {
            id: true,
            name: true,
            type: true,
          },
        },
      },
    })

    // Filter by category if provided
    const filteredAssignments = category
      ? assignments.filter((a) => a.template.category === category)
      : assignments

    // Build CSV data
    const csvRows: string[][] = [
      [
        'Tenant ID',
        'Tenant Name',
        'Tenant Type',
        'Template Name',
        'Provider',
        'Category',
        'Assigned At',
        'Status',
        'Revoked At',
        'Requests Per Day',
        'Requests Per Month',
      ],
    ]

    filteredAssignments.forEach((assignment) => {
      // Note: Integration instances are stored in tenant databases
      // This shows assignment information from Super Admin DB
      const configStatus = assignment.revokedAt ? 'revoked' : 'assigned'

      // Apply status filter if provided
      if (status && configStatus !== status) {
        return
      }

      csvRows.push([
        assignment.tenant.id,
        assignment.tenant.name,
        assignment.tenant.type,
        assignment.template.name,
        assignment.template.provider,
        assignment.template.category,
        assignment.assignedAt.toISOString(),
        configStatus,
        assignment.revokedAt ? assignment.revokedAt.toISOString() : 'N/A',
        assignment.requestsPerDay?.toString() || 'N/A',
        assignment.requestsPerMonth?.toString() || 'N/A',
      ])
    })

    // Convert to CSV string
    const csv = csvRows.map((row) => row.map((cell) => `"${cell}"`).join(',')).join('\n')

    // Return as downloadable file
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="integration-usage-${new Date().toISOString().split('T')[0]}.csv"`,
      },
    })
  } catch (error) {
    console.error('Error exporting integration usage:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to export integration usage' } },
      { status: 500 }
    )
  }
})
