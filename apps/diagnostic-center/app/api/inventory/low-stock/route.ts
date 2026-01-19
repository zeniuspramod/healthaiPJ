import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'
import { InventoryService } from '@healthai/services'
import { withRateLimit, RateLimitPresets } from "@healthai/services"

/**
 * GET /api/inventory/low-stock
 * Get items with low stock (currentStock <= minStock)
 * 
 * @param request - Request object
 * @returns Array of low stock items
 */
async function getHandler(request: NextRequest): Promise<NextResponse> {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const items = await InventoryService.getLowStockItems(user.tenantId)

        // Add PWA cache headers (shorter cache for alerts)
        return NextResponse.json(items, {
            headers: {
                'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120'
            }
        })
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('[Inventory API] Failed to fetch low stock items', {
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
