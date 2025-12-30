
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { ScheduleService } from "@healthai/services"

export async function GET(req: NextRequest) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { searchParams } = new URL(req.url)
        const serviceType = searchParams.get("serviceType")
        const doctorId = searchParams.get("doctorId")
        const date = searchParams.get("date")
        const startDate = searchParams.get("startDate")
        const endDate = searchParams.get("endDate")
        const isActive = searchParams.get("isActive")

        const filters: any = {}

        if (serviceType) filters.serviceType = serviceType
        if (doctorId) filters.doctorId = doctorId
        if (isActive !== null) filters.isActive = isActive === 'true'

        if (date) {
            filters.date = new Date(date)
        } else if (startDate && endDate) {
            filters.dateRange = {
                start: new Date(startDate),
                end: new Date(endDate)
            }
        }

        const slots = await ScheduleService.getSlots(session.user.tenantId, filters)

        return NextResponse.json(slots)
    } catch (error: any) {
        console.error("Error fetching schedules:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}

export async function POST(req: NextRequest) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const body = await req.json()
        const { serviceType, doctorId, roomId, date, startTime, endTime, duration, maxBookings } = body

        if (!serviceType || !date || !startTime || !endTime || !duration) {
            return new NextResponse("Missing required fields", { status: 400 })
        }

        const slot = await ScheduleService.createSlot(session.user.tenantId, {
            serviceType,
            doctorId,
            roomId,
            date: new Date(date),
            startTime,
            endTime,
            duration,
            maxBookings: maxBookings || 1
        })

        // Emit Socket.IO event
        const { SocketEvents } = await import('@/lib/socket/socket-events')
        SocketEvents.emitSlotCreated(session.user.tenantId, slot)

        return NextResponse.json(slot)
    } catch (error: any) {
        console.error("Error creating schedule:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
