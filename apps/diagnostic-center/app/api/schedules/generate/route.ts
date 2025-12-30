import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { SlotGenerationService } from "@healthai/services"

// POST /api/schedules/generate - Generate slots
export async function POST(req: NextRequest) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const tenantId = session.user.tenantId
        const body = await req.json()

        const { source, startDate, endDate, templateId, userIds, serviceTypes, respectHolidays } = body

        const dateRange = {
            start: new Date(startDate),
            end: new Date(endDate)
        }

        let slots

        if (source === 'template' && templateId) {
            // Generate from specific template
            slots = await SlotGenerationService.generateSlotsFromTemplate(
                tenantId,
                templateId,
                dateRange
            )
        } else if (source === 'user_schedules') {
            // Generate from user schedules
            slots = await SlotGenerationService.generateSlotsFromUserSchedules(
                tenantId,
                dateRange,
                {
                    userIds,
                    serviceTypes,
                    respectHolidays: respectHolidays ?? true
                }
            )
        } else {
            return new NextResponse("Invalid source. Must be 'template' or 'user_schedules'", { status: 400 })
        }

        return NextResponse.json({
            success: true,
            slotsGenerated: slots.length,
            slots
        })
    } catch (error: any) {
        console.error("Error generating slots:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
