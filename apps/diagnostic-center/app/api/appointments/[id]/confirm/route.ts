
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
        const appointment = await AppointmentService.confirmAppointment(
            session.user.tenantId,
            id
        )

        // Emit Socket.IO event
        const { SocketEvents } = await import('@/lib/socket/socket-events')
        SocketEvents.emitAppointmentConfirmed(session.user.tenantId, appointment)

        return NextResponse.json(appointment)
    } catch (error: any) {
        console.error("Error confirming appointment:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
