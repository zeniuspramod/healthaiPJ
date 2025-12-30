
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
            const targetDate = new Date(date)
            const nextDay = new Date(targetDate)
            nextDay.setDate(nextDay.getDate() + 1)
            where.appointmentDate = {
                gte: targetDate,
                lt: nextDay
            }
        }

        if (status) {
            where.status = status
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


        // 2. Create Appointment (without lab order - that happens at check-in)
        const appointmentNumber = `APT-${Date.now()}`
        const appointmentDate = new Date(slot.date)

        const appointment = await db.appointment.create({
            data: {
                tenantId,
                appointmentNumber,
                patientId,
                slotId: slot.slotId || slot.id,
                appointmentDate: appointmentDate,
                appointmentTime: slot.startTime,
                serviceType: 'lab_test',
                status: 'scheduled',
                chiefComplaint: `Tests: ${tests.map((t: any) => t.name).join(', ')}`,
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
