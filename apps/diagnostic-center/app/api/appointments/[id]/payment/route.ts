import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

// POST /api/appointments/[id]/payment - Process payment for appointment
export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { id: appointmentId } = await params
        const tenantId = session.user.tenantId
        const { db } = await getDiagnosticTenantContext(tenantId)
        const body = await req.json()

        const { amount, paymentMethod, status } = body

        // Get the appointment with lab order
        const appointment = await db.appointment.findUnique({
            where: { id: appointmentId },
            include: {
                labOrder: true
            }
        })

        if (!appointment) {
            return new NextResponse("Appointment not found", { status: 404 })
        }

        if (!appointment.labOrder) {
            return new NextResponse("No lab order found for this appointment", { status: 404 })
        }

        // Create payment record
        const payment = await db.payment.create({
            data: {
                tenantId,
                orderId: appointment.labOrder.id,
                patientId: appointment.patientId,
                amount,
                paymentMethod,
                status,
                paidAt: new Date()
            }
        })

        // Update lab order payment status
        await db.labOrder.update({
            where: { id: appointment.labOrder.id },
            data: {
                paymentStatus: 'paid',
                paidAmount: amount
            }
        })

        // Update appointment status
        await db.appointment.update({
            where: { id: appointmentId },
            data: {
                status: 'completed'
            }
        })

        return NextResponse.json({
            success: true,
            payment
        })
    } catch (error: any) {
        console.error("Error processing payment:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
