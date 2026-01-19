
import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'
import { getDiagnosticTenantContext } from "@healthai/database"
import { LabOrderService, QueueService, ImagingOrderService, UnifiedAppointmentService, CapacityService } from "@healthai/services"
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
        const currentHour = timestamp.getHours()
        const hourBlock = `${currentHour.toString().padStart(2, '0')}:00-${(currentHour + 1).toString().padStart(2, '0')}:00`

        // Helper to find capacity block and create appointment
        const createWalkInAppointment = async (serviceType: string, items: any[]) => {
            // Find active capacity block for this hour
            const capacityBlock = await db.capacityBlock.findFirst({
                where: {
                    tenantId,
                    serviceType,
                    blockReason: null, // Not blocked
                    status: 'available',
                    isActive: true,
                    // Check date/time match (simplified for finding "current" block)
                    // Note: Ideally match exact date, handling timezone might be needed if server time != clinic time
                    // For now assuming server time is relevant or we match broad "today" logic
                    date: {
                        gte: new Date(new Date().setHours(0, 0, 0, 0)),
                        lt: new Date(new Date().setHours(23, 59, 59, 999))
                    },
                    hourBlock: hourBlock
                }
            })

            // If no block found, we can't book capacity.
            // For Walk-in, strict capacity means we fail.
            // OPTIONAL: Fallback to "Emergency" capacity or specific "Walkin" generic block?
            // For Phase 3, we enforce strictness to fix the "Infinite Capacity" bug.
            if (!capacityBlock) {
                throw new Error(`No active capacity block found for ${serviceType} at ${hourBlock}`)
            }

            // Create Appointment (Consumes Capacity)
            const appointment = await UnifiedAppointmentService.createAppointment(tenantId, {
                patientId,
                bookingType: 'walk_in',
                appointmentDate: timestamp,
                appointmentTime: hourBlock.split('-')[0], // "09:00"
                serviceType,
                capacityBlockId: capacityBlock.id,
                tests: items.map(t => ({ testId: t.id, testType: t.type === 'PACKAGE' ? 'package' : 'test', price: t.price })),
                payment: payment ? { amount: payment.amount, method: payment.method || 'cash' } : { amount: 0, method: 'cash' },
                bookingSource: 'staff'
            })

            return appointment
        }

        // 3. Process Lab Orders
        if (labItems.length > 0) {
            // A. Create Appointment (Consumes Capacity)
            // Note: Lab orders usually map to 'lab' service type
            let appointment
            try {
                appointment = await createWalkInAppointment('lab', labItems)
            } catch (error: any) {
                // Capacity limit reached - return clear error to frontend
                console.error("Failed to create lab appointment - no capacity:", error)
                return NextResponse.json({
                    error: "No Capacity Available",
                    message: `No available capacity for lab services at ${hourBlock}. Please create capacity blocks in Settings > Capacity Management or try again later.`,
                    details: error.message,
                    code: "NO_CAPACITY"
                }, { status: 400 })
            }

            // B. Create Order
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

            // C. Link Appointment to Order
            // We use 'serviceId' on Appointment to point to the Order
            if (appointment) {
                await db.appointment.update({
                    where: { id: appointment.id },
                    data: { serviceId: order.id }
                })
            }

            // D. Add to Queue
            const queueItem = await QueueService.addToQueue(
                tenantId,
                patientId,
                order.id,
                'walk-in',
                payment?.amount >= (order.netAmount || 0) ? 'paid' : 'pending'
            )

            // Update Linked Appointment with Slot ID (if we had one, but we use Block for walkin)
            // But we can link to the Queue Token? Maybe in metadata?
            // Appointment.appointmentNumber is good enough.

            responsePayload.queueToken = queueItem.token
            responsePayload.labOrderId = order.id
            responsePayload.labAppointmentNumber = appointment?.appointmentNumber

            // Emit queue update event
            const io = getSocketServer()
            if (io) {
                io.to(`tenant:${tenantId}`).emit('queue:updated', { type: 'lab' })
            }
        }

        // 4. Process Imaging Orders
        if (imagingItems.length > 0) {
            // Determine type (Sonography vs X-Ray) - simplistic check
            // If mixed, pick one or create multiple?
            // Assuming simplified 'imaging_sonography' for now as default if vague
            const isXray = imagingItems.some((t: any) => t.name.toLowerCase().includes('x-ray'))
            const serviceType = isXray ? 'imaging_xray' : 'imaging_sonography'

            // A. Create Appointment
            let appointment
            try {
                appointment = await createWalkInAppointment(serviceType, imagingItems)
            } catch (error: any) {
                // Capacity limit reached - return clear error to frontend
                console.error("Failed to create imaging appointment - no capacity:", error)
                return NextResponse.json({
                    error: "No Capacity Available",
                    message: `No available capacity for ${serviceType.replace('imaging_', '')} services at ${hourBlock}. Please create capacity blocks in Settings > Capacity Management or try again later.`,
                    details: error.message,
                    code: "NO_CAPACITY"
                }, { status: 400 })
            }

            // B. Create Order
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

            // C. Link Appointment
            if (appointment) {
                await db.appointment.update({
                    where: { id: appointment.id },
                    data: { serviceId: order.id }
                })
            }

            // If only imaging was ordered, use the imaging token as the main token
            if (!responsePayload.queueToken) {
                responsePayload.queueToken = order.queueToken
            }
            responsePayload.imagingOrderId = order.id
            responsePayload.imagingAppointmentNumber = appointment?.appointmentNumber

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
            { error: error.message || "Internal Server Error" },
            { status: 500 }
        )
    }
}
