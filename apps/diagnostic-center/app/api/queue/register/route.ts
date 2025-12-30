
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDiagnosticTenantContext } from "@healthai/database"
import { LabOrderService, PaymentService, QueueService } from "@healthai/services"
import { generateMRN } from "@healthai/services"

export async function POST(req: NextRequest) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const body = await req.json()
        const { patient, tests, payment } = body
        const tenantId = session.user.tenantId
        const { db } = await getDiagnosticTenantContext(tenantId)

        // 1. Handle Patient (Create or Get)
        let patientId = patient.id
        // Handle "new" or empty string explicitly as missing ID
        if (patientId === 'new') patientId = undefined

        if (!patientId) {
            // Fetch tenant config for MRN generation
            const tenantConfig = await db.tenantConfig.findUnique({
                where: { tenantId },
                select: { tenantName: true }
            })

            // Generate MRN for new patient
            const mrn = await generateMRN(
                db,
                tenantId,
                tenantConfig?.tenantName || 'CLINIC'
            )

            // Handle age/DOB - calculate age from DOB if provided
            let age: number | null = null
            let dateOfBirth: Date | null = null

            if (patient.dateOfBirth) {
                dateOfBirth = new Date(patient.dateOfBirth)
                // Calculate age from DOB
                const today = new Date()
                age = today.getFullYear() - dateOfBirth.getFullYear()
                const monthDiff = today.getMonth() - dateOfBirth.getMonth()
                if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dateOfBirth.getDate())) {
                    age--
                }
            } else if (patient.age) {
                age = parseInt(patient.age)
            }

            // Create new patient
            const newPatient = await db.patient.create({
                data: {
                    tenantId,
                    mrn,
                    firstName: patient.firstName,
                    lastName: patient.lastName,
                    dateOfBirth: dateOfBirth,
                    age: age,
                    gender: patient.gender,
                    phone: patient.phone,
                    email: patient.email || null,
                    addressLine1: patient.address || null,
                    whatsappConsent: patient.whatsappConsent || false,
                    whatsappConsentDate: patient.whatsappConsent ? new Date() : null,
                }
            })
            patientId = newPatient.id

            // Emit Socket.IO event for real-time updates
            const { SocketEvents } = await import('@/lib/socket/socket-events')
            SocketEvents.emitPatientCreated(tenantId, {
                patientId: newPatient.id,
                mrn: newPatient.mrn,
                name: `${newPatient.firstName} ${newPatient.lastName}`,
                phone: newPatient.phone
            })
        }

        // 2. Create Lab Order
        const order = await LabOrderService.createOrder(tenantId, {
            patientId,
            sourceType: "walk_in",
            collectionMode: "walk_in",
            collectionDate: new Date(),
            items: tests.map((t: any) => ({
                itemType: t.type === "package" ? "package" : "test",
                testId: t.type === "test" ? t.id : undefined,
                packageId: t.type === "package" ? t.id : undefined,
                name: t.name,
                price: t.price
            }))
        })

        // 3. Process Payment (if payment details provided)
        if (payment && payment.amount) {
            await PaymentService.createPayment({
                tenantId,
                orderId: order.id,
                patientId,
                totalAmount: order.netAmount,
                paidAmount: payment.amount,
                paymentMethod: payment.method as any,
                collectedBy: session.user.id,
                cashReceived: payment.method === 'CASH' ? payment.cashReceived : undefined,
                changeGiven: payment.method === 'CASH' ? payment.changeGiven : undefined,
            })
        }

        // 4. Add to Queue
        const paymentStatus = payment && payment.amount >= order.netAmount ? "paid" : "partial"
        const queueItem = await QueueService.addToQueue(
            tenantId,
            patientId,
            order.id,
            "walk-in",
            paymentStatus
        )

        return NextResponse.json({
            success: true,
            orderId: order.id,
            queueToken: queueItem.token,
            patientId
        })

    } catch (error: any) {
        console.error("Error registering walk-in:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
