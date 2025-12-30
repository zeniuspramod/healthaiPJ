import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { SlotGenerationService } from "@healthai/services"

// POST /api/schedules/regenerate - Regenerate slots
export async function POST(req: NextRequest) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const tenantId = session.user.tenantId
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
