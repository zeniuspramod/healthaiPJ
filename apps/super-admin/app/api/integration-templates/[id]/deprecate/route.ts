import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { IntegrationTemplateService } from '@/lib/services/integration-template-service'

/**
 * POST /api/super-admin/integration-templates/[id]/deprecate
 * Deprecate an integration template
 */
export async function POST(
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

    if (!body.deprecationReason) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'deprecationReason is required',
          },
        },
        { status: 400 }
      )
    }

    const template = await IntegrationTemplateService.deprecateTemplate(
      id,
      body.deprecationReason,
      body.recommendedAlternative || null,
      body.endOfLifeDate ? new Date(body.endOfLifeDate) : null,
      session.user.id
    )

    return NextResponse.json(template)
  } catch (error) {
    console.error('Error deprecating integration template:', error)

    if (error instanceof Error && error.message.includes('not found')) {
      return NextResponse.json(
        {
          error: {
            code: 'NOT_FOUND',
            message: 'Integration template not found',
          },
        },
        { status: 404 }
      )
    }

    if (error instanceof Error && error.message.includes('already deprecated')) {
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
          message: error instanceof Error ? error.message : 'Failed to deprecate integration template',
        },
      },
      { status: 500 }
    )
  }
}
