import { NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { AuditService } from '@/lib/services/audit-service'

/**
 * GET /api/super-admin/audit-logs/export
 * Export audit logs as CSV
 */
export const GET = withSuperAdmin(async (request: Request) => {
  try {
    const url = new URL(request.url)
    const searchParams = url.searchParams

    // Parse date range (required for export)
    const startDate = searchParams.get('startDate') ? new Date(searchParams.get('startDate')!) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Default: last 30 days
    const endDate = searchParams.get('endDate') ? new Date(searchParams.get('endDate')!) : new Date()

    // Export audit logs
    const csv = await AuditService.exportAuditLogs(startDate, endDate)

    // Return as downloadable file
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="audit-logs-${startDate.toISOString().split('T')[0]}-to-${endDate.toISOString().split('T')[0]}.csv"`,
      },
    })
  } catch (error) {
    console.error('Error exporting audit logs:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to export audit logs' } },
      { status: 500 }
    )
  }
})
