
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { DiagnosticAppointmentService as AppointmentService } from "@healthai/services"

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { id } = await params
        const { getDiagnosticTenantContext } = await import('@healthai/database')
        const { LabOrderService } = await import('@healthai/services')
        const { db } = await getDiagnosticTenantContext(session.user.tenantId)

        // 1. Get appointment details
        const appointment = await db.appointment.findUnique({
            where: { id },
            include: {
                patient: true
            }
        })

        if (!appointment) {
            return new NextResponse("Appointment not found", { status: 404 })
        }

        // 2. Parse stored tests from chiefComplaint
        let tests: any[] = []
        try {
            const parsed = JSON.parse(appointment.chiefComplaint || '{}')
            tests = parsed.tests || []
        } catch (e) {
            console.warn('Could not parse appointment tests:', e)
        }

        // 3. Create lab order with items if tests exist
        let labOrderId = appointment.serviceId

        if (!labOrderId && tests.length > 0) {
            const labOrder = await LabOrderService.createOrder(session.user.tenantId, {
                patientId: appointment.patientId,
                sourceType: 'appointment',
                collectionMode: 'walk_in',
                collectionDate: new Date(),
                items: tests.map((t: any) => ({
                    itemType: t.type === "PACKAGE" ? "package" : "test",
                    testId: t.type === "TEST" ? t.id : undefined,
                    packageId: t.type === "PACKAGE" ? t.id : undefined,
                    name: t.name,
                    price: t.price
                }))
            })
            labOrderId = labOrder.id
        } else if (!labOrderId) {
            // Fallback: Create empty order if no tests stored
            const orderNumber = `LO-${Date.now()}`
            const labOrder = await db.labOrder.create({
                data: {
                    tenantId: session.user.tenantId,
                    orderNumber,
                    patientId: appointment.patientId,
                    sourceType: 'appointment',
                    collectionMode: 'walk_in',
                    status: 'pending',
                    priority: 'normal',
                    paymentStatus: 'pending',
                    totalAmount: 0,
                    discountAmount: 0,
                    gstAmount: 0,
                    netAmount: 0
                }
            })
            labOrderId = labOrder.id
        }

        // 4. Update appointment with check-in and link to lab order
        const updatedAppointment = await db.appointment.update({
            where: { id },
            data: {
                status: 'in_progress',
                checkedInAt: new Date(),
                serviceId: labOrderId,
                serviceType: 'lab_test'
            },
            include: {
                patient: true
            }
        })

        // 5. Emit Socket.IO events
        const { SocketEvents } = await import('@/lib/socket/socket-events')
        SocketEvents.emitAppointmentCheckedIn(session.user.tenantId, updatedAppointment)

        // Emit queue event for lab order
        const labOrder = await db.labOrder.findUnique({
            where: { id: labOrderId },
            include: {
                patient: {
                    select: { firstName: true, lastName: true }
                },
                items: {
                    include: {
                        test: { select: { name: true } }
                    }
                }
            }
        })

        if (labOrder) {
            SocketEvents.emitLabOrderCreated(session.user.tenantId, labOrder)
        }

        return NextResponse.json(updatedAppointment)
    } catch (error: any) {
        console.error("Error checking in appointment:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
