import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { SubscriptionService } from '@/lib/services/subscription-service'
import { AuditService } from '@/lib/services/audit-service'
import { prisma } from '@/lib/db'

// GET /api/super-admin/subscriptions/[id] - Get subscription details
export const GET = withSuperAdmin(async (request: NextRequest, context: any) => {
    try {
        const params = await context.params
        const subscription = await prisma.subscription.findUnique({
            where: { id: params.id },
            include: {
                tenant: true,
                licenses: {
                    include: {
                        licenseType: true,
                    },
                },
            },
        })

        if (!subscription) {
            return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'Subscription not found' } }, { status: 404 })
        }

        return NextResponse.json(subscription)
    } catch (error) {
        console.error('Error fetching subscription:', error)
        return NextResponse.json(
            { error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch subscription' } },
            { status: 500 }
        )
    }
})

// PATCH /api/super-admin/subscriptions/[id] - Update subscription
export const PATCH = withSuperAdmin(async (request: NextRequest, context: any) => {
    try {
        const params = await context.params
        const body = await request.json()

        const subscription = await SubscriptionService.updateSubscription(params.id, body)

        // Log the action
        await AuditService.createLog({
            adminId: context.session.user.id,
            adminType: 'super_admin',
            action: 'update_subscription',
            entityType: 'subscription',
            entityId: params.id,
            afterState: subscription,
            ipAddress: request.headers.get('x-forwarded-for') || undefined,
            userAgent: request.headers.get('user-agent') || undefined,
        })

        return NextResponse.json(subscription)
    } catch (error) {
        console.error('Error updating subscription:', error)
        const message = error instanceof Error ? error.message : 'Failed to update subscription'
        return NextResponse.json({ error: { code: 'UPDATE_ERROR', message } }, { status: 400 })
    }
})

// DELETE /api/super-admin/subscriptions/[id] - Cancel subscription
export const DELETE = withSuperAdmin(async (request: NextRequest, context: any) => {
    try {
        const params = await context.params

        const subscription = await SubscriptionService.cancelSubscription(params.id)

        // Log the action
        await AuditService.createLog({
            adminId: context.session.user.id,
            adminType: 'super_admin',
            action: 'cancel_subscription',
            entityType: 'subscription',
            entityId: params.id,
            afterState: subscription,
            ipAddress: request.headers.get('x-forwarded-for') || undefined,
            userAgent: request.headers.get('user-agent') || undefined,
            severity: 'warning',
        })

        return NextResponse.json(subscription)
    } catch (error) {
        console.error('Error cancelling subscription:', error)
        const message = error instanceof Error ? error.message : 'Failed to cancel subscription'
        return NextResponse.json({ error: { code: 'CANCELLATION_ERROR', message } }, { status: 400 })
    }
})
