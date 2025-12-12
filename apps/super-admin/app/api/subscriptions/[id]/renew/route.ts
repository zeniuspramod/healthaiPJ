import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { SubscriptionService } from '@/lib/services/subscription-service'
import { AuditService } from '@/lib/services/audit-service'

// POST /api/super-admin/subscriptions/[id]/renew - Renew subscription
export const POST = withSuperAdmin(async (request: NextRequest, context: any) => {
    try {
        const params = await context.params
        const body = await request.json()

        if (!body.durationDays) {
            return NextResponse.json(
                { error: { code: 'VALIDATION_ERROR', message: 'durationDays is required', field: 'durationDays' } },
                { status: 400 }
            )
        }

        const subscription = await SubscriptionService.renewSubscription(params.id, body.durationDays)

        // Log the action
        await AuditService.createLog({
            adminId: context.session.user.id,
            adminType: 'super_admin',
            action: 'renew_subscription',
            entityType: 'subscription',
            entityId: params.id,
            afterState: { endDate: subscription.endDate, durationDays: body.durationDays },
            ipAddress: request.headers.get('x-forwarded-for') || undefined,
            userAgent: request.headers.get('user-agent') || undefined,
        })

        return NextResponse.json(subscription)
    } catch (error) {
        console.error('Error renewing subscription:', error)
        const message = error instanceof Error ? error.message : 'Failed to renew subscription'
        return NextResponse.json({ error: { code: 'RENEWAL_ERROR', message } }, { status: 400 })
    }
})
