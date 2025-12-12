import { dbConnectionManager } from '@/lib/services/database-connection-manager'

/**
 * Appointment Conflict Detection Service
 * 
 * Provides comprehensive conflict detection for doctor availability
 * during appointment scheduling.
 * 
 * CRITICAL: ALL queries include tenantId filter regardless of deployment model
 * - Shared deployment: tenantId filter prevents cross-tenant data access
 * - Isolated deployment: tenantId filter provides additional security layer
 */

export interface ConflictDetails {
  hasConflict: boolean
  conflictingAppointments: Array<{
    id: string
    patientId: string
    patientName: string
    appointmentDate: Date
    duration: number
    type: string
    status: string
  }>
  message?: string
}

export interface ConflictCheckParams {
  tenantId: string
  doctorId: string
  appointmentDate: Date
  duration: number
  excludeAppointmentId?: string // For update operations
}

/**
 * Check if two time ranges overlap
 */
function hasTimeOverlap(
  start1: Date,
  end1: Date,
  start2: Date,
  end2: Date
): boolean {
  // Two ranges overlap if:
  // - start1 is before end2 AND
  // - start2 is before end1
  return start1 < end2 && start2 < end1
}

/**
 * Check for appointment conflicts for a given doctor and time slot
 * 
 * @param params - Conflict check parameters
 * @returns Detailed conflict information
 */
export async function checkAppointmentConflict(
  params: ConflictCheckParams
): Promise<ConflictDetails> {
  const { tenantId, doctorId, appointmentDate, duration, excludeAppointmentId } = params

  // Get database connection for this tenant
  const connection = await dbConnectionManager.getConnection(tenantId)
  const prisma = connection.client

  // Calculate the end time of the proposed appointment
  const proposedStartTime = new Date(appointmentDate)
  const proposedEndTime = new Date(proposedStartTime.getTime() + duration * 60000)

  // Find all appointments for this doctor that are not cancelled or no-show
  // and fall within a reasonable time window
  const activeStatuses = ['scheduled', 'confirmed', 'in-progress', 'checked-in']
  
  // Query for potentially conflicting appointments
  // We look for appointments that start within a window that could overlap
  const searchWindowStart = new Date(proposedStartTime.getTime() - 4 * 60 * 60000) // 4 hours before
  const searchWindowEnd = new Date(proposedEndTime.getTime() + 4 * 60 * 60000) // 4 hours after

  // CRITICAL: ALL queries MUST include tenantId filter regardless of deployment model
  const whereClause: any = {
    tenantId, // REQUIRED: Tenant isolation for both shared and isolated deployments
    doctorId,
    status: { in: activeStatuses },
    appointmentDate: {
      gte: searchWindowStart,
      lte: searchWindowEnd,
    },
  }

  // Exclude the current appointment if updating
  if (excludeAppointmentId) {
    whereClause.id = { not: excludeAppointmentId }
  }

  const existingAppointments = await prisma.appointment.findMany({
    where: whereClause,
    include: {
      patient: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
        },
      },
    },
    orderBy: {
      appointmentDate: 'asc',
    },
  })

  // Check each existing appointment for time overlap
  const conflictingAppointments = existingAppointments.filter((appointment) => {
    const existingStartTime = new Date(appointment.appointmentDate)
    const existingEndTime = new Date(
      existingStartTime.getTime() + appointment.duration * 60000
    )

    return hasTimeOverlap(
      proposedStartTime,
      proposedEndTime,
      existingStartTime,
      existingEndTime
    )
  })

  if (conflictingAppointments.length === 0) {
    return {
      hasConflict: false,
      conflictingAppointments: [],
    }
  }

  // Format conflict details
  const formattedConflicts = conflictingAppointments.map((appointment) => ({
    id: appointment.id,
    patientId: appointment.patientId,
    patientName: `${appointment.patient.firstName} ${appointment.patient.lastName}`,
    appointmentDate: appointment.appointmentDate,
    duration: appointment.duration,
    type: appointment.type,
    status: appointment.status,
  }))

  // Generate detailed conflict message
  const conflictMessages = formattedConflicts.map((conflict) => {
    const startTime = new Date(conflict.appointmentDate).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    })
    const endTime = new Date(
      new Date(conflict.appointmentDate).getTime() + conflict.duration * 60000
    ).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    })
    return `${conflict.patientName} (${startTime} - ${endTime})`
  })

  const message = `Doctor is not available at this time. Conflicting appointment(s): ${conflictMessages.join(', ')}`

  return {
    hasConflict: true,
    conflictingAppointments: formattedConflicts,
    message,
  }
}

/**
 * Get available time slots for a doctor on a specific date
 * 
 * @param tenantId - Tenant ID
 * @param doctorId - Doctor ID
 * @param date - Date to check (YYYY-MM-DD)
 * @param slotDuration - Duration of each slot in minutes (default: 30)
 * @param workingHoursStart - Start of working hours (default: "09:00")
 * @param workingHoursEnd - End of working hours (default: "17:00")
 * @returns Array of available time slots
 */
export async function getAvailableTimeSlots(
  tenantId: string,
  doctorId: string,
  date: string,
  slotDuration: number = 30,
  workingHoursStart: string = '09:00',
  workingHoursEnd: string = '17:00'
): Promise<Date[]> {
  // Get database connection for this tenant
  const connection = await dbConnectionManager.getConnection(tenantId)
  const prisma = connection.client

  // Parse the date and working hours using UTC to match database storage
  const [startHour, startMinute] = workingHoursStart.split(':').map(Number)
  const [endHour, endMinute] = workingHoursEnd.split(':').map(Number)

  const dayStart = new Date(`${date}T${workingHoursStart}:00Z`)
  const dayEnd = new Date(`${date}T${workingHoursEnd}:00Z`)

  // Get all appointments for this doctor on this date
  // CRITICAL: ALL queries MUST include tenantId filter regardless of deployment model
  const appointments = await prisma.appointment.findMany({
    where: {
      tenantId, // REQUIRED: Tenant isolation for both shared and isolated deployments
      doctorId,
      status: { in: ['scheduled', 'confirmed', 'in-progress', 'checked-in'] },
      appointmentDate: {
        gte: dayStart,
        lt: new Date(dayStart.getTime() + 24 * 60 * 60000), // Next day
      },
    },
    orderBy: {
      appointmentDate: 'asc',
    },
  })

  // Generate all possible time slots
  const allSlots: Date[] = []
  let currentSlot = new Date(dayStart)

  while (currentSlot < dayEnd) {
    allSlots.push(new Date(currentSlot))
    currentSlot = new Date(currentSlot.getTime() + slotDuration * 60000)
  }

  // Filter out slots that conflict with existing appointments
  const availableSlots = allSlots.filter((slot) => {
    const slotEnd = new Date(slot.getTime() + slotDuration * 60000)

    // Check if this slot overlaps with any existing appointment
    const hasConflict = appointments.some((appointment) => {
      const appointmentStart = new Date(appointment.appointmentDate)
      const appointmentEnd = new Date(
        appointmentStart.getTime() + appointment.duration * 60000
      )

      return hasTimeOverlap(slot, slotEnd, appointmentStart, appointmentEnd)
    })

    return !hasConflict
  })

  return availableSlots
}
