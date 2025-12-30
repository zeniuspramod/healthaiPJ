import { getDiagnosticTenantContext } from '@healthai/database'
import { HolidayService } from './holiday-service'
import { UserScheduleService } from './user-schedule-service'
import { SlotTemplateService } from './slot-template-service'
import { addDays, format, parse, addMinutes, isBefore, isAfter } from 'date-fns'

export interface DateRange {
    start: Date
    end: Date
}

export interface SlotGenerationOptions {
    userIds?: string[]
    serviceTypes?: string[]
    respectHolidays?: boolean
    preserveBooked?: boolean
}

export class SlotGenerationService {
    /**
     * Generate slots from user schedules
     */
    static async generateSlotsFromUserSchedules(
        tenantId: string,
        dateRange: DateRange,
        options: SlotGenerationOptions = {}
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)
        const { respectHolidays = true, userIds, serviceTypes } = options

        const generatedSlots = []
        let currentDate = new Date(dateRange.start)
        currentDate.setHours(0, 0, 0, 0)

        const endDate = new Date(dateRange.end)
        endDate.setHours(23, 59, 59, 999)

        // Iterate through each day in the range
        while (currentDate <= endDate) {
            console.log('[SlotGeneration] Processing date:', currentDate.toISOString().split('T')[0])

            // Check if this date is a holiday
            if (respectHolidays) {
                const isHoliday = await HolidayService.isHoliday(tenantId, currentDate)
                console.log('[SlotGeneration] Is holiday:', isHoliday)
                if (isHoliday) {
                    currentDate = addDays(currentDate, 1)
                    continue
                }
            }

            // Get active schedules for this date
            const schedules = await UserScheduleService.getActiveSchedulesForDate(
                tenantId,
                currentDate
            )
            console.log('[SlotGeneration] Found schedules:', schedules.length)

            // Filter by userIds and serviceTypes if specified
            const filteredSchedules = schedules.filter(schedule => {
                if (userIds && !userIds.includes(schedule.userId)) return false
                if (serviceTypes) {
                    const hasMatchingService = schedule.serviceTypes.some(st =>
                        serviceTypes.includes(st)
                    )
                    if (!hasMatchingService) return false
                }
                return true
            })
            console.log('[SlotGeneration] Filtered schedules:', filteredSchedules.length)

            // Generate slots for each schedule
            for (const schedule of filteredSchedules) {
                console.log('[SlotGeneration] Processing schedule for user:', schedule.userId, 'serviceTypes:', schedule.serviceTypes)

                // Get default template for each service type
                for (const serviceType of schedule.serviceTypes) {
                    if (serviceTypes && !serviceTypes.includes(serviceType)) continue

                    const template = await SlotTemplateService.getDefaultTemplate(
                        tenantId,
                        serviceType
                    )
                    console.log('[SlotGeneration] Default template for', serviceType, ':', template ? template.id : 'NOT FOUND')

                    if (!template) {
                        console.warn('[SlotGeneration] WARNING: No default template found for service type:', serviceType)
                        continue
                    }

                    // Generate slots based on template
                    const slots = this.generateSlotsForSchedule(
                        currentDate,
                        schedule,
                        template,
                        tenantId
                    )
                    console.log('[SlotGeneration] Generated', slots.length, 'slots for', serviceType)

                    // Create slots in database
                    for (const slotData of slots) {
                        const slot = await db.appointmentSlot.create({
                            data: slotData
                        })
                        generatedSlots.push(slot)
                    }
                }
            }

            currentDate = addDays(currentDate, 1)
        }

        console.log('[SlotGeneration] Total slots generated:', generatedSlots.length)
        return generatedSlots
    }

    /**
     * Generate slots from a template
     */
    static async generateSlotsFromTemplate(
        tenantId: string,
        templateId: string,
        dateRange: DateRange
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const template = await db.slotTemplate.findUnique({
            where: { id: templateId }
        })

        if (!template) {
            throw new Error('Template not found')
        }

        const generatedSlots = []
        let currentDate = new Date(dateRange.start)
        currentDate.setHours(0, 0, 0, 0)

        const endDate = new Date(dateRange.end)
        endDate.setHours(23, 59, 59, 999)

        while (currentDate <= endDate) {
            const dayOfWeek = currentDate.getDay()

            // Check if template applies to this day
            if (!template.daysOfWeek.includes(dayOfWeek)) {
                currentDate = addDays(currentDate, 1)
                continue
            }

            // Check for holidays
            const isHoliday = await HolidayService.isHoliday(
                tenantId,
                currentDate,
                template.serviceType
            )

            if (isHoliday) {
                currentDate = addDays(currentDate, 1)
                continue
            }

            // Generate slots for this day
            const timeRanges = template.timeRanges as any[]

            for (const range of timeRanges) {
                const slots = this.generateSlotsForTimeRange(
                    currentDate,
                    range.startTime,
                    range.endTime,
                    template.duration,
                    template.bufferTime,
                    template.maxBookings,
                    template.serviceType,
                    tenantId,
                    templateId
                )

                // Create slots in database
                for (const slotData of slots) {
                    const slot = await db.appointmentSlot.create({
                        data: slotData
                    })
                    generatedSlots.push(slot)
                }
            }

            currentDate = addDays(currentDate, 1)
        }

        return generatedSlots
    }

    /**
     * Auto-generate slots (for scheduled jobs)
     */
    static async autoGenerateSlots(tenantId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Get all templates with autoGenerate enabled
        const templates = await db.slotTemplate.findMany({
            where: {
                tenantId,
                autoGenerate: true,
                isActive: true
            }
        })

        const results = []

        for (const template of templates) {
            const today = new Date()
            today.setHours(0, 0, 0, 0)

            const futureDate = addDays(today, template.generateDaysAhead)

            try {
                const slots = await this.generateSlotsFromTemplate(
                    tenantId,
                    template.id,
                    { start: today, end: futureDate }
                )

                results.push({
                    templateId: template.id,
                    templateName: template.name,
                    slotsGenerated: slots.length,
                    success: true
                })
            } catch (error: any) {
                results.push({
                    templateId: template.id,
                    templateName: template.name,
                    error: error.message,
                    success: false
                })
            }
        }

        return results
    }

    /**
     * Regenerate slots for a date range
     */
    static async regenerateSlots(
        tenantId: string,
        dateRange: DateRange,
        options: SlotGenerationOptions = {}
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)
        const { preserveBooked = true } = options

        // Delete existing slots in the range
        const where: any = {
            tenantId,
            date: {
                gte: dateRange.start,
                lte: dateRange.end
            }
        }

        if (preserveBooked) {
            where.currentBookings = 0
        }

        const deleted = await db.appointmentSlot.deleteMany({ where })

        // Generate new slots
        const generated = await this.generateSlotsFromUserSchedules(
            tenantId,
            dateRange,
            options
        )

        return {
            deleted: deleted.count,
            generated: generated.length
        }
    }

    /**
     * Helper: Generate slots for a schedule
     */
    private static generateSlotsForSchedule(
        date: Date,
        schedule: any,
        template: any,
        tenantId: string
    ) {
        const slots = []
        const breaks = (schedule.breaks as any[]) || []

        // Parse time ranges from template
        const timeRanges = template.timeRanges as any[]

        for (const range of timeRanges) {
            let currentTime = parse(range.startTime, 'HH:mm', date)
            const endTime = parse(range.endTime, 'HH:mm', date)

            while (isBefore(currentTime, endTime)) {
                const slotEndTime = addMinutes(currentTime, template.duration)

                if (isAfter(slotEndTime, endTime)) break

                // Check if slot overlaps with break
                const overlapsBreak = breaks.some((brk: any) => {
                    const breakStart = parse(brk.startTime, 'HH:mm', date)
                    const breakEnd = parse(brk.endTime, 'HH:mm', date)
                    return (
                        (isBefore(currentTime, breakEnd) && isAfter(slotEndTime, breakStart))
                    )
                })

                if (!overlapsBreak) {
                    slots.push({
                        tenantId,
                        date,
                        startTime: format(currentTime, 'HH:mm'),
                        endTime: format(slotEndTime, 'HH:mm'),
                        duration: template.duration,
                        serviceType: template.serviceType,
                        maxBookings: template.maxBookings,
                        currentBookings: 0,
                        generatedFrom: 'user_schedule',
                        templateId: template.id,
                        userId: schedule.userId,
                        isActive: true
                    })
                }

                currentTime = addMinutes(slotEndTime, template.bufferTime)
            }
        }

        return slots
    }

    /**
     * Helper: Generate slots for a time range
     */
    private static generateSlotsForTimeRange(
        date: Date,
        startTimeStr: string,
        endTimeStr: string,
        duration: number,
        bufferTime: number,
        maxBookings: number,
        serviceType: string,
        tenantId: string,
        templateId: string
    ) {
        const slots = []
        let currentTime = parse(startTimeStr, 'HH:mm', date)
        const endTime = parse(endTimeStr, 'HH:mm', date)

        while (isBefore(currentTime, endTime)) {
            const slotEndTime = addMinutes(currentTime, duration)

            if (isAfter(slotEndTime, endTime)) break

            slots.push({
                tenantId,
                date,
                startTime: format(currentTime, 'HH:mm'),
                endTime: format(slotEndTime, 'HH:mm'),
                duration,
                serviceType,
                maxBookings,
                currentBookings: 0,
                generatedFrom: 'template',
                templateId,
                isActive: true
            })

            currentTime = addMinutes(slotEndTime, bufferTime)
        }

        return slots
    }
}
