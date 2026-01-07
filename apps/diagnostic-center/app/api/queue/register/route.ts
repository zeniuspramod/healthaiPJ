
import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'
import { getDiagnosticTenantContext } from "@healthai/database"
import { LabOrderService, QueueService, ImagingOrderService } from "@healthai/services"
import { getSocketServer } from "@/lib/socket-server"

export async function POST(req: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await req.json()
        const { patient, tests, payment } = body
        const tenantId = user.tenantId
        const { db } = await getDiagnosticTenantContext(tenantId)

        // 1. Create or Identify Patient
        let patientId = patient.id

        // If no ID or ID is empty/temporary, create new patient
        if (!patientId || patientId.trim() === "") {
            const newPatient = await db.patient.create({
                data: {
                    tenantId,
                    firstName: patient.firstName,
                    lastName: patient.lastName,
                    phone: patient.phone,
                    gender: patient.gender,
                    dateOfBirth: patient.dateOfBirth ? new Date(patient.dateOfBirth) : null,
                    age: parseInt(patient.age) || 0,
                    email: patient.email,
                    addressLine1: patient.address,
                    whatsappConsent: patient.whatsappConsent || false,
                    mrn: `MRN-${Date.now().toString().slice(-6)}` // Simple MRN generation
                }
            })
            patientId = newPatient.id

            // Emit patient created event
            const io = getSocketServer()
            if (io) {
                io.to(`tenant:${tenantId}`).emit('patient:created', newPatient)
            }
        }

        // 2. Separate Lab Items vs Imaging Items
        const labItems = tests.filter((t: any) => t.type === 'TEST' || t.type === 'PACKAGE')
        const imagingItems = tests.filter((t: any) => t.type === 'IMAGING')

        let responsePayload: any = {
            success: true,
            patientId,
            queueToken: null
        }

        const timestamp = new Date()

        // 3. Process Lab Orders
        if (labItems.length > 0) {
            const orderData = {
                patientId,
                sourceType: 'walk_in' as const,
                collectionMode: 'walk_in' as const,
                items: labItems.map((t: any) => ({
                    itemType: t.type === 'PACKAGE' ? 'package' : 'test',
                    testId: t.type === 'TEST' ? t.id : undefined,
                    packageId: t.type === 'PACKAGE' ? t.id : undefined,
                    name: t.name,
                    price: t.price
                })),
                collectionDate: timestamp,
                checkedInAt: timestamp,
                queueJoinedAt: timestamp
            }

            const order = await LabOrderService.createOrder(tenantId, orderData)

            // Add to Queue (generates token)
            // Note: LabOrderService creates the order with 'pending' status.
            // QueueService.addToQueue expects us to pass the items manually for its record? 
            // actually QueueService.addToQueue fetches the order again.

            const queueItem = await QueueService.addToQueue(
                tenantId,
                patientId,
                order.id,
                'walk-in',
                payment?.amount >= (order.netAmount || 0) ? 'paid' : 'pending'
            )

            responsePayload.queueToken = queueItem.token
            responsePayload.labOrderId = order.id

            // Emit queue update event
            const io = getSocketServer()
            if (io) {
                io.to(`tenant:${tenantId}`).emit('queue:updated', { type: 'lab' })
            }
        }

        // 4. Process Imaging Orders
        if (imagingItems.length > 0) {
            const orderData = {
                patientId,
                items: imagingItems.map((t: any) => ({
                    serviceId: t.id,
                    serviceName: t.name,
                    category: t.category || 'general',
                    price: t.price
                })),
                checkedInAt: timestamp,
                queueJoinedAt: timestamp
            }

            const order = await ImagingOrderService.createOrder(tenantId, orderData)

            // If only imaging was ordered, use the imaging token as the main token
            if (!responsePayload.queueToken) {
                responsePayload.queueToken = order.queueToken
            }
            responsePayload.imagingOrderId = order.id

            // Emit queue update event
            const io = getSocketServer()
            if (io) {
                io.to(`tenant:${tenantId}`).emit('queue:updated', { type: 'imaging' })
            }
        }

        return NextResponse.json(responsePayload)

    } catch (error: any) {
        console.error("Registration error:", error)
        return NextResponse.json(
            { error: "Internal Server Error", details: error.message },
            { status: 500 }
        )
    }
}
