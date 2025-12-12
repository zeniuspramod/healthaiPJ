import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { IntegrationInheritanceService } from '@/lib/services/integration-inheritance-service'

/**
 * POST /api/integrations/[id]/override
 * Create an override for a parent's shared integration
 */
export async function POST(request: Request, context: any) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!['admin', 'super_admin'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const params = await context.params
    const sharedIntegrationId = params.id
    const body = await request.json()
    const { config } = body

    if (!config) {
      return NextResponse.json({ error: 'Missing required field: config' }, { status: 400 })
    }

    // Create override
    const override = await IntegrationInheritanceService.createOverride(
      session.user.tenantId,
      sharedIntegrationId,
      config
    )

    return NextResponse.json(
      {
        integration: {
          ...override,
          config: {}, // Don't send encrypted config
        },
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Error creating integration override:', error)
    const message = error instanceof Error ? error.message : 'Failed to create override'

    let statusCode = 500
    let errorCode = 'INTERNAL_ERROR'

    if (message.includes('not found')) {
      statusCode = 404
      errorCode = 'NOT_FOUND'
    } else if (
      message.includes('not marked as shared') ||
      message.includes('not a child') ||
      message.includes('already exists') ||
      message.includes('Invalid configuration')
    ) {
      statusCode = 400
      errorCode = 'VALIDATION_ERROR'
    }

    return NextResponse.json({ error: { code: errorCode, message } }, { status: statusCode })
  }
}

/**
 * DELETE /api/integrations/[id]/override
 * Remove override and revert to parent's shared integration
 */
export async function DELETE(request: Request, context: any) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!['admin', 'super_admin'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const params = await context.params
    const overrideIntegrationId = params.id

    // Remove override
    await IntegrationInheritanceService.removeOverride(session.user.tenantId, overrideIntegrationId)

    return NextResponse.json({ success: true, message: 'Override removed successfully' })
  } catch (error) {
    console.error('Error removing integration override:', error)
    const message = error instanceof Error ? error.message : 'Failed to remove override'

    let statusCode = 500
    let errorCode = 'INTERNAL_ERROR'

    if (message.includes('not found')) {
      statusCode = 404
      errorCode = 'NOT_FOUND'
    } else if (message.includes('not an override')) {
      statusCode = 400
      errorCode = 'VALIDATION_ERROR'
    }

    return NextResponse.json({ error: { code: errorCode, message } }, { status: statusCode })
  }
}
