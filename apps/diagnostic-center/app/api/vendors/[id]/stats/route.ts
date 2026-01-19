import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'
import { VendorService } from '@healthai/services'
import { withRateLimit, RateLimitPresets } from "@healthai/services"

export const dynamic = 'force-dynamic'

/**
 * GET /api/vendors/[id]/stats
 * Get vendor statistics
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

        const stats = await VendorService.getStatistics(user.tenantId, id)

        return NextResponse.json(stats, { status: 200 })
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('[Vendor API] Failed to fetch vendor statistics', {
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
