import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { managementDb } from '@healthai/database'
import { TenantService } from '@healthai/services'
import { AuditService } from '@healthai/services'

// PATCH /api/super-admin/tenants/[id]/status - Update tenant status
export const PATCH = withSuperAdmin(async (request: NextRequest, context: any) => {
    try {
        const params = await context.params
        const tenantId = params.id
        const body = await request.json()

        const { status, reason } = body

        if (!status) {
            return NextResponse.json(
                { error: { code: 'VALIDATION_ERROR', message: 'Status is required', field: 'status' } },
                { status: 400 }
            )
        }

        const validStatuses = ['active', 'suspended', 'trial', 'deactivated']
        if (!validStatuses.includes(status)) {
            return NextResponse.json(
                { error: { code: 'VALIDATION_ERROR', message: 'Invalid status value', field: 'status' } },
                { status: 400 }
            )
        }

        const tenant = await TenantService.updateTenantStatus(tenantId, status, reason)

        // Log the action
        await AuditService.logTenantStatusChange(
            context.session.user.id,
            tenantId,
            status,
            reason,
            request.headers.get('x-forwarded-for') || undefined,
            request.headers.get('user-agent') || undefined
        )

        return NextResponse.json(tenant)
    } catch (error) {
        console.error('Error updating tenant status:', error)
        const message = error instanceof Error ? error.message : 'Failed to update tenant status'
        return NextResponse.json({ error: { code: 'UPDATE_ERROR', message } }, { status: 400 })
    }
})
