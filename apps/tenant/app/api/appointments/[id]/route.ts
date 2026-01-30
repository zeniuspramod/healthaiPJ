import { NextRequest, NextResponse } from 'next/server'
import { getDbClient } from "@/lib/db-client"
import { successResponse, errorResponse, handleApiError } from '@/lib/api-utils'
import { updateAppointmentSchema } from '@/lib/validations/appointment'
import { auth } from '@/auth'
import { checkAppointmentConflict } from '@/lib/services/appointment-conflict-service'

/**
 * GET /api/appointments/[id]
 * Get a single appointment by ID
 */
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth()
        if (!session?.user) {
            return errorResponse('Unauthorized', 401, 'UNAUTHORIZED')
        }

        const { id } = await params

        const prisma = await getDbClient()

        const appointment = await prisma.appointment.findFirst({
            where: {
                id,
                tenantId: session.user.tenantId,
            },
            include: {
                patient: true,
                doctor: true,
            },
        })

        if (!appointment) {
            return errorResponse('Appointment not found', 404, 'NOT_FOUND')
        }

        return successResponse(appointment)
    } catch (error) {
        return handleApiError(error)
    }
}

/**
 * PUT /api/appointments/[id]
 * Update an appointment
 */
export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth()
        if (!session?.user) {
            return errorResponse('Unauthorized', 401, 'UNAUTHORIZED')
        }

        const { id } = await params
        const body = await request.json()
        const validatedData = updateAppointmentSchema.parse(body)

        const prisma = await getDbClient()

        // Get the existing appointment first
        const existingAppointment = await prisma.appointment.findFirst({
            where: {
                id,
                tenantId: session.user.tenantId,
            },
        })

        if (!existingAppointment) {
            return errorResponse('Appointment not found', 404, 'NOT_FOUND')
        }

        // Check for conflicts if date or duration is being changed
        if (validatedData.appointmentDate || validatedData.duration) {
            const newDate = validatedData.appointmentDate
                ? new Date(validatedData.appointmentDate)
                : existingAppointment.appointmentDate
            const newDuration = validatedData.duration ?? existingAppointment.duration

            const conflictCheck = await checkAppointmentConflict({
                tenantId: session.user.tenantId,
                doctorId: existingAppointment.doctorId,
                appointmentDate: newDate,
                duration: newDuration,
                excludeAppointmentId: id, // Exclude current appointment from conflict check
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
        }

        const appointment = await prisma.appointment.updateMany({
            where: {
                id,
                tenantId: session.user.tenantId,
            },
            data: {
                ...validatedData,
                ...(validatedData.appointmentDate && {
                    appointmentDate: new Date(validatedData.appointmentDate),
                }),
            },
        })

        if (appointment.count === 0) {
            return errorResponse('Appointment not found', 404, 'NOT_FOUND')
        }

        const updatedAppointment = await prisma.appointment.findUnique({
            where: { id },
            include: {
                patient: true,
                doctor: true,
            },
        })

        // Send notification for appointment update
        try {
            const { AppointmentNotificationService } = await import('@healthai/services')

            // Determine notification type
            if (validatedData.status === 'confirmed' && existingAppointment.status !== 'confirmed') {
                await AppointmentNotificationService.sendAppointmentConfirmationEmail(id, session.user.tenantId)
            } else if (validatedData.status === 'cancelled') {
                await AppointmentNotificationService.sendAppointmentCancellationEmail(id, session.user.tenantId) // Reason could be added if available
            } else {
                // Assume update if date/time changed or just general update
                if (validatedData.appointmentDate) {
                    await AppointmentNotificationService.sendAppointmentUpdateEmail(id, session.user.tenantId)
                }
            }
        } catch (error) {
            console.error('Failed to send appointment notification:', error)
            // Continue even if notification fails
        }

        // Send WhatsApp notifications (async, don't block response)
        try {
            const { PatientCommsService } = await import('@healthai/services')
            if (updatedAppointment) {
                const appointmentData = {
                    appointmentDate: updatedAppointment.appointmentDate,
                    type: updatedAppointment.type,
                    doctorName: updatedAppointment.doctor?.firstName ? `${updatedAppointment.doctor.firstName} ${updatedAppointment.doctor.lastName}` : undefined
                }

                if (validatedData.status === 'cancelled') {
                    PatientCommsService.sendAppointmentCancellation(session.user.tenantId, updatedAppointment.patient, appointmentData).catch(console.error)
                } else if (validatedData.appointmentDate) {
                    // Date/time changed - send confirmation for new time
                    PatientCommsService.sendAppointmentConfirmation(session.user.tenantId, updatedAppointment.patient, appointmentData).catch(console.error)
                }
            }
        } catch (e) {
            console.error("Failed to send WhatsApp notification", e)
        }

        return successResponse(updatedAppointment)
    } catch (error) {
        return handleApiError(error)
    }
}

/**
 * DELETE /api/appointments/[id]
 * Delete (cancel) an appointment
 */
export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth()
        if (!session?.user) {
            return errorResponse('Unauthorized', 401, 'UNAUTHORIZED')
        }

        const { id } = await params
const prisma = await getDbClient()
        const deleted = await prisma.appointment.deleteMany({
            where: {
                id,
                tenantId: session.user.tenantId,
            },
        })

        if (deleted.count === 0) {
            return errorResponse('Appointment not found', 404, 'NOT_FOUND')
        }

        return successResponse({ message: 'Appointment deleted successfully' })
    } catch (error) {
        return handleApiError(error)
    }
}
