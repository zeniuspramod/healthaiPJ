import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'
import { EquipmentService } from '@healthai/services'
import { withRateLimit, RateLimitPresets } from "@healthai/services"
import { CreateEquipmentSchema, validateRequest } from "@/lib/validation/equipment-schemas"

export const dynamic = 'force-dynamic'

/**
 * GET /api/equipment
 * List all equipment for the tenant
 * 
 * @returns Array of equipment
 */
async function getHandler(request: NextRequest): Promise<NextResponse> {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const equipment = await EquipmentService.findMany(user.tenantId)

        // Add PWA cache headers
        return NextResponse.json(equipment, {
            headers: {
                'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600'
            }
        })
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        // Structured logging (will be replaced with proper logger)
        console.error('[Equipment API] Failed to fetch equipment', {
            error: errorMessage,
            tenantId: (await getCurrentUser())?.tenantId
        })
        return NextResponse.json(
            { error: "Failed to fetch equipment" },
            { status: 500 }
        )
    }
}


/**
 * POST /api/equipment
 * Create new equipment
 * 
 * @returns Created equipment
 */
async function postHandler(request: NextRequest): Promise<NextResponse> {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()

        // Validate request body
        const validation = validateRequest(CreateEquipmentSchema, body)
        if (!validation.success) {
            return NextResponse.json({ error: validation.error }, { status: 400 })
        }

        const equipment = await EquipmentService.create(user.tenantId, validation.data)

        return NextResponse.json(equipment, { status: 201 })
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('[Equipment API] Failed to create equipment', {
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
export const POST = withRateLimit(postHandler, RateLimitPresets.sensitive)


