import { ApplicationClient, ApplicationTypes } from '@healthai/database'

export type Appointment = ApplicationTypes.Appointment
export type AppointmentStatus = string // Prisma types are string unions, simplifying here to avoid excessive imports or just rely on string
export type AppointmentType = string

// ============================================
// DTO DEFINITIONS
// ============================================

export interface TimeSlot {
    start: Date
    end: Date
    available: boolean
}

export interface PatientScheduleAppointmentDto {
    doctorId: string
    appointmentDate: Date
    duration?: number
    type: AppointmentType
    reasonForVisit: string
    symptoms?: string[]
    notes?: string
}

export interface RescheduleAppointmentDto {
    appointmentId: string
    newDate: Date
    reason?: string
}

export interface CancelAppointmentDto {
    appointmentId: string
    reason: string
}

export interface AvailabilityQuery {
    doctorId: string
    date: Date
    duration?: number
}

// ============================================
// SERVICE CLASS
// ============================================

export class AppointmentService {
    private db: ApplicationClient
    private tenantId: string

    constructor(db: ApplicationClient, tenantId: string) {
        this.db = db
        this.tenantId = tenantId
    }

    /**
     * Get available time slots for a doctor on a specific date
     * Returns slots that are not already booked
     */
    async getAvailableSlots(
        doctorId: string,
        date: Date,
        duration: number = 30
    ): Promise<TimeSlot[]> {
        // Get the start and end of the requested date
        const startOfDay = new Date(date)
        startOfDay.setHours(0, 0, 0, 0)

        const endOfDay = new Date(date)
        endOfDay.setHours(23, 59, 59, 999)

        // Get existing appointments for the doctor on this date
        const existingAppointments = await this.db.appointment.findMany({
            where: {
                doctorId,
                tenantId: this.tenantId,
                appointmentDate: {
                    gte: startOfDay,
                    lte: endOfDay,
                },
                status: {
                    in: ['scheduled', 'confirmed', 'checked-in', 'in-progress']
                }
            },
            select: {
                appointmentDate: true,
                duration: true,
            },
            orderBy: {
                appointmentDate: 'asc'
            }
        })

        // Generate time slots (9 AM to 5 PM by default)
        const slots: TimeSlot[] = []
        const workingHoursStart = 9 // 9 AM
        const workingHoursEnd = 17 // 5 PM

        for (let hour = workingHoursStart; hour < workingHoursEnd; hour++) {
            for (let minute = 0; minute < 60; minute += duration) {
                const slotStart = new Date(date)
                slotStart.setHours(hour, minute, 0, 0)

                const slotEnd = new Date(slotStart)
                slotEnd.setMinutes(slotEnd.getMinutes() + duration)

                // Don't create slots that go past working hours
                if (slotEnd.getHours() >= workingHoursEnd) {
                    break
                }

                // Check if this slot conflicts with existing appointments
                const isAvailable = !existingAppointments.some(appointment => {
                    const appointmentStart = new Date(appointment.appointmentDate)
                    const appointmentEnd = new Date(appointmentStart)
                    appointmentEnd.setMinutes(appointmentEnd.getMinutes() + appointment.duration)

                    // Check for overlap
                    return (
                        (slotStart >= appointmentStart && slotStart < appointmentEnd) ||
                        (slotEnd > appointmentStart && slotEnd <= appointmentEnd) ||
                        (slotStart <= appointmentStart && slotEnd >= appointmentEnd)
                    )
                })

                slots.push({
                    start: slotStart,
                    end: slotEnd,
                    available: isAvailable
                })
            }
        }

        return slots
    }

    /**
     * Schedule a new appointment for the patient
     */
    async scheduleAppointment(
        patientId: string,
        data: PatientScheduleAppointmentDto
    ): Promise<Appointment> {
        // Validate that the requested slot is available
        const availableSlots = await this.getAvailableSlots(
            data.doctorId,
            data.appointmentDate,
            data.duration || 30
        )

        const requestedSlot = availableSlots.find(slot =>
            slot.start.getTime() === data.appointmentDate.getTime()
        )

        if (!requestedSlot || !requestedSlot.available) {
            throw new Error('Requested time slot is not available')
        }

        // Verify doctor exists and belongs to the same tenant
        const doctor = await this.db.user.findUnique({
            where: {
                id: data.doctorId,
                tenantId: this.tenantId,
                role: {
                    in: ['doctor', 'surgeon']
                },
                isActive: true,
            }
        })

        if (!doctor) {
            throw new Error('Doctor not found or not available')
        }

        // Verify patient exists and belongs to the same tenant
        const patient = await this.db.patient.findUnique({
            where: {
                id: patientId,
                tenantId: this.tenantId,
            }
        })

        if (!patient) {
            throw new Error('Patient not found')
        }

        // Create the appointment
        const appointment = await this.db.appointment.create({
            data: {
                tenantId: this.tenantId,
                patientId,
                doctorId: data.doctorId,
                appointmentDate: data.appointmentDate,
                duration: data.duration || 30,
                type: data.type,
                status: 'scheduled',
                reasonForVisit: data.reasonForVisit,
                notes: data.notes,
                metadata: {
                    symptoms: data.symptoms || [],
                    scheduledBy: 'patient',
                    scheduledAt: new Date().toISOString(),
                }
            },
            include: {
                doctor: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        role: true,
                    }
                },
                patient: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        mrn: true,
                    }
                }
            }
        })

        return appointment as unknown as Appointment
    }

    /**
     * Cancel an appointment
     */
    async cancelAppointment(
        patientId: string,
        data: CancelAppointmentDto
    ): Promise<Appointment> {
        // Verify the appointment belongs to the patient
        const existingAppointment = await this.db.appointment.findUnique({
            where: {
                id: data.appointmentId,
                patientId,
                tenantId: this.tenantId,
            }
        })

        if (!existingAppointment) {
            throw new Error('Appointment not found or access denied')
        }

        // Check if appointment can be cancelled (not in the past or already completed)
        const now = new Date()
        if (existingAppointment.appointmentDate < now) {
            throw new Error('Cannot cancel past appointments')
        }

        if (['completed', 'cancelled', 'no-show'].includes(existingAppointment.status)) {
            throw new Error('Cannot cancel appointment with current status')
        }

        // Update the appointment status
        const updatedAppointment = await this.db.appointment.update({
            where: {
                id: data.appointmentId,
            },
            data: {
                status: 'cancelled',
                cancellationNotes: data.reason,
                updatedAt: new Date(),
            },
            include: {
                doctor: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        role: true,
                    }
                },
                patient: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        mrn: true,
                    }
                }
            }
        })

        return updatedAppointment as unknown as Appointment
    }

    /**
     * Reschedule an appointment to a new date/time
     */
    async rescheduleAppointment(
        patientId: string,
        data: RescheduleAppointmentDto
    ): Promise<Appointment> {
        // Verify the appointment belongs to the patient
        const existingAppointment = await this.db.appointment.findUnique({
            where: {
                id: data.appointmentId,
                patientId,
                tenantId: this.tenantId,
            }
        })

        if (!existingAppointment) {
            throw new Error('Appointment not found or access denied')
        }

        // Check if appointment can be rescheduled
        if (['completed', 'cancelled', 'no-show'].includes(existingAppointment.status)) {
            throw new Error('Cannot reschedule appointment with current status')
        }

        // Validate that the new slot is available
        const availableSlots = await this.getAvailableSlots(
            existingAppointment.doctorId,
            data.newDate,
            existingAppointment.duration
        )

        const requestedSlot = availableSlots.find(slot =>
            slot.start.getTime() === data.newDate.getTime()
        )

        if (!requestedSlot || !requestedSlot.available) {
            throw new Error('Requested new time slot is not available')
        }

        // Update the appointment
        const updatedAppointment = await this.db.appointment.update({
            where: {
                id: data.appointmentId,
            },
            data: {
                appointmentDate: data.newDate,
                status: 'scheduled',
                notes: data.reason ?
                    `${existingAppointment.notes || ''}\n\nRescheduled: ${data.reason}`.trim() :
                    existingAppointment.notes,
                updatedAt: new Date(),
            },
            include: {
                doctor: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        role: true,
                    }
                },
                patient: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        mrn: true,
                    }
                }
            }
        })

        return updatedAppointment as unknown as Appointment
    }

    /**
     * Get available doctors for appointment scheduling
     */
    async getAvailableDoctors(): Promise<any[]> {
        const doctors = await this.db.user.findMany({
            where: {
                tenantId: this.tenantId,
                role: {
                    in: ['doctor', 'surgeon']
                },
                isActive: true,
            },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                role: true,
                avatar: true,
            },
            orderBy: [
                { firstName: 'asc' },
                { lastName: 'asc' }
            ]
        })

        return doctors
    }

    /**
     * Get appointment details
     */
    async getAppointmentDetails(
        appointmentId: string,
        patientId: string
    ): Promise<Appointment | null> {
        const appointment = await this.db.appointment.findUnique({
            where: {
                id: appointmentId,
                patientId,
                tenantId: this.tenantId,
            },
            include: {
                doctor: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        role: true,
                        avatar: true,
                    }
                },
                patient: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        mrn: true,
                    }
                },
                telehealthSession: true,
            }
        })

        return appointment as unknown as Appointment | null
    }

    /**
     * Check if patient can schedule appointments
     */
    async canScheduleAppointment(
        patientId: string
    ): Promise<{ canSchedule: boolean; reason?: string }> {
        // Check if patient exists and is active
        const patient = await this.db.patient.findUnique({
            where: {
                id: patientId,
                tenantId: this.tenantId,
            },
            include: {
                user: {
                    select: {
                        isActive: true,
                    }
                }
            }
        })

        if (!patient) {
            return { canSchedule: false, reason: 'Patient not found' }
        }

        if (!patient.user?.isActive) {
            return { canSchedule: false, reason: 'Patient account is inactive' }
        }

        // Check for any pending appointments that might restrict scheduling
        const pendingAppointments = await this.db.appointment.count({
            where: {
                patientId,
                tenantId: this.tenantId,
                status: {
                    in: ['scheduled', 'confirmed']
                },
                appointmentDate: {
                    gte: new Date()
                }
            }
        })

        // Allow up to 5 pending appointments
        if (pendingAppointments >= 5) {
            return {
                canSchedule: false,
                reason: 'Maximum number of pending appointments reached'
            }
        }

        return { canSchedule: true }
    }

    /**
     * Get appointment history for patient
     */
    async getAppointmentHistory(
        patientId: string,
        limit: number = 20,
        offset: number = 0
    ): Promise<Appointment[]> {
        const appointments = await this.db.appointment.findMany({
            where: {
                patientId,
                tenantId: this.tenantId,
                appointmentDate: {
                    lt: new Date()
                }
            },
            include: {
                doctor: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        role: true,
                        avatar: true,
                    }
                }
            },
            orderBy: {
                appointmentDate: 'desc'
            },
            take: limit,
            skip: offset,
        })

        return appointments as unknown as Appointment[]
    }

    /**
     * Get upcoming appointments for patient
     */
    async getMyAppointments(
        patientId: string,
        options: {
            startDate?: Date
            status?: string[]
            limit?: number
        } = {}
    ): Promise<Appointment[]> {
        const where: any = {
            patientId,
            tenantId: this.tenantId,
            appointmentDate: {
                gte: options.startDate || new Date()
            }
        }

        if (options.status && options.status.length > 0) {
            where.status = {
                in: options.status
            }
        }

        const appointments = await this.db.appointment.findMany({
            where,
            include: {
                doctor: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        role: true,
                        avatar: true,
                    }
                }
            },
            orderBy: {
                appointmentDate: 'asc'
            },
            take: options.limit || 50,
        })

        return appointments as unknown as Appointment[]
    }

    // Keep original method for compatibility but enhanced
    async getAppointments(params: { status?: string, startDate?: string, endDate?: string, page?: number, limit?: number }) {
        const { status, startDate, endDate, page = 1, limit = 20 } = params
        const where: any = { tenantId: this.tenantId }

        if (status) where.status = status
        if (startDate || endDate) {
            where.appointmentDate = {}
            if (startDate) where.appointmentDate.gte = new Date(startDate)
            if (endDate) where.appointmentDate.lte = new Date(endDate)
        }

        const [total, appointments] = await Promise.all([
            this.db.appointment.count({ where }),
            this.db.appointment.findMany({
                where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: { appointmentDate: 'asc' },
                include: { patient: true, doctor: true }
            })
        ])

        return { appointments: appointments as unknown as Appointment[], total, page, limit, totalPages: Math.ceil(total / limit) }
    }
    /**
     * Confirms an appointment (Voice Agent)
     */
    async confirmAppointment(appointmentId: string): Promise<Appointment> {
        const appointment = await this.db.appointment.update({
            where: { id: appointmentId, tenantId: this.tenantId },
            data: { status: 'confirmed', updatedAt: new Date() },
            include: { doctor: true, patient: true }
        });
        return appointment as unknown as Appointment;
    }

    /**
     * Find active appointment by patient phone number (for Voice Agent identification)
     * Checks for appointments in the next 24-48 hours usually
     */
    async findActiveAppointmentByPhone(phoneNumber: string): Promise<Appointment | null> {
        // Find patient first
        const patient = await this.db.patient.findFirst({
            where: {
                phone: phoneNumber,
                tenantId: this.tenantId
            }
        });

        if (!patient) return null;

        // Find upcoming appointment
        const appointment = await this.db.appointment.findFirst({
            where: {
                patientId: patient.id,
                tenantId: this.tenantId,
                status: { in: ['scheduled'] },
                appointmentDate: {
                    gte: new Date(), // Future only
                }
            },
            orderBy: { appointmentDate: 'asc' },
            include: { doctor: true, patient: true }
        });

        return appointment as unknown as Appointment | null;
    }
}
