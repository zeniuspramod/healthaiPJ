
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
        const { reason } = body

        if (!reason) {
            return new NextResponse("Cancellation reason is required", { status: 400 })
        }

        const appointment = await AppointmentService.cancelAppointment(
            session.user.tenantId,
            id,
            reason
        )

        // Emit Socket.IO event
        const { SocketEvents } = await import('@/lib/socket/socket-events')
        SocketEvents.emitAppointmentCancelled(session.user.tenantId, appointment, reason)

        return NextResponse.json(appointment)
    } catch (error: any) {
        console.error("Error cancelling appointment:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
