
import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { ScheduleService } from "@healthai/services"

export async function POST(req: NextRequest) {
    const user = await getCurrentUser()
    if ( !user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const body = await req.json()
        const {
            serviceType,
            doctorId,
            roomId,
            startDate,
            endDate,
            daysOfWeek,
            timeSlots
        } = body

        if (!serviceType || !startDate || !endDate || !daysOfWeek || !timeSlots) {
            return new NextResponse("Missing required fields", { status: 400 })
        }

        const result = await ScheduleService.createRecurringSlots(user.tenantId, {
            serviceType,
            doctorId,
            roomId,
            startDate: new Date(startDate),
            endDate: new Date(endDate),
            daysOfWeek,
            timeSlots
        })

        // Emit Socket.IO event
        const { SocketEvents } = await import('@/lib/socket/socket-events')
        SocketEvents.emitRecurringSlotsCreated(user.tenantId, result.count)

        return NextResponse.json(result)
    } catch (error: any) {
        console.error("Error creating recurring schedules:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
