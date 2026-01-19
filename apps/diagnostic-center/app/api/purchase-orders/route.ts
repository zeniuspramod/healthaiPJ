import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'
import { PurchaseOrderService } from '@healthai/services'
import { withRateLimit, RateLimitPresets } from "@healthai/services"
import { CreatePurchaseOrderSchema, PurchaseOrderFiltersSchema, validateRequest } from "@/lib/validation/purchase-order-schemas"

export const dynamic = 'force-dynamic'

/**
 * GET /api/purchase-orders
 * Fetch all purchase orders with optional filters
 * 
 * @param request - Request object
 * @returns List of purchase orders
 */
async function getHandler(request: NextRequest): Promise<NextResponse> {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const filters = {
            status: searchParams.get('status') || undefined,
            vendorId: searchParams.get('vendorId') || undefined,
            fromDate: searchParams.get('fromDate') ? new Date(searchParams.get('fromDate')!) : undefined,
            toDate: searchParams.get('toDate') ? new Date(searchParams.get('toDate')!) : undefined
        }

        // Validate filters
        const validation = validateRequest(PurchaseOrderFiltersSchema, filters)
        if (!validation.success) {
            return NextResponse.json({ error: validation.error }, { status: 400 })
        }

        const purchaseOrders = await PurchaseOrderService.findMany(user.tenantId, validation.data)

        return NextResponse.json(purchaseOrders, {
            status: 200,
            headers: {
                'Cache-Control': 'private, max-age=300' // 5 minutes
            }
        })
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('[PurchaseOrder API] Failed to fetch purchase orders', {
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
 * POST /api/purchase-orders
 * Create new purchase order
 * 
 * @param request - Request object
 * @returns Created purchase order
 */
async function postHandler(request: NextRequest): Promise<NextResponse> {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()

        // Validate request body
        const validation = validateRequest(CreatePurchaseOrderSchema, body)
        if (!validation.success) {
            return NextResponse.json({ error: validation.error }, { status: 400 })
        }

        const purchaseOrder = await PurchaseOrderService.create(user.tenantId, validation.data, user.id)

        return NextResponse.json(purchaseOrder, { status: 201 })
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('[PurchaseOrder API] Failed to create purchase order', {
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
