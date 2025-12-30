
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { DiagnosticAppointmentService as AppointmentService } from "@healthai/services"

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const appointment = await AppointmentService.checkInPatient(
            session.user.tenantId,
            params.id
        )

        // If appointment has linked lab order, update its status
        if (appointment.serviceId) {
            const { getDiagnosticTenantContext } = await import('@healthai/database')
            const { db } = await getDiagnosticTenantContext(session.user.tenantId)

            await db.labOrder.update({
                where: { id: appointment.serviceId },
                data: {
                    status: 'pending_collection'
                }
            })
        }

        // Emit Socket.IO event
        const { SocketEvents } = await import('@/lib/socket/socket-events')
        SocketEvents.emitAppointmentCheckedIn(session.user.tenantId, appointment)

        return NextResponse.json(appointment)
    } catch (error: any) {
        console.error("Error checking in appointment:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
