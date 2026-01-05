import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { IntegrationTemplateService } from '@/lib/services/integration-template-service'
import { prisma } from '@/lib/db'

/**
 * GET /api/super-admin/integration-templates/[id]
 * Get a single integration template with details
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
    const template = await prisma.integrationTemplate.findUnique({
      where: { id },
      include: {
        assignments: {
          include: {
            tenant: {
              select: {
                id: true,
                name: true,
                type: true,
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

    return NextResponse.json(template)
  } catch (error) {
    console.error('Error getting integration template:', error)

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

    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: error instanceof Error ? error.message : 'Failed to get integration template',
        },
      },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/super-admin/integration-templates/[id]
 * Update an integration template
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

    const body = await request.json()
    const { id } = await params

    const template = await IntegrationTemplateService.updateTemplate(
      id,
      {
        name: body.name,
        description: body.description,
        configSchema: body.configFields, // Use configFields from request body
        isPopular: body.isPopular,
        documentation: body.documentation,
      },
      session.user.id
    )

    return NextResponse.json(template)
  } catch (error) {
    console.error('Error updating integration template:', error)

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
          message: error instanceof Error ? error.message : 'Failed to update integration template',
        },
      },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/super-admin/integration-templates/[id]
 * Delete (deprecate) an integration template
 */
export async function DELETE(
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

    const searchParams = request.nextUrl.searchParams
    const reason = searchParams.get('reason') || 'Deprecated by super admin'
    const { id } = await params

    // Deprecate the template (soft delete)
    const template = await IntegrationTemplateService.deprecateTemplate(
      id,
      reason,
      null,
      null,
      session.user.id
    )

    return NextResponse.json(template)
  } catch (error) {
    console.error('Error deleting integration template:', error)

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

    if (error instanceof Error && error.message.includes('active instances')) {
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
          message: error instanceof Error ? error.message : 'Failed to delete integration template',
        },
      },
      { status: 500 }
    )
  }
}
