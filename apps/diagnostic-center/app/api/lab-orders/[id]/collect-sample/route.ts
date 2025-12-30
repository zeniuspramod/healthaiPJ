
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const body = await req.json()
        const { sampleType, containerType, notes } = body
        const orderId = params.id
        const tenantId = session.user.tenantId
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Get the order with patient details
        const order = await db.labOrder.findUnique({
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

        if (order.tenantId !== tenantId) {
            return new NextResponse("Forbidden", { status: 403 })
        }

        // Generate barcode (simple format: ORD-TIMESTAMP)
        const barcodeNumber = `${order.orderNumber}-${Date.now().toString().slice(-6)}`

        // Create sample tracking record
        const sample = await db.sampleTracking.create({
            data: {
                tenantId,
                orderId,
                barcodeNumber,
                sampleType,
                containerType,
                status: 'collected',
                collectedAt: new Date(),
                collectedBy: session.user.id,
                chainOfCustody: {
                    collected: {
                        by: session.user.id,
                        at: new Date().toISOString(),
                        notes
                    }
                }
            }
        })

        // Update order status
        const updatedOrder = await db.labOrder.update({
            where: { id: orderId },
            data: {
                status: 'collected',
                sampleCollectedAt: new Date(),
                sampleCollectedBy: session.user.id
            }
        })

        // Emit Socket.IO event
        const { SocketEvents } = await import('@/lib/socket/socket-events')
        SocketEvents.emitLabOrderCollected(tenantId, {
            orderId: order.id,
            orderNumber: order.orderNumber,
            patientName: `${order.patient.firstName} ${order.patient.lastName}`,
            barcodeNumber
        })

        return NextResponse.json({
            success: true,
            sample,
            order: updatedOrder
        })

    } catch (error: any) {
        console.error("Error collecting sample:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
