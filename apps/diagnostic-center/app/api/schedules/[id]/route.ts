
import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { ScheduleService, withRateLimit, RateLimitPresets } from "@healthai/services"

async function getHandler(req: NextRequest, context: { params: Promise<{ id: string }> }) {
    const { id } = await context.params
    const user = await getCurrentUser()
    if ( !user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const slots = await ScheduleService.getSlots(user.tenantId, {})
        const slot = slots.find(s => s.id === id)

        if (!slot) {
            return new NextResponse("Slot not found", { status: 404 })
        }

        return NextResponse.json(slot)
    } catch (error: any) {
        console.error("Error fetching schedule:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}

async function putHandler(req: NextRequest, context: { params: Promise<{ id: string }> }) {
    const { id } = await context.params
    const user = await getCurrentUser()
    if ( !user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const body = await req.json()
        const { serviceType, doctorId, roomId, date, startTime, endTime, duration, maxBookings } = body

        const slot = await ScheduleService.updateSlot(user.tenantId, id, {
            serviceType,
            doctorId,
            roomId,
            date: date ? new Date(date) : undefined,
            startTime,
            endTime,
            duration,
            maxBookings
        })

        // Emit Socket.IO event
        const { SocketEvents } = await import('@/lib/socket/socket-events')
        SocketEvents.emitSlotUpdated(user.tenantId, slot)

        return NextResponse.json(slot)
    } catch (error: any) {
        console.error("Error updating schedule:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}

async function deleteHandler(req: NextRequest, context: { params: Promise<{ id: string }> }) {
    const { id } = await context.params
    const user = await getCurrentUser()
    if ( !user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        await ScheduleService.deleteSlot(user.tenantId, id)

        // Emit Socket.IO event
        const { SocketEvents } = await import('@/lib/socket/socket-events')
        SocketEvents.emitSlotDeleted(user.tenantId, id)

        return NextResponse.json({ success: true })
    } catch (error: any) {
        console.error("Error deleting schedule:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}

// Apply rate limiting: 100 requests per 15 minutes for general CRUD operations
export const GET = withRateLimit(getHandler, RateLimitPresets.general)
export const PUT = withRateLimit(putHandler, RateLimitPresets.general)
export const DELETE = withRateLimit(deleteHandler, RateLimitPresets.general)
