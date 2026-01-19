import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'
import { VendorService } from '@healthai/services'
import { withRateLimit, RateLimitPresets } from "@healthai/services"
import { CreateVendorSchema, validateRequest } from "@/lib/validation/inventory-schemas"

/**
 * GET /api/vendors
 * Fetch all vendors with optional activeOnly filter
 * 
 * @param request - Request object
 * @returns List of vendors
 */
async function getHandler(request: NextRequest): Promise<NextResponse> {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const activeOnlyParam = searchParams.get('activeOnly')

        // Handle three cases: all (no param), active (true), inactive (false)
        let filter: { isActive?: boolean } = {}
        if (activeOnlyParam === 'true') {
            filter = { isActive: true }
        } else if (activeOnlyParam === 'false') {
            filter = { isActive: false }
        }
        // If activeOnlyParam is null, filter remains {} (fetch all)

        const vendors = await VendorService.findMany(user.tenantId, filter)

        // No caching - vendor data changes frequently
        return NextResponse.json(vendors, { status: 200 })
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('[Vendor API] Failed to fetch vendors', {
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
 * POST /api/vendors
 * Create new vendor
 * 
 * @param request - Request object
 * @returns Created vendor
 */
async function postHandler(request: NextRequest): Promise<NextResponse> {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()

        // Validate request body
        const validation = validateRequest(CreateVendorSchema, body)
        if (!validation.success) {
            return NextResponse.json({ error: validation.error }, { status: 400 })
        }

        const vendor = await VendorService.create(user.tenantId, validation.data)

        return NextResponse.json(vendor, { status: 201 })
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('[Vendor API] Failed to create vendor', {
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
