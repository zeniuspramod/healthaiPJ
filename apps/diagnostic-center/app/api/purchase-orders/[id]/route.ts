import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'
import { PurchaseOrderService } from '@healthai/services'
import { withRateLimit, RateLimitPresets } from "@healthai/services"
import { UpdatePurchaseOrderSchema, validateRequest } from "@/lib/validation/purchase-order-schemas"

export const dynamic = 'force-dynamic'

/**
 * GET /api/purchase-orders/[id]
 * Get purchase order by ID
 * 
 * @param request - Request object
 * @param context - Route context with params
 * @returns Purchase order details
 */
async function getHandler(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { id } = await context.params

        const purchaseOrder = await PurchaseOrderService.findById(user.tenantId, id)

        if (!purchaseOrder) {
            return NextResponse.json({ error: "Purchase order not found" }, { status: 404 })
        }

        // No caching - PO status changes frequently during workflow
        return NextResponse.json(purchaseOrder, { status: 200 })
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('[PurchaseOrder API] Failed to fetch purchase order', {
            error: errorMessage,
            tenantId: (await getCurrentUser())?.tenantId
        })
        return NextResponse.json(
            { error: errorMessage },
            { status: 500 }
        )
    }
}

/**
 * PUT /api/purchase-orders/[id]
 * Update purchase order (DRAFT only)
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

        const validation = validateRequest(UpdatePurchaseOrderSchema, body)
        if (!validation.success) {
            return NextResponse.json({ error: validation.error }, { status: 400 })
        }

        const purchaseOrder = await PurchaseOrderService.update(
            user.tenantId,
            id,
            validation.data
        )

        return NextResponse.json(purchaseOrder, { status: 200 })
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('[PurchaseOrder API] Failed to update purchase order', {
            error: errorMessage,
            tenantId: (await getCurrentUser())?.tenantId
        })
        return NextResponse.json(
            { error: errorMessage },
            { status: 500 }
        )
    }
}

export const GET = withRateLimit(getHandler, RateLimitPresets.common)
export const PUT = withRateLimit(putHandler, RateLimitPresets.sensitive)
