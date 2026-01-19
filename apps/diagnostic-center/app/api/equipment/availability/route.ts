import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'
import { EquipmentService } from '@healthai/services'
import { withRateLimit, RateLimitPresets } from "@healthai/services"
import { GetAvailableEquipmentSchema, validateRequest } from "@/lib/validation/equipment-schemas"

export const dynamic = 'force-dynamic'

/**
 * GET /api/equipment/availability
 * Get available equipment for a specific type, date, and time
 * 
 * @param request - Request object
 * @returns Array of available equipment
 */
async function getHandler(request: NextRequest): Promise<NextResponse> {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const queryData = {
            type: searchParams.get('type'),
            date: searchParams.get('date'),
            time: searchParams.get('time')
        }

        // Validate query parameters
        const validation = validateRequest(GetAvailableEquipmentSchema, queryData)
        if (!validation.success) {
            return NextResponse.json({ error: validation.error }, { status: 400 })
        }

        const equipment = await EquipmentService.getAvailableEquipment(
            user.tenantId,
            validation.data.type,
            validation.data.date,
            validation.data.time
        )

        // Add PWA cache headers (short cache for availability)
        return NextResponse.json(equipment, {
            headers: {
                'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120'
            }
        })
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('[Equipment API] Failed to get available equipment', {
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
