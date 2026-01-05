import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { TenantHierarchyService } from '@healthai/services'

/**
 * GET /api/super-admin/specialties
 * List all specialties with optional pagination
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
    const includeInactive = searchParams.get('includeInactive') === 'true'
    const search = searchParams.get('search') || undefined
    const page = searchParams.get('page') ? parseInt(searchParams.get('page')!, 10) : undefined
    const pageSize = searchParams.get('pageSize') ? parseInt(searchParams.get('pageSize')!, 10) : undefined

    // Validate pagination parameters
    if (page && page < 1) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Page must be greater than 0' } },
        { status: 400 }
      )
    }

    if (pageSize && (pageSize < 1 || pageSize > 100)) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Page size must be between 1 and 100' } },
        { status: 400 }
      )
    }

    const result = await TenantHierarchyService.listSpecialties(includeInactive, page, pageSize, search)

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error listing specialties:', error)
    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: error instanceof Error ? error.message : 'Failed to list specialties',
        },
      },
      { status: 500 }
    )
  }
}

/**
 * POST /api/super-admin/specialties
 * Create a new specialty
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

    if (!body.name) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'name is required',
          },
        },
        { status: 400 }
      )
    }

    const specialty = await TenantHierarchyService.createSpecialty({
      name: body.name,
      description: body.description,
      code: body.code,
    })

    return NextResponse.json(specialty, { status: 201 })
  } catch (error) {
    console.error('Error creating specialty:', error)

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
          message: error instanceof Error ? error.message : 'Failed to create specialty',
        },
      },
      { status: 500 }
    )
  }
}
