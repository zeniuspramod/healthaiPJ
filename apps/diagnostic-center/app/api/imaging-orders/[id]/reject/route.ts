import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
    const { id: orderId } = await context.params
    const user = await getCurrentUser()

    if (!user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { reason } = await req.json()

        if (!reason) {
            return new NextResponse("Rejection reason is required", { status: 400 })
        }

        const tenantId = user.tenantId
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Verify order exists
        const order = await db.imagingOrder.findUnique({
            where: { id: orderId },
            include: {
                patient: {
                    select: {
                        firstName: true,
                        lastName: true
                    }
                }
            }
        })

        if (!order) {
            return new NextResponse("Order not found", { status: 404 })
        }

        // Transaction to update status and create history
        const updatedOrder = await db.$transaction(async (tx) => {
            // 1. Create history entry
            await tx.imagingOrderHistory.create({
                data: {
                    orderId: order.id,
                    status: 'rejected',
                    previousStatus: order.status,
                    changedBy: user.id,
                    reason: reason
                }
            })

            // 2. Update Order status back to in_progress
            const updated = await tx.imagingOrder.update({
                where: { id: orderId },
                data: {
                    status: 'in_progress',
                    // potentially clear reportedAt or specific flags if needed
                }
            })

            return updated
        })

        // Emit Socket Event
        const { SocketEvents } = await import('@/lib/socket/socket-events')
        SocketEvents.emitImagingOrderRejected(tenantId, {
            orderId: order.id,
            orderNumber: order.orderNumber,
            patientName: `${order.patient.firstName} ${order.patient.lastName}`,
            reason: reason
        })

        return NextResponse.json({
            success: true,
            data: updatedOrder
        })

    } catch (error: any) {
        console.error("Error rejecting imaging order:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
