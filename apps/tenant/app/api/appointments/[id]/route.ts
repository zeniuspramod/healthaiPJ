import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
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
            const { sendAppointmentNotification } = await import('@/lib/services/appointment-notification-service')

            // Track changes for notification
            const changes: any[] = []
            if (validatedData.appointmentDate) {
                const oldDate = new Date(existingAppointment.appointmentDate).toLocaleString()
                const newDate = new Date(validatedData.appointmentDate).toLocaleString()
                if (oldDate !== newDate) {
                    changes.push({ field: 'Date/Time', oldValue: oldDate, newValue: newDate })
                }
            }
            if (validatedData.status && existingAppointment.status !== validatedData.status) {
                changes.push({ field: 'Status', oldValue: existingAppointment.status, newValue: validatedData.status })
            }
            if (validatedData.duration && existingAppointment.duration !== validatedData.duration) {
                changes.push({ field: 'Duration', oldValue: `${existingAppointment.duration} min`, newValue: `${validatedData.duration} min` })
            }

            // Determine notification type
            let notificationType: 'updated' | 'confirmed' | 'cancelled' = 'updated'
            if (validatedData.status === 'confirmed' && existingAppointment.status !== 'confirmed') {
                notificationType = 'confirmed'
            } else if (validatedData.status === 'cancelled') {
                notificationType = 'cancelled'
            }

            await sendAppointmentNotification(
                id,
                session.user.tenantId,
                notificationType,
                changes.length > 0 ? changes : undefined
            )
        } catch (error) {
            console.error('Failed to send appointment notification:', error)
            // Continue even if notification fails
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
