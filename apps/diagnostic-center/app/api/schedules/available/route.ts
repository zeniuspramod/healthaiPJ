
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

        if (!date) {
            return new NextResponse("Date parameter required", { status: 400 })
        }

        const filters: any = {
            date: new Date(date),
            isActive: true
        }

        if (serviceType) filters.serviceType = serviceType
        if (doctorId) filters.doctorId = doctorId

        const slots = await ScheduleService.getAvailableSlots(session.user.tenantId, filters)

        // Transform to match frontend expectations
        const availableSlots = slots.map(slot => ({
            id: slot.id,
            startTime: slot.startTime,
            endTime: slot.endTime,
            available: slot.currentBookings < slot.maxBookings,
            capacity: {
                max: slot.maxBookings,
                current: slot.currentBookings,
                remaining: slot.maxBookings - slot.currentBookings
            },
            fastingSupported: slot.serviceType === 'lab_test' && parseInt(slot.startTime.split(':')[0]) < 10
        }))

        return NextResponse.json(availableSlots)
    } catch (error: any) {
        console.error("Error fetching available slots:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
