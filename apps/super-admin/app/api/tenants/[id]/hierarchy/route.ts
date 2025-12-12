import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { TenantHierarchyService } from '@/lib/services/tenant-hierarchy-service'

/**
 * GET /api/super-admin/tenants/[id]/hierarchy
 * Get full hierarchy tree for a tenant
 */
export const GET = withSuperAdmin(async (request: NextRequest, context: any) => {
  try {
    const params = await context.params
    const tenantId = params.id

    const hierarchy = await TenantHierarchyService.getHierarchyTree(tenantId)

    if (!hierarchy) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Tenant not found' } },
        { status: 404 }
      )
    }

    return NextResponse.json(hierarchy)
  } catch (error) {
    console.error('Error fetching tenant hierarchy:', error)
    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: error instanceof Error ? error.message : 'Failed to fetch tenant hierarchy',
        },
      },
      { status: 500 }
    )
  }
})
