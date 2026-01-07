import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const user = await getCurrentUser()
    if (!user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { id } = await params
        const tenantId = user.tenantId
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Get report to find linked order
        const report = await db.labResult.findUnique({
            where: { id },
            select: {
                orderId: true,
                reportNumber: true
            }
        })

        if (!report) {
            return new NextResponse("Report not found", { status: 404 })
        }

        // Update report status to released
        await db.labResult.update({
            where: { id },
            data: {
                status: 'released'
            }
        })

        // Update lab order status to completed
        const labOrder = await db.labOrder.update({
            where: { id: report.orderId },
            data: {
                status: 'completed'
            },
            include: {
                patient: {
                    select: {
                        firstName: true,
                        lastName: true
                    }
                }
            }
        })


        // Emit Socket.IO event
        const { SocketEvents } = await import('@/lib/socket/socket-events')
        SocketEvents.emitLabResultReleased(tenantId, {
            reportId: id,
            reportNumber: report.reportNumber,
            orderId: report.orderId,
            orderNumber: labOrder.orderNumber,
            patientName: `${labOrder.patient.firstName} ${labOrder.patient.lastName}`
        })

        // Trigger queue refresh to remove completed item
        const { emitQueueUpdate } = await import('@/lib/socket-server')
        emitQueueUpdate(tenantId, { type: 'lab' })


        return NextResponse.json({
            success: true,
            message: 'Report released successfully'
        })
    } catch (error: any) {
        console.error("Error releasing report:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
