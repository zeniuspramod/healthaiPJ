import { NextRequest } from 'next/server'
import { successResponse, errorResponse, handleApiError, getPaginationParams, getPaginationMeta } from '@/lib/api-utils'
import { createAppointmentSchema } from '@/lib/validations/appointment'
import { protectApiRoute } from '@/lib/middleware/api-protection'
import { findManyTenantFiltered, createTenantFiltered, countTenantFiltered } from '@/lib/middleware/database-helpers'
import { checkAppointmentConflict } from '@/lib/services/appointment-conflict-service'

/**
 * GET /api/appointments
 * List all appointments with pagination and filtering
 * 
 * This example shows how to use the new tenant isolation middleware
 */
export const GET = protectApiRoute(async (request: NextRequest, { tenantContext }) => {
    try {
        const { tenantId } = tenantContext

        const { searchParams } = new URL(request.url)
        const { page, limit } = getPaginationParams(searchParams)

        const status = searchParams.get('status')
        const type = searchParams.get('type')
        const startDate = searchParams.get('startDate')
        const endDate = searchParams.get('endDate')
        const patientId = searchParams.get('patientId')
        const doctorId = searchParams.get('doctorId')

        // Build where clause - tenantId will be automatically added
        const where: any = {}

        if (status) where.status = status
        if (type) where.type = type
        if (patientId) where.patientId = patientId
        if (doctorId) where.doctorId = doctorId

        if (startDate || endDate) {
            where.appointmentDate = {}
            if (startDate) where.appointmentDate.gte = new Date(startDate)
            if (endDate) where.appointmentDate.lte = new Date(endDate)
        }

        // Get total count with automatic tenant filtering
        const total = await countTenantFiltered(tenantId, 'appointment', where)

        // Get appointments with automatic tenant filtering
        const appointments = await findManyTenantFiltered(tenantId, 'appointment', {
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
})

/**
 * POST /api/appointments
 * Create a new appointment with automatic tenant isolation
 */
export const POST = protectApiRoute(async (request: NextRequest, { tenantContext }) => {
    try {
        const { tenantId } = tenantContext

        const body = await request.json()
        const validatedData = createAppointmentSchema.parse(body)

        // Check for appointment conflicts using the conflict detection service
        const conflictCheck = await checkAppointmentConflict({
            tenantId,
            doctorId: validatedData.doctorId,
            appointmentDate: new Date(validatedData.appointmentDate),
            duration: validatedData.duration || 30,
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

        // Create appointment with automatic tenant assignment
        const appointment = await createTenantFiltered(tenantId, 'appointment', {
            ...validatedData,
            appointmentDate: new Date(validatedData.appointmentDate),
            status: 'scheduled',
        }, {
            include: {
                patient: true,
                doctor: true,
            },
        })

        console.log('✅ Appointment created:', appointment.id, 'Type:', appointment.type)

        // Send appointment confirmation email for ALL appointments
        try {
            console.log('📧 Sending appointment confirmation email...')
            const { sendAppointmentConfirmation } = await import('@/lib/services/appointment-notification-service')
            await sendAppointmentConfirmation(appointment.id, tenantId)
            console.log('✅ Appointment confirmation email sent')
        } catch (emailError: any) {
            console.error('❌ Error sending appointment confirmation:', emailError.message)
            // Don't fail appointment creation if email fails
        }

        // If telehealth appointment, create session and send invitation
        if (validatedData.type === 'telehealth') {
            console.log('📹 Creating telehealth session for appointment:', appointment.id)
            try {
                const { createTelehealthSession, sendTelehealthInvitation } = await import('@/lib/services/telehealth-service')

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
})