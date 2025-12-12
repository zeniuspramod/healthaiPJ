import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { AdministratorProvisioningServiceFixed } from '@/lib/services/administrator-provisioning-service-fixed'
import { AuditService } from '@/lib/services/audit-service'

// POST /api/super-admin/tenants/[id]/admin - Create tenant admin
export const POST = withSuperAdmin(async (request: NextRequest, context: any) => {
    try {
        const params = await context.params
        const tenantId = params.id
        const body = await request.json()

        // Validate required fields
        const requiredFields = ['firstName', 'lastName', 'email']
        for (const field of requiredFields) {
            if (!body[field]) {
                return NextResponse.json(
                    { error: { code: 'VALIDATION_ERROR', message: `Missing required field: ${field}`, field } },
                    { status: 400 }
                )
            }
        }

        const result = await AdministratorProvisioningServiceFixed.createAdministrator(tenantId, {
            firstName: body.firstName,
            lastName: body.lastName,
            email: body.email,
            phone: body.phone,
            role: body.role || 'admin',
            passwordMethod: body.passwordMethod || 'generate',
            password: body.password
        })

        // Log the action
        await AuditService.logTenantAdminCreation(
            context.session.user.id,
            tenantId,
            result.user.email,
            request.headers.get('x-forwarded-for') || undefined,
            request.headers.get('user-agent') || undefined
        )

        return NextResponse.json(result, { status: 201 })
    } catch (error) {
        console.error('Error creating tenant admin:', error)
        const message = error instanceof Error ? error.message : 'Failed to create tenant admin'
        return NextResponse.json({ error: { code: 'CREATION_ERROR', message } }, { status: 400 })
    }
})
