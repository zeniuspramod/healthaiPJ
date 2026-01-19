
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
        const { newCapacityBlockId, newDate, newTime } = body

        if (!newCapacityBlockId || !newDate || !newTime) {
            return new NextResponse("Missing required fields: newCapacityBlockId, newDate, newTime", { status: 400 })
        }

        const appointment = await UnifiedAppointmentService.rescheduleAppointment(
            user.tenantId,
            id,
            newCapacityBlockId,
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

export const POST = withRateLimit(postHandler, RateLimitPresets.userManagement)
