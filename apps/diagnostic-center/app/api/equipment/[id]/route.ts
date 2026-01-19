import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'
import { EquipmentService } from '@healthai/services'
import { withRateLimit, RateLimitPresets } from "@healthai/services"
import { UpdateEquipmentSchema, validateRequest } from "@/lib/validation/equipment-schemas"

export const dynamic = 'force-dynamic'

/**
 * PUT /api/equipment/[id]
 * Update equipment
 * 
 * @param request - Request object
 * @param params - Route parameters
 * @returns Updated equipment
 */
export async function PUT(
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
        const validation = validateRequest(UpdateEquipmentSchema, body)
        if (!validation.success) {
            return NextResponse.json({ error: validation.error }, { status: 400 })
        }

        const equipment = await EquipmentService.update(user.tenantId, id, validation.data)

        return NextResponse.json(equipment)
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('[Equipment API] Failed to update equipment', {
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
 * DELETE /api/equipment/[id]
 * Delete equipment
 * 
 * @param request - Request object
 * @param params - Route parameters
 * @returns Success response
 */
export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { id } = await params

        await EquipmentService.delete(user.tenantId, id)

        return NextResponse.json({ success: true })
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('[Equipment API] Failed to delete equipment', {
            error: errorMessage,
            tenantId: (await getCurrentUser())?.tenantId
        })
        return NextResponse.json(
            { error: errorMessage },
            { status: 500 }
        )
    }
}

