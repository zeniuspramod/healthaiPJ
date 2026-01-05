import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { TenantHierarchyService } from '@healthai/services'

/**
 * PATCH /api/super-admin/specialties/[id]
 * Update a specialty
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

    const specialty = await TenantHierarchyService.updateSpecialty(id, {
      name: body.name,
      description: body.description,
      code: body.code,
    })

    return NextResponse.json(specialty)
  } catch (error) {
    console.error('Error updating specialty:', error)

    if (error instanceof Error && error.message.includes('not found')) {
      return NextResponse.json(
        {
          error: {
            code: 'NOT_FOUND',
            message: 'Specialty not found',
          },
        },
        { status: 404 }
      )
    }

    if (error instanceof Error && error.message.includes('already exists')) {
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
          message: error instanceof Error ? error.message : 'Failed to update specialty',
        },
      },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/super-admin/specialties/[id]
 * Deactivate a specialty (soft delete)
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
    const specialty = await TenantHierarchyService.deactivateSpecialty(id)

    return NextResponse.json(specialty)
  } catch (error) {
    console.error('Error deactivating specialty:', error)

    if (error instanceof Error && error.message.includes('not found')) {
      return NextResponse.json(
        {
          error: {
            code: 'NOT_FOUND',
            message: 'Specialty not found',
          },
        },
        { status: 404 }
      )
    }

    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: error instanceof Error ? error.message : 'Failed to deactivate specialty',
        },
      },
      { status: 500 }
    )
  }
}
