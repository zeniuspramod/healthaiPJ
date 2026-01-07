import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { LabOrderService } from "@healthai/services"

export async function PATCH(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const user = await getCurrentUser()
    if (!user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { id } = await params
        const body = await req.json()
        const { action } = body

        const tenantId = user.tenantId
        const userId = user.id

        let result

        switch (action) {
            case 'start_collection':
                result = await LabOrderService.markSampleCollectionStarted(tenantId, id, userId)
                break

            case 'complete_collection':
                result = await LabOrderService.markSampleCollected(tenantId, id, userId)
                break

            case 'start_processing':
                result = await LabOrderService.markProcessingStarted(tenantId, id, userId)
                break

            case 'complete_processing':
                result = await LabOrderService.markProcessingCompleted(tenantId, id, userId)
                break

            case 'verify_results':
                result = await LabOrderService.markResultsVerified(tenantId, id, userId)
                break

            case 'release_results':
                result = await LabOrderService.markResultsReleased(tenantId, id, userId)
                break

            default:
                return new NextResponse("Invalid action", { status: 400 })
        }

        // Emit Socket.IO event for real-time updates
        try {
            const { SocketEvents } = await import('@/lib/socket/socket-events')
            SocketEvents.emitQueueItemAdded(tenantId, {
                queueToken: result.queueToken || '',
                patientId: result.patientId,
                orderId: result.id,
                type: 'lab'
            })

            // Trigger full refresh
            const { emitQueueUpdate } = await import('@/lib/socket-server')
            emitQueueUpdate(tenantId, { type: 'lab' })

        } catch (socketError) {
            console.error('Socket.IO event failed:', socketError)
            // Don't fail the request if socket fails
        }

        return NextResponse.json(result)
    } catch (error: any) {
        console.error("Error updating lab order:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
