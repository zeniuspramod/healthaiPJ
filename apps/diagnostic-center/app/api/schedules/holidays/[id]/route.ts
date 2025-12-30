import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { HolidayService } from "@healthai/services"

// PUT /api/schedules/holidays/[id] - Update holiday
export async function PUT(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { id } = await params
        const tenantId = session.user.tenantId
        const body = await req.json()

        const holiday = await HolidayService.updateHoliday(tenantId, id, {
            name: body.name,
            description: body.description,
            startDate: body.startDate ? new Date(body.startDate) : undefined,
            endDate: body.endDate ? new Date(body.endDate) : undefined,
            holidayType: body.holidayType,
            isRecurring: body.isRecurring,
            recurrencePattern: body.recurrencePattern,
            affectedServices: body.affectedServices,
            isActive: body.isActive
        })

        return NextResponse.json(holiday)
    } catch (error: any) {
        console.error("Error updating holiday:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}

// DELETE /api/schedules/holidays/[id] - Delete holiday
export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { id } = await params
        const tenantId = session.user.tenantId

        await HolidayService.deleteHoliday(tenantId, id)

        return NextResponse.json({ success: true })
    } catch (error: any) {
        console.error("Error deleting holiday:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
