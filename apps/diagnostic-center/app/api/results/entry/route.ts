import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function POST(req: NextRequest) {
    const user = await getCurrentUser()
    if (!user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { labOrderId, results } = await req.json()

        if (!labOrderId || !results || !Array.isArray(results)) {
            return new NextResponse("Lab Order ID and results are required", { status: 400 })
        }

        const tenantId = user.tenantId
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

        // Generate unique report number
        const reportNumber = `RPT-${order.orderNumber}-${Date.now().toString().slice(-6)}`

        // Create lab result (report)
        const labResult = await db.labResult.create({
            data: {
                tenantId,
                reportNumber,
                orderId: labOrderId,
                patientId: order.patientId,
                status: 'draft',
                hasCriticalValues: results.some((r: any) => r.isCritical)
            }
        })

        // Create result items
        await db.labResultItem.createMany({
            data: results.map((r: any) => ({
                resultId: labResult.id,
                testId: r.testId || '',
                parameterId: r.parameterId || null,
                testName: r.testName || 'Unknown Test',
                parameter: r.parameter || r.testName || 'Value',
                value: r.value || '',
                unit: r.unit || '',
                normalRange: r.referenceRange || '',
                flag: r.flag || (r.isCritical ? 'critical' : 'normal'),
                isCritical: r.isCritical || r.flag?.includes('critical') || false
            }))
        })

        // Update lab order status to completed
        await db.labOrder.update({
            where: { id: labOrderId },
            data: {
                status: 'completed',
                processingCompletedAt: new Date()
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
