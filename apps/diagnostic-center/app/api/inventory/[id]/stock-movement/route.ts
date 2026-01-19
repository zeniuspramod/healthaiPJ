import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'
import { InventoryService } from '@healthai/services'
import { withRateLimit, RateLimitPresets } from "@healthai/services"
import { StockMovementSchema, validateRequest } from "@/lib/validation/inventory-schemas"

/**
 * POST /api/inventory/[id]/stock-movement
 * Record stock movement (IN/OUT/ADJUSTMENT/WASTAGE/RETURN)
 * 
 * @param request - Request object
 * @param params - Route parameters
 * @returns Created stock movement
 */
async function postHandler(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { id } = await params
        const body = await request.json()

        // Add inventoryItemId and performedBy to the body
        const movementData = {
            ...body,
            inventoryItemId: id,
            performedBy: user.id
        }

        // Validate request body
        const validation = validateRequest(StockMovementSchema, movementData)
        if (!validation.success) {
            return NextResponse.json({ error: validation.error }, { status: 400 })
        }

        const movement = await InventoryService.recordStockMovement(
            user.tenantId,
            validation.data
        )

        return NextResponse.json(movement, { status: 201 })
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('[Inventory API] Failed to record stock movement', {
            error: errorMessage,
            tenantId: (await getCurrentUser())?.tenantId
        })
        return NextResponse.json(
            { error: errorMessage },
            { status: 500 }
        )
    }
}

export const POST = withRateLimit(postHandler, RateLimitPresets.sensitive)
