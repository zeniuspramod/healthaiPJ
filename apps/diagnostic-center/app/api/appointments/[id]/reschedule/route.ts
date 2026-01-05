
import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { DiagnosticAppointmentService as AppointmentService } from "@healthai/services"

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const user = await getCurrentUser()
    if ( !user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { id } = await params
        const body = await req.json()
        const { newSlotId, newDate, newTime } = body

        if (!newSlotId || !newDate || !newTime) {
            return new NextResponse("Missing required fields", { status: 400 })
        }

        const appointment = await AppointmentService.rescheduleAppointment(
            user.tenantId,
            id,
            newSlotId,
            new Date(newDate),
            newTime
        )

        // Emit Socket.IO event
        const { SocketEvents } = await import('@/lib/socket/socket-events')
        SocketEvents.emitAppointmentRescheduled(user.tenantId, appointment)

        return NextResponse.json(appointment)
    } catch (error: any) {
        console.error("Error rescheduling appointment:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
