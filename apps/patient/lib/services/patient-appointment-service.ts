import { getDbClientForTenant } from '@/lib/db-client'
import type { 
  Appointment, 
  TimeSlot, 
  ScheduleAppointmentDto,
  AppointmentType,
  AppointmentStatus 
} from '@/lib/types'

// ============================================
// TYPE DEFINITIONS
// ============================================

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

export class PatientAppointmentService {
  /**
   * Get available time slots for a doctor on a specific date
   * Returns slots that are not already booked
   */
  static async getAvailableSlots(
    doctorId: string,
    date: Date,
    tenantId: string,
    duration: number = 30
  ): Promise<TimeSlot[]> {
    const db = await getDbClientForTenant(tenantId)
    
    // Get the start and end of the requested date
    const startOfDay = new Date(date)
    startOfDay.setHours(0, 0, 0, 0)
    
    const endOfDay = new Date(date)
    endOfDay.setHours(23, 59, 59, 999)

    // Get existing appointments for the doctor on this date
    const existingAppointments = await db.appointment.findMany({
      where: {
        doctorId,
        tenantId,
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
   * Creates appointment in shared database visible to both patient and tenant staff
   */
  static async scheduleAppointment(
    patientId: string,
    tenantId: string,
    data: PatientScheduleAppointmentDto
  ): Promise<Appointment> {
    const db = await getDbClientForTenant(tenantId)
    
    // Validate that the requested slot is available
    const availableSlots = await this.getAvailableSlots(
      data.doctorId,
      data.appointmentDate,
      tenantId,
      data.duration || 30
    )
    
    const requestedSlot = availableSlots.find(slot => 
      slot.start.getTime() === data.appointmentDate.getTime()
    )
    
    if (!requestedSlot || !requestedSlot.available) {
      throw new Error('Requested time slot is not available')
    }

    // Verify doctor exists and belongs to the same tenant
    const doctor = await db.user.findUnique({
      where: {
        id: data.doctorId,
        tenantId,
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
    const patient = await db.patient.findUnique({
      where: {
        id: patientId,
        tenantId,
      }
    })

    if (!patient) {
      throw new Error('Patient not found')
    }

    // Create the appointment
    const appointment = await db.appointment.create({
      data: {
        tenantId,
        patientId,
        doctorId: data.doctorId,
        appointmentDate: data.appointmentDate,
        duration: data.duration || 30,
        type: data.type,
        status: 'scheduled' as AppointmentStatus,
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

    return appointment as Appointment
  }

  /**
   * Cancel an appointment
   * Only allows patients to cancel their own appointments
   */
  static async cancelAppointment(
    patientId: string,
    tenantId: string,
    data: CancelAppointmentDto
  ): Promise<Appointment> {
    const db = await getDbClientForTenant(tenantId)
    
    // Verify the appointment belongs to the patient
    const existingAppointment = await db.appointment.findUnique({
      where: {
        id: data.appointmentId,
        patientId,
        tenantId,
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
    const updatedAppointment = await db.appointment.update({
      where: {
        id: data.appointmentId,
      },
      data: {
        status: 'cancelled' as AppointmentStatus,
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

    return updatedAppointment as Appointment
  }

  /**
   * Reschedule an appointment to a new date/time
   * Only allows patients to reschedule their own appointments
   */
  static async rescheduleAppointment(
    patientId: string,
    tenantId: string,
    data: RescheduleAppointmentDto
  ): Promise<Appointment> {
    const db = await getDbClientForTenant(tenantId)
    
    // Verify the appointment belongs to the patient
    const existingAppointment = await db.appointment.findUnique({
      where: {
        id: data.appointmentId,
        patientId,
        tenantId,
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
      tenantId,
      existingAppointment.duration
    )
    
    const requestedSlot = availableSlots.find(slot => 
      slot.start.getTime() === data.newDate.getTime()
    )
    
    if (!requestedSlot || !requestedSlot.available) {
      throw new Error('Requested new time slot is not available')
    }

    // Update the appointment
    const updatedAppointment = await db.appointment.update({
      where: {
        id: data.appointmentId,
      },
      data: {
        appointmentDate: data.newDate,
        status: 'scheduled' as AppointmentStatus,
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

    return updatedAppointment as Appointment
  }

  /**
   * Get available doctors for appointment scheduling
   * Returns doctors that are active and available for appointments
   */
  static async getAvailableDoctors(tenantId: string): Promise<any[]> {
    const db = await getDbClientForTenant(tenantId)
    
    const doctors = await db.user.findMany({
      where: {
        tenantId,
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
   * Only returns appointment if it belongs to the patient
   */
  static async getAppointmentDetails(
    appointmentId: string,
    patientId: string,
    tenantId: string
  ): Promise<Appointment | null> {
    const db = await getDbClientForTenant(tenantId)
    
    const appointment = await db.appointment.findUnique({
      where: {
        id: appointmentId,
        patientId,
        tenantId,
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

    return appointment as Appointment | null
  }

  /**
   * Check if patient can schedule appointments
   * Validates patient status and any restrictions
   */
  static async canScheduleAppointment(
    patientId: string,
    tenantId: string
  ): Promise<{ canSchedule: boolean; reason?: string }> {
    const db = await getDbClientForTenant(tenantId)
    
    // Check if patient exists and is active
    const patient = await db.patient.findUnique({
      where: {
        id: patientId,
        tenantId,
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
    const pendingAppointments = await db.appointment.count({
      where: {
        patientId,
        tenantId,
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
   * Returns past appointments with basic details
   */
  static async getAppointmentHistory(
    patientId: string,
    tenantId: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<Appointment[]> {
    const db = await getDbClientForTenant(tenantId)
    
    const appointments = await db.appointment.findMany({
      where: {
        patientId,
        tenantId,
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
          }
        }
      },
      orderBy: {
        appointmentDate: 'desc'
      },
      take: limit,
      skip: offset,
    })

    return appointments as Appointment[]
  }
}