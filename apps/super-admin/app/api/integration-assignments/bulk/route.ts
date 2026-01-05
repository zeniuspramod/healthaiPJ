import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { IntegrationAssignmentService } from '@/lib/services/integration-assignment-service'

/**
 * POST /api/super-admin/integration-assignments/bulk
 * Bulk assign integration templates to multiple tenants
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

    if (!body.templateIds || !Array.isArray(body.templateIds) || body.templateIds.length === 0) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'templateIds must be a non-empty array',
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

    let result

    // Check if targeting by organization type or specialty
    if (body.organizationType) {
      result = await IntegrationAssignmentService.bulkAssignByOrganizationType(
        body.templateIds,
        body.organizationType,
        session.user.id,
        options,
        body.excludeTenantIds || []
      )
    } else if (body.specialtyId) {
      result = await IntegrationAssignmentService.bulkAssignBySpecialty(
        body.templateIds,
        body.specialtyId,
        session.user.id,
        options,
        body.excludeTenantIds || []
      )
    } else if (body.tenantIds && Array.isArray(body.tenantIds) && body.tenantIds.length > 0) {
      // Direct tenant IDs provided
      result = await IntegrationAssignmentService.bulkAssign(
        body.templateIds,
        body.tenantIds,
        session.user.id,
        options
      )
    } else {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Must provide either tenantIds, organizationType, or specialtyId',
          },
        },
        { status: 400 }
      )
    }

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error bulk assigning integrations:', error)
    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: error instanceof Error ? error.message : 'Failed to bulk assign integrations',
        },
      },
      { status: 500 }
    )
  }
}
