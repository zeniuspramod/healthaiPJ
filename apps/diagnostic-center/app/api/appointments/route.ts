
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDiagnosticTenantContext } from "@healthai/database"
import { DiagnosticAppointmentService as AppointmentService } from "@healthai/services" // Aliased export

export async function GET(req: NextRequest) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { searchParams } = new URL(req.url)
        const date = searchParams.get('date')
        const status = searchParams.get('status')

        const { db } = await getDiagnosticTenantContext(session.user.tenantId)

        // Build where clause
        const where: any = {
            tenantId: session.user.tenantId,
        }

        if (date) {
            // User selects a date in their local timezone (e.g., Dec 31 in India)
            // We need to find all appointments for that LOCAL calendar date
            // The database stores dates in UTC, so we create local dates and Prisma converts them

            const [year, month, day] = date.split('-').map(Number)

            // Create start and end of day in LOCAL timezone
            const localStart = new Date(year, month - 1, day, 0, 0, 0, 0)
            const localEnd = new Date(year, month - 1, day, 23, 59, 59, 999)

            // These will automatically be converted to UTC when sent to the database

            where.appointmentDate = {
                gte: localStart,
                lte: localEnd
            }
        }

        if (status) {
            where.status = status
        } else {
            // By default, show scheduled and confirmed appointments
            where.status = {
                in: ['scheduled', 'confirmed']
            }
        }

        const appointments = await db.appointment.findMany({
            where,
            include: {
                patient: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        phone: true,
                        email: true,
                        mrn: true,
                    }
                }
            },
            orderBy: [
                { appointmentDate: 'asc' },
                { appointmentTime: 'asc' }
            ]
        })

        return NextResponse.json(appointments)
    } catch (error: any) {
        console.error("Error fetching appointments:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}

export async function POST(req: NextRequest) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const body = await req.json()
        const { patient, tests, slot, payment } = body
        const tenantId = session.user.tenantId
        const { db } = await getDiagnosticTenantContext(tenantId)

        // 1. Handle Patient (Create or Get)
        let patientId = patient.id
        if (!patientId) {
            // Validate and parse date of birth
            let dateOfBirth = null
            if (patient.dateOfBirth && patient.dateOfBirth.trim() !== '') {
                const parsedDate = new Date(patient.dateOfBirth)
                if (!isNaN(parsedDate.getTime())) {
                    dateOfBirth = parsedDate
                }
            }

            // Generate MRN (Medical Record Number)
            const mrnPrefix = 'MRN'
            const timestamp = Date.now().toString().slice(-8)
            const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0')
            const mrn = `${mrnPrefix}${timestamp}${random}`

            // Create new patient
            const newPatient = await db.patient.create({
                data: {
                    tenantId,
                    mrn,
                    firstName: patient.firstName,
                    lastName: patient.lastName,
                    dateOfBirth: dateOfBirth,
                    gender: patient.gender,
                    phone: patient.phone,
                    email: patient.email || undefined,
                    addressLine1: patient.address || '',
                    city: "Unknown",
                    state: "Unknown",
                    pincode: "000000",
                }
            })
            patientId = newPatient.id
        }

        // 1. Validate Slot Availability
        if (slot.slotId || slot.id) {
            const slotRecord = await db.appointmentSlot.findUnique({
                where: { id: slot.slotId || slot.id }
            })

            if (!slotRecord) {
                return NextResponse.json(
                    { error: "Selected slot not found" },
                    { status: 404 }
                )
            }

            if (slotRecord.currentBookings >= slotRecord.maxBookings) {
                return NextResponse.json(
                    { error: "Selected slot is fully booked" },
                    { status: 400 }
                )
            }
        }

        // 2. Create Appointment (without lab order - that happens at check-in)
        const appointmentNumber = `APT-${Date.now()}`

        // Parse slot date and store in UTC to avoid timezone issues
        const slotDate = new Date(slot.date)
        const appointmentDate = new Date(Date.UTC(
            slotDate.getFullYear(),
            slotDate.getMonth(),
            slotDate.getDate(),
            0, 0, 0, 0
        ))

        const appointment = await db.appointment.create({
            data: {
                tenantId,
                appointmentNumber,
                patientId,
                slotId: slot.slotId || slot.id,
                appointmentDate: appointmentDate,
                appointmentTime: slot.startTime,
                appointmentType: appointmentType || 'scheduled',
                serviceType: 'lab',
                status: 'scheduled',
                chiefComplaint: JSON.stringify({ tests }), // Store tests for check-in
            },
            include: {
                patient: true
            }
        })


        // 3. Update Slot Capacity
        if (slot.slotId || slot.id) {
            await db.appointmentSlot.update({
                where: { id: slot.slotId || slot.id },
                data: {
                    currentBookings: { increment: 1 }
                }
            })
        }

        // 4. Emit Socket.IO events
        const { SocketEvents } = await import('@/lib/socket/socket-events')
        SocketEvents.emitAppointmentCreated(tenantId, appointment)
        SocketEvents.emitPatientCreated(tenantId, {
            patientId,
            patientName: `${patient.firstName} ${patient.lastName}`
        })

        return NextResponse.json({
            success: true,
            appointmentId: appointment.id,
            appointmentNumber: appointment.appointmentNumber,
            patientId
        })

    } catch (error: any) {
        console.error("Error creating appointment:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
