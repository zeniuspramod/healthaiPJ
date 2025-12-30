
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { DiagnosticAppointmentService as AppointmentService } from "@healthai/services"

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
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
            session.user.tenantId,
            id,
            newSlotId,
            new Date(newDate),
            newTime
        )

        // Emit Socket.IO event
        const { SocketEvents } = await import('@/lib/socket/socket-events')
        SocketEvents.emitAppointmentRescheduled(session.user.tenantId, appointment)

        return NextResponse.json(appointment)
    } catch (error: any) {
        console.error("Error rescheduling appointment:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
