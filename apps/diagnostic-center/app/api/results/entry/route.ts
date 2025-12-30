import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function POST(req: NextRequest) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { labOrderId, results } = await req.json()

        if (!labOrderId || !results || !Array.isArray(results)) {
            return new NextResponse("Lab Order ID and results are required", { status: 400 })
        }

        const tenantId = session.user.tenantId
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Get order with patient details for Socket.IO event
        const order = await db.labOrder.findUnique({
            where: { id: labOrderId },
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

        // Create lab results
        await db.labResult.createMany({
            data: results.map((r: any) => ({
                tenantId,
                patientId: order.patientId,
                orderId: labOrderId,
                testName: r.testName,
                value: r.value,
                unit: r.unit || null,
                referenceRange: r.referenceRange || null,
                status: 'pending_verification',
                isCritical: r.isCritical || false,
                enteredBy: session.user.id,
                enteredAt: new Date(),
                remarks: r.remarks || null
            }))
        })

        // Update lab order status
        await db.labOrder.update({
            where: { id: labOrderId },
            data: {
                status: 'results_entered',
                enteredBy: session.user.id,
                enteredAt: new Date()
            }
        })

        // Emit Socket.IO event
        const { SocketEvents } = await import('@/lib/socket/socket-events')
        SocketEvents.emitLabOrderResultsEntered(tenantId, {
            orderId: order.id,
            orderNumber: order.orderNumber,
            patientName: `${order.patient.firstName} ${order.patient.lastName}`
        })

        return NextResponse.json({
            success: true,
            message: 'Results entered successfully'
        })
    } catch (error: any) {
        console.error("Error entering results:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
