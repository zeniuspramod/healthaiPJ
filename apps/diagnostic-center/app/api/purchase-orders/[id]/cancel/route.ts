import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'
import { PurchaseOrderService } from '@healthai/services'
import { withRateLimit, RateLimitPresets } from "@healthai/services"
import { CancelPurchaseOrderSchema, validateRequest } from "@/lib/validation/purchase-order-schemas"

export const dynamic = 'force-dynamic'

/**
 * PUT /api/purchase-orders/[id]/cancel
 * Cancel purchase order with reason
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
        const body = await request.json()

        const validation = validateRequest(CancelPurchaseOrderSchema, body)
        if (!validation.success) {
            return NextResponse.json({ error: validation.error }, { status: 400 })
        }

        const purchaseOrder = await PurchaseOrderService.cancel(
            user.tenantId,
            id,
            validation.data.reason
        )

        return NextResponse.json(purchaseOrder, { status: 200 })
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('[PurchaseOrder API] Failed to cancel purchase order', {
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
