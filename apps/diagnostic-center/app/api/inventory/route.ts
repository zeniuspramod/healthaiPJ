import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'
import { InventoryService } from '@healthai/services'
import { withRateLimit, RateLimitPresets } from "@healthai/services"
import { CreateInventoryItemSchema, InventoryFiltersSchema, validateRequest } from "@/lib/validation/inventory-schemas"

/**
 * GET /api/inventory
 * Fetch all inventory items with optional filters
 * 
 * @param request - Request object
 * @returns List of inventory items
 */
async function getHandler(request: NextRequest): Promise<NextResponse> {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const filters = {
            category: searchParams.get('category') || undefined,
            lowStock: searchParams.get('lowStock') === 'true' || undefined,
            expiringIn: searchParams.get('expiringIn') ? parseInt(searchParams.get('expiringIn')!) : undefined,
            vendorId: searchParams.get('vendorId') || undefined
        }

        // Validate filters
        const validation = validateRequest(InventoryFiltersSchema, filters)
        if (!validation.success) {
            return NextResponse.json({ error: validation.error }, { status: 400 })
        }

        const items = await InventoryService.findMany(user.tenantId, validation.data)

        return NextResponse.json(items, {
            status: 200,
            headers: {
                'Cache-Control': 'private, max-age=300' // 5 minutes
            }
        })
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('[Inventory API] Failed to fetch inventory items', {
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
 * POST /api/inventory
 * Create new inventory item
 * 
 * @param request - Request object
 * @returns Created inventory item
 */
async function postHandler(request: NextRequest): Promise<NextResponse> {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()

        // Validate request body
        const validation = validateRequest(CreateInventoryItemSchema, body)
        if (!validation.success) {
            return NextResponse.json({ error: validation.error }, { status: 400 })
        }

        const item = await InventoryService.create(user.tenantId, validation.data)

        return NextResponse.json(item, { status: 201 })
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('[Inventory API] Failed to create inventory item', {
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
