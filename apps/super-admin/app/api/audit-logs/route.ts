import { NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { AuditService } from '@/lib/services/audit-service'

/**
 * GET /api/super-admin/audit-logs
 * List audit logs with pagination and filtering
 */
export const GET = withSuperAdmin(async (request: Request) => {
  try {
    const url = new URL(request.url)
    const searchParams = url.searchParams

    // Parse filters
    const filters = {
      adminId: searchParams.get('adminId') || undefined,
      entityType: searchParams.get('entityType') || undefined,
      entityId: searchParams.get('entityId') || undefined,
      action: searchParams.get('action') || undefined,
      severity: searchParams.get('severity') || undefined,
      startDate: searchParams.get('startDate') ? new Date(searchParams.get('startDate')!) : undefined,
      endDate: searchParams.get('endDate') ? new Date(searchParams.get('endDate')!) : undefined,
      page: parseInt(searchParams.get('page') || '1'),
      pageSize: parseInt(searchParams.get('pageSize') || '50'),
    }

    // Get audit logs
    const result = await AuditService.getLogs(filters)

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error fetching audit logs:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch audit logs' } },
      { status: 500 }
    )
  }
})
