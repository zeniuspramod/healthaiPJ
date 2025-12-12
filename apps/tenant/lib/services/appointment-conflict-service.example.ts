/**
 * Example usage of the Appointment Conflict Detection Service
 * 
 * This file demonstrates how to use the conflict detection service
 * in various scenarios.
 */

import { checkAppointmentConflict, getAvailableTimeSlots } from './appointment-conflict-service'

/**
 * Example 1: Check for conflicts when creating a new appointment
 */
export async function exampleCreateAppointment() {
  const conflictCheck = await checkAppointmentConflict({
    tenantId: 'tenant-123',
    doctorId: 'doctor-456',
    appointmentDate: new Date('2024-12-10T10:00:00Z'),
    duration: 30,
  })

  if (conflictCheck.hasConflict) {
    console.error('Cannot create appointment:', conflictCheck.message)
    console.log('Conflicting appointments:', conflictCheck.conflictingAppointments)
    return null
  }

  console.log('No conflicts found. Safe to create appointment.')
  return true
}

/**
 * Example 2: Check for conflicts when updating an appointment
 */
export async function exampleUpdateAppointment(appointmentId: string) {
  const conflictCheck = await checkAppointmentConflict({
    tenantId: 'tenant-123',
    doctorId: 'doctor-456',
    appointmentDate: new Date('2024-12-10T11:00:00Z'),
    duration: 45,
    excludeAppointmentId: appointmentId, // Exclude current appointment
  })

  if (conflictCheck.hasConflict) {
    console.error('Cannot update appointment:', conflictCheck.message)
    return null
  }

  console.log('No conflicts found. Safe to update appointment.')
  return true
}

/**
 * Example 3: Get available time slots for a doctor
 */
export async function exampleGetAvailableSlots() {
  const availableSlots = await getAvailableTimeSlots(
    'tenant-123',
    'doctor-456',
    '2024-12-10',
    30, // 30-minute slots
    '09:00', // Start at 9 AM
    '17:00' // End at 5 PM
  )

  console.log(`Found ${availableSlots.length} available slots:`)
  availableSlots.forEach((slot) => {
    console.log(`  - ${slot.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`)
  })

  return availableSlots
}

/**
 * Example 4: Handle conflict in API route
 */
export async function exampleAPIRouteHandler(requestData: {
  patientId: string
  doctorId: string
  appointmentDate: string
  duration: number
}) {
  // Check for conflicts
  const conflictCheck = await checkAppointmentConflict({
    tenantId: 'tenant-123', // Get from session
    doctorId: requestData.doctorId,
    appointmentDate: new Date(requestData.appointmentDate),
    duration: requestData.duration,
  })

  if (conflictCheck.hasConflict) {
    // Return error response with conflict details
    return {
      success: false,
      error: {
        message: conflictCheck.message,
        code: 'APPOINTMENT_CONFLICT',
        details: {
          conflictingAppointments: conflictCheck.conflictingAppointments,
        },
      },
      status: 409,
    }
  }

  // No conflicts - proceed with creating appointment
  return {
    success: true,
    message: 'Appointment can be created',
  }
}

/**
 * Example 5: Suggest alternative times when conflict occurs
 */
export async function exampleSuggestAlternativeTimes(
  doctorId: string,
  requestedDate: string,
  duration: number
) {
  // Check if requested time has conflict
  const conflictCheck = await checkAppointmentConflict({
    tenantId: 'tenant-123',
    doctorId,
    appointmentDate: new Date(requestedDate),
    duration,
  })

  if (!conflictCheck.hasConflict) {
    return {
      available: true,
      requestedTime: requestedDate,
    }
  }

  // Get available slots for the same day
  const date = new Date(requestedDate).toISOString().split('T')[0]
  const availableSlots = await getAvailableTimeSlots(
    'tenant-123',
    doctorId,
    date,
    duration
  )

  return {
    available: false,
    conflictMessage: conflictCheck.message,
    alternativeTimes: availableSlots.slice(0, 5), // Suggest first 5 available slots
  }
}

/**
 * Example 6: Batch check multiple time slots
 */
export async function exampleBatchCheckSlots(
  doctorId: string,
  date: string,
  proposedTimes: string[]
) {
  const results = await Promise.all(
    proposedTimes.map(async (time) => {
      const conflictCheck = await checkAppointmentConflict({
        tenantId: 'tenant-123',
        doctorId,
        appointmentDate: new Date(time),
        duration: 30,
      })

      return {
        time,
        available: !conflictCheck.hasConflict,
        conflicts: conflictCheck.conflictingAppointments,
      }
    })
  )

  return results
}
