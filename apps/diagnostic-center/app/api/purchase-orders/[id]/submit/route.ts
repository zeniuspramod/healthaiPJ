import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'
import { PurchaseOrderService } from '@healthai/services'
import { withRateLimit, RateLimitPresets } from "@healthai/services"

export const dynamic = 'force-dynamic'

/**
 * PUT /api/purchase-orders/[id]/submit
 * Submit purchase order for approval (DRAFT → PENDING)
 */
async function putHandler(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { id } = await context.params

        const purchaseOrder = await PurchaseOrderService.submitForApproval(user.tenantId, id)

        return NextResponse.json(purchaseOrder, { status: 200 })
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('[PurchaseOrder API] Failed to submit purchase order', {
            error: errorMessage,
            tenantId: (await getCurrentUser())?.tenantId
        })
        return NextResponse.json(
            { error: errorMessage },
            { status: 500 }
        )
    }
}

export const PUT = withRateLimit(putHandler, RateLimitPresets.sensitive)
