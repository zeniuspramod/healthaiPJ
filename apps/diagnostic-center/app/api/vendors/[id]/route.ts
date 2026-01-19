import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'
import { VendorService } from '@healthai/services'
import { withRateLimit, RateLimitPresets } from "@healthai/services"
import { UpdateVendorSchema, validateRequest } from "@/lib/validation/inventory-schemas"

export const dynamic = 'force-dynamic'

/**
 * GET /api/vendors/[id]
 * Get vendor by ID
 * Query params: include=relations to include purchase orders and inventory items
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
        const { searchParams } = new URL(request.url)
        const includeRelations = searchParams.get('include') === 'relations'

        let vendor
        if (includeRelations) {
            vendor = await VendorService.findByIdWithRelations(user.tenantId, id)
        } else {
            vendor = await VendorService.findById(user.tenantId, id)
        }

        if (!vendor) {
            return NextResponse.json({ error: "Vendor not found" }, { status: 404 })
        }

        // No caching - vendor data changes frequently
        return NextResponse.json(vendor, { status: 200 })
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('[Vendor API] Failed to fetch vendor', {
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
 * PUT /api/vendors/[id]
 * Update vendor
 * 
 * @param request - Request object
 * @param params - Route parameters
 * @returns Updated vendor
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
        const validation = validateRequest(UpdateVendorSchema, body)
        if (!validation.success) {
            return NextResponse.json({ error: validation.error }, { status: 400 })
        }

        const vendor = await VendorService.update(user.tenantId, id, validation.data)

        return NextResponse.json(vendor)
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('[Vendor API] Failed to update vendor', {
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
 * DELETE /api/vendors/[id]
 * Delete vendor (soft delete)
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

        await VendorService.delete(user.tenantId, id)

        return NextResponse.json({ success: true })
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('[Vendor API] Failed to delete vendor', {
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
export const DELETE = withRateLimit(deleteHandler, RateLimitPresets.sensitive)
