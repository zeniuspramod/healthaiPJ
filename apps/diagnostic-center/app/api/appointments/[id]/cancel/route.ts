
import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { UnifiedAppointmentService, withRateLimit, RateLimitPresets } from "@healthai/services"

async function postHandler(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const user = await getCurrentUser()
    if (!user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { id } = await params
        const body = await req.json()
        const { reason } = body

        if (!reason) {
            return new NextResponse("Cancellation reason is required", { status: 400 })
        }

        const appointment = await UnifiedAppointmentService.cancelAppointment(
            user.tenantId,
            id,
            reason
        )

        // Emit Socket.IO event
        const { SocketEvents } = await import('@/lib/socket/socket-events')
        SocketEvents.emitAppointmentCancelled(user.tenantId, appointment, reason)

        return NextResponse.json(appointment)
    } catch (error: any) {
        console.error("Error cancelling appointment:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}

export const POST = withRateLimit(postHandler, RateLimitPresets.userManagement)
