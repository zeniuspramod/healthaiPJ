import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'
import { InventoryService } from '@healthai/services'
import { withRateLimit, RateLimitPresets } from "@healthai/services"
import { UpdateInventoryItemSchema, validateRequest } from "@/lib/validation/inventory-schemas"

/**
 * PUT /api/inventory/[id]
 * Update inventory item
 * 
 * @param request - Request object
 * @param params - Route parameters
 * @returns Updated inventory item
 */
async function putHandler(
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

        // Validate request body
        const validation = validateRequest(UpdateInventoryItemSchema, body)
        if (!validation.success) {
            return NextResponse.json({ error: validation.error }, { status: 400 })
        }

        const item = await InventoryService.update(user.tenantId, id, validation.data)

        return NextResponse.json(item)
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('[Inventory API] Failed to update inventory item', {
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
 * DELETE /api/inventory/[id]
 * Delete inventory item (soft delete)
 * 
 * @param request - Request object
 * @param params - Route parameters
 * @returns Success response
 */
async function deleteHandler(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { id } = await params

        await InventoryService.delete(user.tenantId, id)

        return NextResponse.json({ success: true })
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('[Inventory API] Failed to delete inventory item', {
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
export const DELETE = withRateLimit(deleteHandler, RateLimitPresets.sensitive)
