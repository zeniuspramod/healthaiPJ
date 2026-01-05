import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { SlotGenerationService } from "@healthai/services"

// POST /api/schedules/regenerate - Regenerate slots
export async function POST(req: NextRequest) {
    const user = await getCurrentUser()
    if ( !user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const tenantId = user.tenantId
        const body = await req.json()

        const { startDate, endDate, preserveBooked, userIds, serviceTypes } = body

        const dateRange = {
            start: new Date(startDate),
            end: new Date(endDate)
        }

        const result = await SlotGenerationService.regenerateSlots(
            tenantId,
            dateRange,
            {
                preserveBooked: preserveBooked ?? true,
                userIds,
                serviceTypes
            }
        )

        return NextResponse.json({
            success: true,
            ...result
        })
    } catch (error: any) {
        console.error("Error regenerating slots:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
