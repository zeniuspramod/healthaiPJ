import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { LicenseService } from '@/lib/services/license-service'
import { AuditService } from '@/lib/services/audit-service'

// DELETE /api/super-admin/licenses/revoke - Revoke license from tenant
export const DELETE = withSuperAdmin(async (request: NextRequest, context: any) => {
    try {
        const searchParams = request.nextUrl.searchParams
        const tenantId = searchParams.get('tenantId')
        const licenseTypeKey = searchParams.get('licenseTypeKey')

        if (!tenantId || !licenseTypeKey) {
            return NextResponse.json(
                { error: { code: 'VALIDATION_ERROR', message: 'tenantId and licenseTypeKey are required' } },
                { status: 400 }
            )
        }

        const result = await LicenseService.revokeLicense(tenantId, licenseTypeKey)

        // Log the action
        await AuditService.createLog({
            adminId: context.session.user.id,
            adminType: 'super_admin',
            action: 'revoke_license',
            entityType: 'license',
            entityId: tenantId,
            beforeState: { licenseType: licenseTypeKey },
            ipAddress: request.headers.get('x-forwarded-for') || undefined,
            userAgent: request.headers.get('user-agent') || undefined,
            severity: 'warning',
        })

        return NextResponse.json(result)
    } catch (error) {
        console.error('Error revoking license:', error)
        const message = error instanceof Error ? error.message : 'Failed to revoke license'
        return NextResponse.json({ error: { code: 'REVOCATION_ERROR', message } }, { status: 400 })
    }
})
