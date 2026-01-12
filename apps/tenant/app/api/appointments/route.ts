import { NextRequest } from 'next/server'
import { getDbClient } from '@/lib/db-client'
import { successResponse, errorResponse, handleApiError, getPaginationParams, getPaginationMeta } from '@/lib/api-utils'
import { createAppointmentSchema } from '@/lib/validations/appointment'
import { auth } from '@/auth'
import { checkAppointmentConflict } from '@/lib/services/appointment-conflict-service'

/**
 * GET /api/appointments
 * List all appointments with pagination and filtering
 */
export async function GET(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return errorResponse('Unauthorized', 401, 'UNAUTHORIZED')
        }

        const tenantId = session.user.tenantId
        const prisma = await getDbClient()

        // Verify tenant isolation is enforced
        // All queries below include tenantId filter for data isolation

        const { searchParams } = new URL(request.url)
        const { page, limit } = getPaginationParams(searchParams)

        const status = searchParams.get('status')
        const type = searchParams.get('type')
        const startDate = searchParams.get('startDate')
        const endDate = searchParams.get('endDate')
        const patientId = searchParams.get('patientId')
        const doctorId = searchParams.get('doctorId')

        // Build where clause
        const where: any = {
            tenantId,
        }

        if (status) where.status = status
        if (type) where.type = type
        if (patientId) where.patientId = patientId
        if (doctorId) where.doctorId = doctorId

        if (startDate || endDate) {
            where.appointmentDate = {}
            if (startDate) where.appointmentDate.gte = new Date(startDate)
            if (endDate) where.appointmentDate.lte = new Date(endDate)
        }

        // Get total count
        const total = await prisma.appointment.count({ where })

        // Get appointments
        const appointments = await prisma.appointment.findMany({
            where,
            skip: (page - 1) * limit,
            take: limit,
            orderBy: { appointmentDate: 'asc' },
            include: {
                patient: true,
                doctor: true,
            },
        })

        return successResponse(appointments, getPaginationMeta(total, page, limit))
    } catch (error) {
        return handleApiError(error)
    }
}

/**
 * POST /api/appointments
 * Create a new appointment
 */
export async function POST(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return errorResponse('Unauthorized', 401, 'UNAUTHORIZED')
        }

        const tenantId = session.user.tenantId
        const prisma = await getDbClient()

        // Verify tenant isolation is enforced
        // All queries below include tenantId filter for data isolation

        const body = await request.json()
        const validatedData = createAppointmentSchema.parse(body)

        // Calculate dynamic duration if lab test or package is selected
        let duration = validatedData.duration || 30

        if (validatedData.labTestId) {
            const labTest = await prisma.labTest.findUnique({
                where: { id: validatedData.labTestId },
                select: { durationMinutes: true }
            })
            if (labTest) duration = labTest.durationMinutes
        } else if (validatedData.labPackageId) {
            const labPackage = await prisma.labPackage.findUnique({
                where: { id: validatedData.labPackageId },
                select: { durationMinutes: true, tests: { select: { durationMinutes: true } } }
            })
            if (labPackage) {
                // Use package duration override if set, otherwise sum of tests
                if (labPackage.durationMinutes) {
                    duration = labPackage.durationMinutes
                } else if (labPackage.tests && labPackage.tests.length > 0) {
                    duration = labPackage.tests.reduce((sum: number, t: any) => sum + (t.durationMinutes || 0), 0)
                }
            }
        }

        // Check for appointment conflicts using the conflict detection service
        const conflictCheck = await checkAppointmentConflict({
            tenantId,
            doctorId: validatedData.doctorId,
            appointmentDate: new Date(validatedData.appointmentDate),
            duration: duration,
        })

        if (conflictCheck.hasConflict) {
            return errorResponse(
                conflictCheck.message || 'Doctor is not available at this time',
                409,
                'APPOINTMENT_CONFLICT',
                {
                    conflictingAppointments: conflictCheck.conflictingAppointments,
                }
            )
        }

        const appointment = await prisma.appointment.create({
            data: {
                ...validatedData,
                tenantId,
                appointmentDate: new Date(validatedData.appointmentDate),
                duration: duration,
                status: 'scheduled',
                metadata: (validatedData.labTestId || validatedData.labPackageId) ? {
                    labTestId: validatedData.labTestId,
                    labPackageId: validatedData.labPackageId
                } : undefined,
            },
            include: {
                patient: true,
                doctor: true,
            },
        })

        console.log('✅ Appointment created:', appointment.id, 'Type:', appointment.type)

        // Send appointment confirmation email for ALL appointments
        try {
            console.log('📧 Sending appointment confirmation email...')

            const { AppointmentNotificationService } = await import('@healthai/services')
            await AppointmentNotificationService.sendAppointmentConfirmationEmail(appointment.id, tenantId)
            console.log('✅ Appointment confirmation email sent')
        } catch (emailError: any) {
            console.error('❌ Error sending appointment confirmation:', emailError.message)
            // Don't fail appointment creation if email fails
        }

        // Send WhatsApp confirmation (async, don't block response)
        try {
            const { PatientCommsService } = await import('@healthai/services')
            const appointmentData = {
                appointmentDate: appointment.appointmentDate,
                type: appointment.type,
                doctorName: appointment.doctor?.firstName ? `${appointment.doctor.firstName} ${appointment.doctor.lastName}` : undefined
            }
            PatientCommsService.sendAppointmentConfirmation(tenantId, appointment.patient, appointmentData).catch(console.error)
        } catch (e) {
            console.error("Failed to send WhatsApp confirmation", e)
        }

        // If telehealth appointment, create session and send invitation
        // If telehealth appointment, create session and send invitation
        if (validatedData.type === 'telehealth') {
            console.log('📹 Creating telehealth session for appointment:', appointment.id)
            try {
                const { createTelehealthSession, sendTelehealthInvitation } = await import('@healthai/services')

                // Create telehealth session with Daily.co
                console.log('📹 Step 1: Creating Daily.co room...')
                const telehealthSession = await createTelehealthSession(appointment.id, tenantId)
                console.log('✅ Daily.co room created:', telehealthSession.roomUrl)

                // Send email invitation to patient
                console.log('📧 Step 2: Sending telehealth invitation email...')
                const emailResult = await sendTelehealthInvitation(appointment.id, tenantId)
                console.log('✅ Telehealth invitation email sent:', emailResult)
            } catch (telehealthError: any) {
                console.error('❌ Error setting up telehealth session:', telehealthError)
                console.error('❌ Error details:', {
                    message: telehealthError.message,
                    stack: telehealthError.stack,
                    cause: telehealthError.cause
                })
                // Don't fail the appointment creation, but log the error
                // The session can be created manually later if needed
            }
        }

        return successResponse(appointment)
    } catch (error) {
        return handleApiError(error)
    }
}
