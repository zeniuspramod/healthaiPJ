/**
 * Booking Service
 * Handles appointment booking with slot validation and conflict detection
 */

import { sharedApplicationDb, ApplicationTypes } from '@healthai/database'

type Appointment = ApplicationTypes.Appointment
type AppointmentSlot = ApplicationTypes.AppointmentSlot
type Prisma = typeof ApplicationTypes.Prisma

export interface BookingInput {
  tenantId: string
  patientId: string
  doctorId: string
  slotId: string
  type: string
  reasonForVisit: string
  notes?: string
  paymentRequired?: boolean
}

export class BookingService {
  /**
   * Book appointment with slot validation
   */
  async bookAppointment(data: BookingInput): Promise<{ appointment: Appointment; slot: AppointmentSlot }> {
    const prisma = sharedApplicationDb

    // Start transaction
    return prisma.$transaction(async (tx) => {
      // Get and lock slot
      const slot = await tx.appointmentSlot.findUnique({
        where: { id: data.slotId },
      })

      if (!slot) {
        throw new Error('Slot not found')
      }

      if (slot.status !== 'available') {
        throw new Error('Slot is not available')
      }

      if (slot.doctorId !== data.doctorId) {
        throw new Error('Slot does not belong to the specified doctor')
      }

      // Check for conflicts
      const hasConflict = await this.checkConflicts(
        data.doctorId,
        slot.date,
        slot.startTime,
        slot.endTime,
        tx
      )

      if (hasConflict) {
        throw new Error('Appointment conflicts with existing booking')
      }

      // Create appointment
      const appointment = await tx.appointment.create({
        data: {
          tenantId: data.tenantId,
          patientId: data.patientId,
          doctorId: data.doctorId,
          appointmentDate: this.combineDateAndTime(slot.date, slot.startTime),
          duration: slot.duration,
          type: data.type,
          status: 'scheduled',
          reasonForVisit: data.reasonForVisit,
          notes: data.notes,
          slotId: slot.id,
          paymentStatus: 'pending',
          paymentRequired: data.paymentRequired !== undefined ? data.paymentRequired : true,
        },
      })

      // Update slot status
      const updatedSlot = await tx.appointmentSlot.update({
        where: { id: slot.id },
        data: {
          status: 'booked',
          appointmentId: appointment.id,
        },
      })

      return { appointment, slot: updatedSlot }
    })
  }

  /**
   * Reschedule appointment
   */
  async rescheduleAppointment(
    appointmentId: string,
    newSlotId: string,
    reason?: string
  ): Promise<Appointment> {
    const prisma = sharedApplicationDb

    return prisma.$transaction(async (tx) => {
      // Get existing appointment
      const appointment = await tx.appointment.findUnique({
        where: { id: appointmentId },
        include: { slot: true },
      })

      if (!appointment) {
        throw new Error('Appointment not found')
      }

      // Get new slot
      const newSlot = await tx.appointmentSlot.findUnique({
        where: { id: newSlotId },
      })

      if (!newSlot) {
        throw new Error('New slot not found')
      }

      if (newSlot.status !== 'available') {
        throw new Error('New slot is not available')
      }

      if (newSlot.doctorId !== appointment.doctorId) {
        throw new Error('New slot must be for the same doctor')
      }

      // Release old slot
      if (appointment.slotId) {
        await tx.appointmentSlot.update({
          where: { id: appointment.slotId },
          data: {
            status: 'available',
            appointmentId: null,
          },
        })
      }

      // Book new slot
      await tx.appointmentSlot.update({
        where: { id: newSlotId },
        data: {
          status: 'booked',
          appointmentId: appointment.id,
        },
      })

      // Update appointment
      const updated = await tx.appointment.update({
        where: { id: appointmentId },
        data: {
          appointmentDate: this.combineDateAndTime(newSlot.date, newSlot.startTime),
          duration: newSlot.duration,
          slotId: newSlot.id,
          notes: reason ? `${appointment.notes || ''}\nRescheduled: ${reason}` : appointment.notes,
        },
      })

      return updated
    })
  }

  /**
   * Cancel appointment and release slot
   */
  async cancelAppointment(appointmentId: string, reason: string): Promise<void> {
    const prisma = sharedApplicationDb

    await prisma.$transaction(async (tx) => {
      // Get appointment
      const appointment = await tx.appointment.findUnique({
        where: { id: appointmentId },
      })

      if (!appointment) {
        throw new Error('Appointment not found')
      }

      // Release slot
      if (appointment.slotId) {
        await tx.appointmentSlot.update({
          where: { id: appointment.slotId },
          data: {
            status: 'available',
            appointmentId: null,
          },
        })
      }

      // Update appointment status
      await tx.appointment.update({
        where: { id: appointmentId },
        data: {
          status: 'cancelled',
          cancellationNotes: reason,
        },
      })
    })
  }

  /**
   * Check for conflicts
   */
  async checkConflicts(
    doctorId: string,
    date: Date,
    startTime: string,
    endTime: string,
    tx?: any
  ): Promise<boolean> {
    const prisma = tx || sharedApplicationDb

    // Convert date to start and end of day
    const dayStart = new Date(date)
    dayStart.setHours(0, 0, 0, 0)
    const dayEnd = new Date(date)
    dayEnd.setHours(23, 59, 59, 999)

    // Check for overlapping appointments
    const overlapping = await prisma.appointment.findFirst({
      where: {
        doctorId,
        appointmentDate: {
          gte: dayStart,
          lte: dayEnd,
        },
        status: {
          in: ['scheduled', 'in-progress', 'confirmed'],
        },
      },
    })

    if (!overlapping) {
      return false
    }

    // Check if times overlap
    const existingStart = this.extractTime(overlapping.appointmentDate)
    const existingEnd = this.addMinutesToTime(existingStart, overlapping.duration)

    return this.timesOverlap(startTime, endTime, existingStart, existingEnd)
  }

  /**
   * Check if two time ranges overlap
   */
  private timesOverlap(start1: string, end1: string, start2: string, end2: string): boolean {
    return (
      (start1 >= start2 && start1 < end2) ||
      (end1 > start2 && end1 <= end2) ||
      (start1 <= start2 && end1 >= end2)
    )
  }

  /**
   * Extract time from datetime
   */
  private extractTime(date: Date): string {
    const hours = date.getHours().toString().padStart(2, '0')
    const minutes = date.getMinutes().toString().padStart(2, '0')
    return `${hours}:${minutes}`
  }

  /**
   * Add minutes to time string
   */
  private addMinutesToTime(time: string, minutes: number): string {
    const [hours, mins] = time.split(':').map(Number)
    const totalMinutes = hours * 60 + mins + minutes
    const newHours = Math.floor(totalMinutes / 60)
    const newMins = totalMinutes % 60
    return `${newHours.toString().padStart(2, '0')}:${newMins.toString().padStart(2, '0')}`
  }

  /**
   * Combine date and time into datetime
   */
  private combineDateAndTime(date: Date, time: string): Date {
    const [hours, minutes] = time.split(':').map(Number)
    const combined = new Date(date)
    combined.setHours(hours, minutes, 0, 0)
    return combined
  }
}

// Export singleton instance
export const bookingService = new BookingService()
