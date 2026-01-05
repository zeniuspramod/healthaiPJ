import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { IntegrationAssignmentService } from '@/lib/services/integration-assignment-service'

/**
 * GET /api/super-admin/integration-assignments/[id]/usage
 * Get usage statistics for an integration assignment
 */
export async function GET(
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
    const usage = await IntegrationAssignmentService.checkQuotaUsage(id)

    return NextResponse.json(usage)
  } catch (error) {
    console.error('Error getting assignment usage:', error)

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
          message: error instanceof Error ? error.message : 'Failed to get assignment usage',
        },
      },
      { status: 500 }
    )
  }
}
