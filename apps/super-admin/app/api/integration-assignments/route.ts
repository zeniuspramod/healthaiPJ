import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { IntegrationAssignmentService } from '@/lib/services/integration-assignment-service'

/**
 * GET /api/super-admin/integration-assignments
 * List integration assignments with filters
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getCurrentUser()

    if (!session || session.user.role !== 'super_admin') {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Super admin access required' } },
        { status: 403 }
      )
    }

    const searchParams = request.nextUrl.searchParams
    const tenantId = searchParams.get('tenantId') || undefined
    const templateId = searchParams.get('templateId') || undefined

    let assignments: any[]

    if (tenantId) {
      assignments = await IntegrationAssignmentService.getAssignmentsForTenant(tenantId)
    } else if (templateId) {
      assignments = await IntegrationAssignmentService.getAssignmentsForTemplate(templateId)
    } else {
      // Return empty array if no filter provided
      // In a real implementation, you might want to return all assignments with pagination
      assignments = []
    }

    return NextResponse.json({ assignments })
  } catch (error) {
    console.error('Error listing integration assignments:', error)
    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: error instanceof Error ? error.message : 'Failed to list integration assignments',
        },
      },
      { status: 500 }
    )
  }
}

/**
 * POST /api/super-admin/integration-assignments
 * Assign an integration template to a tenant
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getCurrentUser()

    if (!session || session.user.role !== 'super_admin') {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Super admin access required' } },
        { status: 403 }
      )
    }

    const body = await request.json()

    if (!body.templateId || !body.tenantId) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'templateId and tenantId are required',
          },
        },
        { status: 400 }
      )
    }

    const options: any = {}

    if (body.isShared !== undefined) {
      options.isShared = body.isShared
    }

    if (body.usageQuota) {
      options.usageQuota = body.usageQuota
    }

    const assignment = await IntegrationAssignmentService.assignToTenant(
      body.templateId,
      body.tenantId,
      session.user.id,
      options
    )

    return NextResponse.json(assignment, { status: 201 })
  } catch (error) {
    console.error('Error creating integration assignment:', error)

    if (error instanceof Error && error.message.includes('not found')) {
      return NextResponse.json(
        {
          error: {
            code: 'NOT_FOUND',
            message: error.message,
          },
        },
        { status: 404 }
      )
    }

    if (error instanceof Error && error.message.includes('already assigned')) {
      return NextResponse.json(
        {
          error: {
            code: 'CONFLICT',
            message: error.message,
          },
        },
        { status: 409 }
      )
    }

    if (error instanceof Error && error.message.includes('deprecated')) {
      return NextResponse.json(
        {
          error: {
            code: 'CONFLICT',
            message: error.message,
          },
        },
        { status: 409 }
      )
    }

    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: error instanceof Error ? error.message : 'Failed to create integration assignment',
        },
      },
      { status: 500 }
    )
  }
}
