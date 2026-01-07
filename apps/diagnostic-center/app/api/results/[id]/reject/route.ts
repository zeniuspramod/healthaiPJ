import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
    const { id: resultId } = await context.params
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

        // Verify result exists and get order ID
        const result = await db.labResult.findUnique({
            where: { id: resultId },
            include: {
                order: {
                    select: {
                        id: true,
                        orderNumber: true,
                        patient: {
                            select: {
                                firstName: true,
                                lastName: true
                            }
                        }
                    }
                }
            }
        })

        if (!result) {
            return new NextResponse("Result not found", { status: 404 })
        }

        // Transaction to update status and create history
        const updatedResult = await db.$transaction(async (tx) => {
            // 1. Create history entry
            await tx.labResultHistory.create({
                data: {
                    resultId: result.id,
                    status: 'rejected',
                    previousStatus: result.status,
                    changedBy: user.id, // Or name if ID not suitable, but ID is better
                    reason: reason
                }
            })

            // 2. Update Result status
            const updated = await tx.labResult.update({
                where: { id: resultId },
                data: {
                    status: 'rejected'
                }
            })

            // 3. Update Order status back to processing
            await tx.labOrder.update({
                where: { id: result.orderId },
                data: {
                    status: 'processing'
                }
            })

            return updated
        })

        // Emit Socket Event for Technician
        const { SocketEvents } = await import('@/lib/socket/socket-events')
        SocketEvents.emitLabOrderRejected(tenantId, {
            orderId: result.order.id,
            orderNumber: result.order.orderNumber,
            patientName: `${result.order.patient.firstName} ${result.order.patient.lastName}`,
            reason: reason
        })

        return NextResponse.json({
            success: true,
            data: updatedResult
        })

    } catch (error: any) {
        console.error("Error rejecting result:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
