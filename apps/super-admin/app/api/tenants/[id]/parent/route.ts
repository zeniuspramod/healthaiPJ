import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { TenantHierarchyService } from '@healthai/services'

/**
 * GET /api/super-admin/tenants/[id]/parent
 * Get parent tenant of a child tenant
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
    const parent = await TenantHierarchyService.getParentTenant(id)

    if (!parent) {
      return NextResponse.json(
        {
          error: {
            code: 'NOT_FOUND',
            message: 'Parent tenant not found',
          },
        },
        { status: 404 }
      )
    }

    return NextResponse.json(parent)
  } catch (error) {
    console.error('Error getting parent tenant:', error)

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

    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: error instanceof Error ? error.message : 'Failed to get parent tenant',
        },
      },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/super-admin/tenants/[id]/parent
 * Set parent tenant for a child tenant
 */
export async function PUT(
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

    if (!body.parentId) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'parentId is required',
          },
        },
        { status: 400 }
      )
    }

    await TenantHierarchyService.setParentTenant(id, body.parentId)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error setting parent tenant:', error)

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

    if (error instanceof Error && error.message.includes('circular')) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: error.message,
          },
        },
        { status: 400 }
      )
    }

    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: error instanceof Error ? error.message : 'Failed to set parent tenant',
        },
      },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/super-admin/tenants/[id]/parent
 * Remove parent tenant from a child tenant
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

    const { id } = await params
    await TenantHierarchyService.removeParentTenant(id)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error removing parent tenant:', error)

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

    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: error instanceof Error ? error.message : 'Failed to remove parent tenant',
        },
      },
      { status: 500 }
    )
  }
}
