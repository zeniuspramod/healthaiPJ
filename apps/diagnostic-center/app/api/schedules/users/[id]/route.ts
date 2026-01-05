import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { UserScheduleService } from "@healthai/services"

// PUT /api/schedules/users/[id] - Update user schedule
export async function PUT(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const user = await getCurrentUser()
    if ( !user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { id } = await params
        const tenantId = user.tenantId
        const scheduleId = id
        const body = await req.json()

        const schedule = await UserScheduleService.updateUserSchedule(
            tenantId,
            scheduleId,
            {
                scheduleType: body.scheduleType,
                effectiveFrom: body.effectiveFrom ? new Date(body.effectiveFrom) : undefined,
                effectiveTo: body.effectiveTo ? new Date(body.effectiveTo) : undefined,
                dayOfWeek: body.dayOfWeek,
                startTime: body.startTime,
                endTime: body.endTime,
                breaks: body.breaks,
                serviceTypes: body.serviceTypes,
                isActive: body.isActive
            }
        )

        return NextResponse.json(schedule)
    } catch (error: any) {
        console.error("Error updating user schedule:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}

// DELETE /api/schedules/users/[id] - Delete user schedule
export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const user = await getCurrentUser()
    if ( !user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { id } = await params
        const tenantId = user.tenantId

        await UserScheduleService.deleteUserSchedule(tenantId, id)

        return NextResponse.json({ success: true })
    } catch (error: any) {
        console.error("Error deleting user schedule:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
