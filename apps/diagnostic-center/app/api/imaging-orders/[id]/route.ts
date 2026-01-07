import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function PATCH(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const user = await getCurrentUser()
    if (!user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { id } = await params // Await params in Next.js 15+
        const body = await req.json()
        const { status, findings, impression, imageUrls, reportedAt } = body

        const { db } = await getDiagnosticTenantContext(user.tenantId)

        // Build update data
        const updateData: any = {}

        if (status) {
            updateData.status = status

            // Set workflow timestamps based on status
            if (status === 'in_progress') {
                updateData.imagingStartedAt = new Date()
            }
        }

        if (findings) updateData.findings = findings
        if (impression) updateData.impression = impression
        if (imageUrls) updateData.imageUrls = imageUrls

        // Set timestamps for report workflow
        if (reportedAt) {
            updateData.reportedAt = new Date(reportedAt)
            updateData.status = 'completed'
            updateData.imagingCompletedAt = new Date()
        }

        // If findings or impression provided, mark report as started
        if ((findings || impression)) {
            updateData.reportStartedAt = new Date()
        }

        // If report is being completed, set imaging completed timestamp
        if (status === 'completed') {
            updateData.imagingCompletedAt = new Date()
        }

        // Always update timestamp
        updateData.updatedAt = new Date()

        // Update imaging order
        const updatedOrder = await db.imagingOrder.update({
            where: {
                id,
                tenantId: user.tenantId
            },
            data: updateData,
            include: {
                patient: true,
                items: true
            }
        })

        // Emit Socket.IO event for real-time updates
        try {
            const { SocketEvents } = await import('@/lib/socket/socket-events')
            SocketEvents.emitQueueItemAdded(user.tenantId, {
                queueToken: updatedOrder.queueToken,
                patientId: updatedOrder.patientId,
                orderId: updatedOrder.id,
                type: 'imaging'
            })

            // Trigger full refresh
            const { emitQueueUpdate } = await import('@/lib/socket-server')
            emitQueueUpdate(user.tenantId, { type: 'imaging' })

        } catch (socketError) {
            console.error('Socket.IO event failed:', socketError)
            // Don't fail the request if socket fails
        }

        return NextResponse.json(updatedOrder)
    } catch (error: any) {
        console.error("Error updating imaging order:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
