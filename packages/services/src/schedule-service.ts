/**
 * Schedule Service
 * Manages doctor schedules and availability
 */

import { sharedApplicationDb, ApplicationTypes } from '@healthai/database'

type DoctorSchedule = ApplicationTypes.DoctorSchedule
type DoctorAvailability = ApplicationTypes.DoctorAvailability
type Prisma = typeof ApplicationTypes.Prisma

export interface ScheduleInput {
  dayOfWeek: number // 0=Sunday, 1=Monday, ..., 6=Saturday
  startTime: string // "09:00"
  endTime: string // "17:00"
  slotDuration: number // minutes
  bufferTime?: number // minutes
  breakStartTime?: string // "13:00"
  breakEndTime?: string // "14:00"
  isActive?: boolean
  effectiveFrom?: Date
  effectiveUntil?: Date
}

export interface AvailabilityInput {
  date: Date
  isAvailable: boolean
  startTime?: string
  endTime?: string
  reason?: string
  notes?: string
}

export class ScheduleService {
  /**
   * Create or update doctor schedule
   */
  async upsertSchedule(
    tenantId: string,
    doctorId: string,
    schedules: ScheduleInput[]
  ): Promise<DoctorSchedule[]> {
    const prisma = sharedApplicationDb
    const results: DoctorSchedule[] = []

    for (const schedule of schedules) {
      // Validate time format
      this.validateTimeFormat(schedule.startTime)
      this.validateTimeFormat(schedule.endTime)
      if (schedule.breakStartTime) this.validateTimeFormat(schedule.breakStartTime)
      if (schedule.breakEndTime) this.validateTimeFormat(schedule.breakEndTime)

      // Validate time logic
      if (schedule.startTime >= schedule.endTime) {
        throw new Error('Start time must be before end time')
      }

      if (schedule.breakStartTime && schedule.breakEndTime) {
        if (schedule.breakStartTime >= schedule.breakEndTime) {
          throw new Error('Break start time must be before break end time')
        }
        if (schedule.breakStartTime < schedule.startTime || schedule.breakEndTime > schedule.endTime) {
          throw new Error('Break times must be within working hours')
        }
      }

      // Check for existing schedule
      const existing = await prisma.doctorSchedule.findFirst({
        where: {
          doctorId,
          dayOfWeek: schedule.dayOfWeek,
          isActive: true,
          effectiveUntil: null,
        },
      })

      if (existing) {
        // Deactivate old schedule
        await prisma.doctorSchedule.update({
          where: { id: existing.id },
          data: {
            isActive: false,
            effectiveUntil: new Date(),
          },
        })
      }

      // Create new schedule
      const created = await prisma.doctorSchedule.create({
        data: {
          tenantId,
          doctorId,
          dayOfWeek: schedule.dayOfWeek,
          startTime: schedule.startTime,
          endTime: schedule.endTime,
          slotDuration: schedule.slotDuration,
          bufferTime: schedule.bufferTime || 0,
          breakStartTime: schedule.breakStartTime,
          breakEndTime: schedule.breakEndTime,
          isActive: schedule.isActive !== undefined ? schedule.isActive : true,
          effectiveFrom: schedule.effectiveFrom || new Date(),
          effectiveUntil: schedule.effectiveUntil,
        },
      })

      results.push(created)
    }

    return results
  }

  /**
   * Get doctor schedule
   */
  async getSchedule(doctorId: string): Promise<DoctorSchedule[]> {
    const prisma = sharedApplicationDb

    return prisma.doctorSchedule.findMany({
      where: {
        doctorId,
        isActive: true,
        OR: [
          { effectiveUntil: null },
          { effectiveUntil: { gte: new Date() } },
        ],
      },
      orderBy: {
        dayOfWeek: 'asc',
      },
    })
  }

  /**
   * Set availability override for specific date
   */
  async setAvailability(
    tenantId: string,
    doctorId: string,
    availability: AvailabilityInput
  ): Promise<DoctorAvailability> {
    const prisma = sharedApplicationDb

    // Validate time format if provided
    if (availability.startTime) this.validateTimeFormat(availability.startTime)
    if (availability.endTime) this.validateTimeFormat(availability.endTime)

    // Validate time logic
    if (availability.startTime && availability.endTime) {
      if (availability.startTime >= availability.endTime) {
        throw new Error('Start time must be before end time')
      }
    }

    // Upsert availability
    return prisma.doctorAvailability.upsert({
      where: {
        doctorId_date: {
          doctorId,
          date: availability.date,
        },
      },
      create: {
        tenantId,
        doctorId,
        date: availability.date,
        isAvailable: availability.isAvailable,
        startTime: availability.startTime,
        endTime: availability.endTime,
        reason: availability.reason,
        notes: availability.notes,
      },
      update: {
        isAvailable: availability.isAvailable,
        startTime: availability.startTime,
        endTime: availability.endTime,
        reason: availability.reason,
        notes: availability.notes,
      },
    })
  }

  /**
   * Get availability overrides for date range
   */
  async getAvailability(
    doctorId: string,
    startDate: Date,
    endDate: Date
  ): Promise<DoctorAvailability[]> {
    const prisma = sharedApplicationDb

    return prisma.doctorAvailability.findMany({
      where: {
        doctorId,
        date: {
          gte: startDate,
          lte: endDate,
        },
      },
      orderBy: {
        date: 'asc',
      },
    })
  }

  /**
   * Check if doctor is available on specific date/time
   */
  async isAvailable(
    doctorId: string,
    date: Date,
    startTime: string,
    endTime: string
  ): Promise<boolean> {
    const prisma = sharedApplicationDb

    // Check availability override first
    const availability = await prisma.doctorAvailability.findUnique({
      where: {
        doctorId_date: {
          doctorId,
          date,
        },
      },
    })

    if (availability) {
      if (!availability.isAvailable) {
        return false
      }

      // Check custom hours if specified
      if (availability.startTime && availability.endTime) {
        return startTime >= availability.startTime && endTime <= availability.endTime
      }
    }

    // Check regular schedule
    const dayOfWeek = date.getDay()
    const schedule = await prisma.doctorSchedule.findFirst({
      where: {
        doctorId,
        dayOfWeek,
        isActive: true,
        effectiveFrom: { lte: date },
        OR: [
          { effectiveUntil: null },
          { effectiveUntil: { gte: date } },
        ],
      },
    })

    if (!schedule) {
      return false
    }

    // Check if time is within working hours
    if (startTime < schedule.startTime || endTime > schedule.endTime) {
      return false
    }

    // Check if time overlaps with break
    if (schedule.breakStartTime && schedule.breakEndTime) {
      const overlapsBreak =
        (startTime >= schedule.breakStartTime && startTime < schedule.breakEndTime) ||
        (endTime > schedule.breakStartTime && endTime <= schedule.breakEndTime) ||
        (startTime <= schedule.breakStartTime && endTime >= schedule.breakEndTime)

      if (overlapsBreak) {
        return false
      }
    }

    return true
  }

  /**
   * Delete availability override
   */
  async deleteAvailability(doctorId: string, date: Date): Promise<void> {
    const prisma = sharedApplicationDb

    await prisma.doctorAvailability.delete({
      where: {
        doctorId_date: {
          doctorId,
          date,
        },
      },
    })
  }

  /**
   * Validate time format (HH:MM)
   */
  private validateTimeFormat(time: string): void {
    const timeRegex = /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/
    if (!timeRegex.test(time)) {
      throw new Error(`Invalid time format: ${time}. Expected HH:MM format (e.g., "09:00")`)
    }
  }
}

// Export singleton instance
export const scheduleService = new ScheduleService()
