import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { prisma } from '@/lib/db'
import { SubscriptionService } from '@/lib/services/subscription-service'

// PATCH /api/subscriptions/[id]/licenses/[licenseId] - Update license quantity
export const PATCH = withSuperAdmin(async (
    request: NextRequest,
    context: { params: Promise<{ id: string; licenseId: string }> }
) => {
    try {
        const params = await context.params
        const body = await request.json()
        const { quantity } = body

        // Validate quantity
        if (!quantity || quantity < 1) {
            return NextResponse.json(
                { error: { message: 'Quantity must be at least 1' } },
                { status: 400 }
            )
        }

        // Update the subscription license
        const updatedLicense = await prisma.subscriptionLicense.update({
            where: { id: params.licenseId },
            data: { quantity },
            include: { subscription: true }
        })

        // Sync tenant limits
        if (updatedLicense.subscription) {
            await SubscriptionService.syncTenantLimits(updatedLicense.subscription.tenantId)
        }

        return NextResponse.json(updatedLicense)
    } catch (error) {
        console.error('Error updating license quantity:', error)
        return NextResponse.json(
            { error: { message: 'Failed to update license quantity' } },
            { status: 500 }
        )
    }
})
