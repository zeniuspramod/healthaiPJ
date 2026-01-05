import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { IntegrationAssignmentService } from '@/lib/services/integration-assignment-service'

/**
 * PATCH /api/super-admin/integration-assignments/[id]
 * Update an integration assignment (e.g., usage quotas)
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getCurrentUser()

    if (!session || session.user.role !== 'super_admin') {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Super admin access required' } },
        { status: 403 }
      )
    }

    const { id } = await params
    const body = await request.json()

    if (!body.usageQuota) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'usageQuota is required',
          },
        },
        { status: 400 }
      )
    }

    const assignment = await IntegrationAssignmentService.setUsageQuota(
      id,
      body.usageQuota,
      session.user.id
    )

    return NextResponse.json(assignment)
  } catch (error) {
    console.error('Error updating integration assignment:', error)

    if (error instanceof Error && error.message.includes('not found')) {
      return NextResponse.json(
        {
          error: {
            code: 'NOT_FOUND',
            message: 'Integration assignment not found',
          },
        },
        { status: 404 }
      )
    }

    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: error instanceof Error ? error.message : 'Failed to update integration assignment',
        },
      },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/super-admin/integration-assignments/[id]
 * Revoke an integration assignment
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await getCurrentUser()

    if (!session || session.user.role !== 'super_admin') {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Super admin access required' } },
        { status: 403 }
      )
    }

    const searchParams = request.nextUrl.searchParams
    const reason = searchParams.get('reason') || undefined

    await IntegrationAssignmentService.revokeAssignment(
      id,
      session.user.id,
      reason
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error revoking integration assignment:', error)

    if (error instanceof Error && error.message.includes('not found')) {
      return NextResponse.json(
        {
          error: {
            code: 'NOT_FOUND',
            message: 'Integration assignment not found',
          },
        },
        { status: 404 }
      )
    }

    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: error instanceof Error ? error.message : 'Failed to revoke integration assignment',
        },
      },
      { status: 500 }
    )
  }
}
