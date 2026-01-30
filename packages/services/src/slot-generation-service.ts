/**
 * Slot Generation Service
 * Generates and manages appointment slots based on doctor schedules
 */

import { sharedApplicationDb, ApplicationTypes } from '@healthai/database'

type AppointmentSlot = ApplicationTypes.AppointmentSlot
type DoctorSchedule = ApplicationTypes.DoctorSchedule
type DoctorAvailability = ApplicationTypes.DoctorAvailability

import { scheduleService } from './schedule-service'

export class SlotGenerationService {
  /**
   * Generate slots for doctor for date range
   */
  async generateSlots(
    tenantId: string,
    doctorId: string,
    startDate: Date,
    endDate: Date
  ): Promise<AppointmentSlot[]> {
    const prisma = sharedApplicationDb
    const slots: AppointmentSlot[] = []

    // Get doctor schedules
    const schedules = await scheduleService.getSchedule(doctorId)
    console.log(`Found ${schedules.length} schedules for doctor ${doctorId}`)
    
    if (schedules.length === 0) {
      throw new Error('No schedule found for doctor')
    }

    // Get availability overrides
    const availabilities = await scheduleService.getAvailability(doctorId, startDate, endDate)
    const availabilityMap = new Map(availabilities.map((a) => [a.date.toISOString().split('T')[0], a]))

    // Generate slots for each date
    const currentDate = new Date(startDate)
    while (currentDate <= endDate) {
      const dateStr = currentDate.toISOString().split('T')[0]
      const dayOfWeek = currentDate.getDay()
      
      console.log(`Checking date ${dateStr} (day ${dayOfWeek})`)

      // Check availability override
      const availability = availabilityMap.get(dateStr)
      if (availability && !availability.isAvailable) {
        console.log(`  Skipping - marked unavailable`)
        currentDate.setDate(currentDate.getDate() + 1)
        continue
      }

      // Get schedule for this day
      const schedule = schedules.find((s) => s.dayOfWeek === dayOfWeek)
      if (!schedule) {
        console.log(`  Skipping - no schedule for day ${dayOfWeek}`)
        currentDate.setDate(currentDate.getDate() + 1)
        continue
      }
      
      console.log(`  Found schedule: ${schedule.startTime}-${schedule.endTime}, duration: ${schedule.slotDuration}min`)

      // Use override hours if available
      const startTime = availability?.startTime || schedule.startTime
      const endTime = availability?.endTime || schedule.endTime

      // Generate slots for this day
      const daySlots = this.generateDaySlots(
        tenantId,
        doctorId,
        new Date(currentDate),
        startTime,
        endTime,
        schedule.slotDuration,
        schedule.bufferTime,
        schedule.breakStartTime,
        schedule.breakEndTime
      )
      
      console.log(`  Generated ${daySlots.length} day slots`)

      // Check if slots already exist
      for (const slot of daySlots) {
        const existing = await prisma.appointmentSlot.findUnique({
          where: {
            doctorId_date_startTime: {
              doctorId: slot.doctorId,
              date: slot.date,
              startTime: slot.startTime,
            },
          },
        })

        if (!existing) {
          const created = await prisma.appointmentSlot.create({
            data: slot,
          })
          slots.push(created)
          console.log(`    Created slot: ${slot.startTime}-${slot.endTime}`)
        } else {
          console.log(`    Slot already exists: ${slot.startTime}-${slot.endTime}`)
        }
      }

      currentDate.setDate(currentDate.getDate() + 1)
    }

    return slots
  }

  /**
   * Generate slots for a single day
   */
  private generateDaySlots(
    tenantId: string,
    doctorId: string,
    date: Date,
    startTime: string,
    endTime: string,
    slotDuration: number,
    bufferTime: number,
    breakStartTime?: string | null,
    breakEndTime?: string | null
  ): Omit<AppointmentSlot, 'id' | 'createdAt' | 'updatedAt'>[] {
    const slots: Omit<AppointmentSlot, 'id' | 'createdAt' | 'updatedAt'>[] = []

    let currentTime = this.parseTime(startTime)
    const end = this.parseTime(endTime)

    while (currentTime < end) {
      const slotStart = this.formatTime(currentTime)
      const slotEnd = this.formatTime(this.addMinutes(currentTime, slotDuration))

      // Skip if slot end exceeds working hours
      if (this.parseTime(slotEnd) > end) {
        break
      }

      // Skip if slot overlaps with break time
      if (breakStartTime && breakEndTime) {
        const breakStart = this.parseTime(breakStartTime)
        const breakEnd = this.parseTime(breakEndTime)
        const slotStartMinutes = this.parseTime(slotStart)
        const slotEndMinutes = this.parseTime(slotEnd)

        const overlapsBreak =
          (slotStartMinutes >= breakStart && slotStartMinutes < breakEnd) ||
          (slotEndMinutes > breakStart && slotEndMinutes <= breakEnd) ||
          (slotStartMinutes <= breakStart && slotEndMinutes >= breakEnd)

        if (overlapsBreak) {
          currentTime = this.addMinutes(currentTime, slotDuration + bufferTime)
          continue
        }
      }

      // Create slot
      slots.push({
        tenantId,
        doctorId,
        date,
        startTime: slotStart,
        endTime: slotEnd,
        duration: slotDuration,
        status: 'available',
        appointmentId: null,
      })

      // Add buffer time
      currentTime = this.addMinutes(currentTime, slotDuration + bufferTime)
    }

    return slots
  }

  /**
   * Get available slots for doctor on date
   */
  async getAvailableSlots(
    doctorId: string,
    date: Date,
    duration?: number
  ): Promise<AppointmentSlot[]> {
    const prisma = sharedApplicationDb

    const where: any = {
      doctorId,
      date,
      status: 'available',
    }

    if (duration) {
      where.duration = { gte: duration }
    }

    return prisma.appointmentSlot.findMany({
      where,
      orderBy: {
        startTime: 'asc',
      },
    })
  }

  /**
   * Block slot
   */
  async blockSlot(slotId: string, reason: string): Promise<AppointmentSlot> {
    const prisma = sharedApplicationDb

    const slot = await prisma.appointmentSlot.findUnique({
      where: { id: slotId },
    })

    if (!slot) {
      throw new Error('Slot not found')
    }

    if (slot.status !== 'available') {
      throw new Error('Slot is not available')
    }

    return prisma.appointmentSlot.update({
      where: { id: slotId },
      data: {
        status: 'blocked',
      },
    })
  }

  /**
   * Release slot
   */
  async releaseSlot(slotId: string): Promise<AppointmentSlot> {
    const prisma = sharedApplicationDb

    const slot = await prisma.appointmentSlot.findUnique({
      where: { id: slotId },
    })

    if (!slot) {
      throw new Error('Slot not found')
    }

    if (slot.status === 'booked' && slot.appointmentId) {
      throw new Error('Cannot release booked slot. Cancel appointment first.')
    }

    return prisma.appointmentSlot.update({
      where: { id: slotId },
      data: {
        status: 'available',
        appointmentId: null,
      },
    })
  }

  /**
   * Regenerate slots (when schedule changes)
   */
  async regenerateSlots(
    tenantId: string,
    doctorId: string,
    startDate: Date,
    endDate: Date
  ): Promise<void> {
    const prisma = sharedApplicationDb

    // Delete existing available slots in date range
    await prisma.appointmentSlot.deleteMany({
      where: {
        doctorId,
        date: {
          gte: startDate,
          lte: endDate,
        },
        status: 'available',
      },
    })

    // Generate new slots
    await this.generateSlots(tenantId, doctorId, startDate, endDate)
  }

  /**
   * Parse time string to minutes since midnight
   */
  private parseTime(time: string): number {
    const [hours, minutes] = time.split(':').map(Number)
    return hours * 60 + minutes
  }

  /**
   * Format minutes since midnight to time string
   */
  private formatTime(minutes: number): string {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`
  }

  /**
   * Add minutes to time
   */
  private addMinutes(currentMinutes: number, minutesToAdd: number): number {
    return currentMinutes + minutesToAdd
  }
}

// Export singleton instance
export const slotGenerationService = new SlotGenerationService()
