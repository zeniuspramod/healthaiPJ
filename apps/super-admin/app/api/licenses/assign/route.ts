import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { LicenseService } from '@/lib/services/license-service'
import { AuditService } from '@/lib/services/audit-service'

// POST /api/super-admin/licenses/assign - Assign license to tenant
export const POST = withSuperAdmin(async (request: NextRequest, context: any) => {
    try {
        const body = await request.json()

        // Validate required fields
        if (!body.tenantId || !body.licenseTypeKey) {
            return NextResponse.json(
                { error: { code: 'VALIDATION_ERROR', message: 'tenantId and licenseTypeKey are required' } },
                { status: 400 }
            )
        }

        const license = await LicenseService.assignLicense({
            tenantId: body.tenantId,
            licenseTypeKey: body.licenseTypeKey,
            quantity: body.quantity,
        })

        // Log the action
        await AuditService.logLicenseAssignment(
            context.session.user.id,
            body.tenantId,
            body.licenseTypeKey,
            body.quantity,
            request.headers.get('x-forwarded-for') || undefined,
            request.headers.get('user-agent') || undefined
        )

        return NextResponse.json(license, { status: 201 })
    } catch (error) {
        console.error('Error assigning license:', error)
        const message = error instanceof Error ? error.message : 'Failed to assign license'
        return NextResponse.json({ error: { code: 'ASSIGNMENT_ERROR', message } }, { status: 400 })
    }
})
