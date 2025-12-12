import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { LicenseService } from '@/lib/services/license-service'
import { AuditService } from '@/lib/services/audit-service'

// POST /api/super-admin/licenses/bulk-assign - Bulk assign licenses
export const POST = withSuperAdmin(async (request: NextRequest, context: any) => {
    try {
        const body = await request.json()

        // Validate required fields
        if (!body.tenantIds || !Array.isArray(body.tenantIds) || !body.licenseTypeKey) {
            return NextResponse.json(
                { error: { code: 'VALIDATION_ERROR', message: 'tenantIds (array) and licenseTypeKey are required' } },
                { status: 400 }
            )
        }

        const result = await LicenseService.bulkAssignLicenses(body.tenantIds, body.licenseTypeKey, body.quantity)

        // Log the action
        await AuditService.createLog({
            adminId: context.session.user.id,
            adminType: 'super_admin',
            action: 'bulk_assign_licenses',
            entityType: 'license',
            entityId: 'bulk',
            afterState: {
                licenseType: body.licenseTypeKey,
                successful: result.successful.length,
                failed: result.failed.length,
            },
            ipAddress: request.headers.get('x-forwarded-for') || undefined,
            userAgent: request.headers.get('user-agent') || undefined,
        })

        return NextResponse.json(result)
    } catch (error) {
        console.error('Error bulk assigning licenses:', error)
        const message = error instanceof Error ? error.message : 'Failed to bulk assign licenses'
        return NextResponse.json({ error: { code: 'BULK_ASSIGNMENT_ERROR', message } }, { status: 400 })
    }
})
