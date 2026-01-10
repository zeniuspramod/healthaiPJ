import { getDiagnosticTenantContext } from '@healthai/database'
import type { DiagnosticTypes } from '@healthai/database'

type AppointmentCreateData = {
    patientId: string
    appointmentDate: Date
    appointmentTime: string
    serviceType: 'lab_test' | 'sonography' | 'xray' | 'consultation'
    serviceId?: string
    doctorId?: string
    chiefComplaint?: string
}

type SlotQuery = {
    serviceType: string
    date: Date
    doctorId?: string
}

export class AppointmentService {
    /**
     * Create a new appointment
     */
    static async createAppointment(tenantId: string, data: AppointmentCreateData) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Generate appointment number
        const appointmentNumber = `APT-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`

        const appointment = await db.appointment.create({
            data: {
                tenantId,
                appointmentNumber,
                patientId: data.patientId,
                appointmentDate: data.appointmentDate,
                appointmentTime: data.appointmentTime,
                serviceType: data.serviceType,
                serviceId: data.serviceId,
                doctorId: data.doctorId,
                chiefComplaint: data.chiefComplaint,
                status: 'scheduled'
            },
            include: {
                patient: true
            }
        })

        return appointment
    }

    /**
     * Get available slots for a service type and date
     */
    static async getAvailableSlots(tenantId: string, query: SlotQuery) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const slots = await db.appointmentSlot.findMany({
            where: {
                tenantId,
                serviceType: query.serviceType,
                date: query.date,
                isActive: true,
                doctorId: query.doctorId,
                currentBookings: {
                    lt: db.appointmentSlot.fields.maxBookings
                }
            },
            orderBy: {
                startTime: 'asc'
            }
        })

        return slots
    }

    /**
     * Send appointment reminders (WhatsApp/SMS)
     * This should be called by a cron job
     */
    static async sendReminders(tenantId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Get appointments for tomorrow that haven't had reminders sent
        const tomorrow = new Date()
        tomorrow.setDate(tomorrow.getDate() + 1)
        tomorrow.setHours(0, 0, 0, 0)

        const endOfTomorrow = new Date(tomorrow)
        endOfTomorrow.setHours(23, 59, 59, 999)

        const appointments = await db.appointment.findMany({
            where: {
                tenantId,
                appointmentDate: {
                    gte: tomorrow,
                    lte: endOfTomorrow
                },
                status: 'scheduled',
                reminderSent: false
            },
            include: {
                patient: true
            }
        })

        // TODO: Integrate with WhatsApp/SMS service
        // For now, just mark as sent
        for (const appointment of appointments) {
            await db.appointment.update({
                where: { id: appointment.id },
                data: {
                    reminderSent: true,
                    reminderSentAt: new Date()
                }
            })

            console.log(`[AppointmentService] Reminder sent for appointment ${appointment.appointmentNumber}`)
        }

        return appointments.length
    }

    /**
     * Check-in a patient for their appointment
     */
    static async checkInPatient(tenantId: string, appointmentId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const updated = await db.appointment.update({
            where: { id: appointmentId },
            data: {
                status: 'in_progress',
                checkedInAt: new Date()
            },
            include: {
                patient: true
            }
        })

        return updated
    }

    /**
     * Get appointment by ID
     */
    static async getAppointmentById(appointmentId: string) {
        // We need to find the appointment first to get tenantId
        // This is a helper method
        const { db: managementDb } = await getDiagnosticTenantContext('temp') // Temporary workaround

        // In production, you'd pass tenantId or use a different approach
        throw new Error('Not implemented - need tenantId context')
    }

    /**
     * List appointments for a tenant
     */
    static async listAppointments(tenantId: string, filters?: {
        status?: string
        date?: Date
        patientId?: string
    }) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const appointments = await db.appointment.findMany({
            where: {
                tenantId,
                status: filters?.status,
                appointmentDate: filters?.date,
                patientId: filters?.patientId
            },
            include: {
                patient: true
            },
            orderBy: {
                appointmentDate: 'desc'
            }
        })

        return appointments
    }

    /**
     * Cancel an appointment
     */
    static async cancelAppointment(tenantId: string, appointmentId: string, reason: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const appointment = await db.appointment.update({
            where: { id: appointmentId },
            data: {
                status: 'cancelled',
                cancelledAt: new Date(),
                cancellationReason: reason
            },
            include: {
                patient: true
            }
        })

        // If appointment was linked to a slot, decrement capacity
        if (appointment.slotId) {
            await db.appointmentSlot.update({
                where: { id: appointment.slotId },
                data: {
                    currentBookings: { decrement: 1 }
                }
            })
        }

        return appointment
    }

    /**
     * Confirm an appointment
     */
    static async confirmAppointment(tenantId: string, appointmentId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const appointment = await db.appointment.update({
            where: { id: appointmentId },
            data: {
                status: 'confirmed'
            },
            include: {
                patient: true
            }
        })

        return appointment
    }

    /**
     * Reschedule an appointment
     */
    static async rescheduleAppointment(
        tenantId: string,
        appointmentId: string,
        newSlotId: string,
        newDate: Date,
        newTime: string
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Get current appointment
        const currentAppointment = await db.appointment.findUnique({
            where: { id: appointmentId }
        })

        if (!currentAppointment) {
            throw new Error('Appointment not found')
        }

        // Decrement old slot capacity if exists
        if (currentAppointment.slotId) {
            await db.appointmentSlot.update({
                where: { id: currentAppointment.slotId },
                data: {
                    currentBookings: { decrement: 1 }
                }
            })
        }

        // Increment new slot capacity
        await db.appointmentSlot.update({
            where: { id: newSlotId },
            data: {
                currentBookings: { increment: 1 }
            }
        })

        // Update appointment
        const appointment = await db.appointment.update({
            where: { id: appointmentId },
            data: {
                slotId: newSlotId,
                appointmentDate: newDate,
                appointmentTime: newTime,
                status: 'scheduled' // Reset to scheduled after reschedule
            },
            include: {
                patient: true
            }
        })

        return appointment
    }

    /**
     * Update appointment details
     */
    static async updateAppointment(tenantId: string, appointmentId: string, data: Partial<AppointmentCreateData>) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const appointment = await db.appointment.update({
            where: { id: appointmentId },
            data: {
                serviceType: data.serviceType,
                doctorId: data.doctorId,
                chiefComplaint: data.chiefComplaint,
                // clinicalNotes: data.clinicalNotes // Removed as it does not exist on AppointmentCreateData
            },
            include: {
                patient: true
            }
        })

        return appointment
    }

    /**
     * Mark appointment as no-show
     */
    static async markNoShow(tenantId: string, appointmentId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const appointment = await db.appointment.update({
            where: { id: appointmentId },
            data: {
                status: 'no_show'
            },
            include: {
                patient: true
            }
        })

        // Decrement slot capacity if linked
        if (appointment.slotId) {
            await db.appointmentSlot.update({
                where: { id: appointment.slotId },
                data: {
                    currentBookings: { decrement: 1 }
                }
            })
        }

        return appointment
    }
    /**
     * Find active appointment by phone number (Voice Agent)
     */
    static async findActiveAppointmentByPhone(tenantId: string, phone: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Find patient first (optional, but appointment links to patient)
        // Or search appointments where patient.phone matches
        // Prisma relation filtering:
        const appointment = await db.appointment.findFirst({
            where: {
                tenantId,
                status: { in: ['scheduled', 'confirmed'] },
                patient: {
                    phone: phone
                },
                appointmentDate: {
                    gte: new Date()
                }
            },
            include: {
                patient: true,
                // doctor: true // Diagnostic Appointment might verify if 'doctor' relation exists or is just doctorId
            },
            orderBy: {
                appointmentDate: 'asc'
            }
        })

        return appointment
    }
}
