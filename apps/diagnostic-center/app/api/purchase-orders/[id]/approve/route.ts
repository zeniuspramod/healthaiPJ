import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'
import { PurchaseOrderService } from '@healthai/services'
import { withRateLimit, RateLimitPresets } from "@healthai/services"
import { ApprovePurchaseOrderSchema, validateRequest } from "@/lib/validation/purchase-order-schemas"

export const dynamic = 'force-dynamic'

/**
 * PUT /api/purchase-orders/[id]/approve
 * Approve purchase order
 * 
 * @param request - Request object
 * @param context - Route context with params
 * @returns Approved purchase order
 */
async function putHandler(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId || !user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { id } = await context.params
        const body = await request.json()

        // Validate request body
        const validation = validateRequest(ApprovePurchaseOrderSchema, body)
        if (!validation.success) {
            return NextResponse.json({ error: validation.error }, { status: 400 })
        }

        const purchaseOrder = await PurchaseOrderService.approve(
            user.tenantId,
            id,
            validation.data.approvedBy
        )

        return NextResponse.json(purchaseOrder, { status: 200 })
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('[PurchaseOrder API] Failed to approve purchase order', {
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
