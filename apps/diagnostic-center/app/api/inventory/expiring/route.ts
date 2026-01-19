import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'
import { InventoryService } from '@healthai/services'
import { withRateLimit, RateLimitPresets } from "@healthai/services"

/**
 * GET /api/inventory/expiring
 * Get items with batches expiring soon
 * 
 * @param request - Request object
 * @returns Array of items with expiring batches
 */
async function getHandler(request: NextRequest): Promise<NextResponse> {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const days = parseInt(searchParams.get('days') || '30')

        if (days <= 0) {
            return NextResponse.json({ error: 'Days must be positive' }, { status: 400 })
        }

        const items = await InventoryService.getExpiringItems(user.tenantId, days)

        // Add PWA cache headers (shorter cache for alerts)
        return NextResponse.json(items, {
            headers: {
                'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120'
            }
        })
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('[Inventory API] Failed to fetch expiring items', {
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
