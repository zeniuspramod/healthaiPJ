import { getDiagnosticTenantContext } from '@healthai/database'

export interface UserScheduleData {
    userId: string
    scheduleType: 'regular' | 'temporary' | 'override'
    effectiveFrom: Date
    effectiveTo?: Date
    dayOfWeek: number // 0-6 (Sunday-Saturday)
    startTime: string // "09:00"
    endTime: string // "17:00"
    breaks?: Array<{
        startTime: string
        endTime: string
        type: string
    }>
    serviceTypes: string[]
    isActive?: boolean
}

export interface RecurringScheduleData {
    userId: string
    scheduleType: 'regular' | 'temporary' | 'override'
    effectiveFrom: Date
    effectiveTo?: Date
    daysOfWeek: number[] // [1,2,3,4,5] for Mon-Fri
    startTime: string
    endTime: string
    breaks?: Array<{
        startTime: string
        endTime: string
        type: string
    }>
    serviceTypes: string[]
}

export interface DateRange {
    start: Date
    end: Date
}

export class UserScheduleService {
    /**
     * Create a user schedule
     */
    static async createUserSchedule(tenantId: string, data: UserScheduleData) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const schedule = await db.userSchedule.create({
            data: {
                tenantId,
                userId: data.userId,
                scheduleType: data.scheduleType,
                effectiveFrom: data.effectiveFrom,
                effectiveTo: data.effectiveTo,
                dayOfWeek: data.dayOfWeek,
                startTime: data.startTime,
                endTime: data.endTime,
                breaks: data.breaks || [],
                serviceTypes: data.serviceTypes,
                isActive: data.isActive ?? true
            },
            include: {
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        role: true
                    }
                }
            }
        })

        return schedule
    }

    /**
     * Create recurring schedules (multiple days)
     */
    static async createRecurringSchedule(tenantId: string, data: RecurringScheduleData) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const schedules = await Promise.all(
            data.daysOfWeek.map(dayOfWeek =>
                db.userSchedule.create({
                    data: {
                        tenantId,
                        userId: data.userId,
                        scheduleType: data.scheduleType,
                        effectiveFrom: data.effectiveFrom,
                        effectiveTo: data.effectiveTo,
                        dayOfWeek,
                        startTime: data.startTime,
                        endTime: data.endTime,
                        breaks: data.breaks || [],
                        serviceTypes: data.serviceTypes,
                        isActive: true
                    }
                })
            )
        )

        return schedules
    }

    /**
     * Update a user schedule
     */
    static async updateUserSchedule(
        tenantId: string,
        scheduleId: string,
        data: Partial<UserScheduleData>
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const schedule = await db.userSchedule.update({
            where: { id: scheduleId },
            data: {
                scheduleType: data.scheduleType,
                effectiveFrom: data.effectiveFrom,
                effectiveTo: data.effectiveTo,
                dayOfWeek: data.dayOfWeek,
                startTime: data.startTime,
                endTime: data.endTime,
                breaks: data.breaks,
                serviceTypes: data.serviceTypes,
                isActive: data.isActive
            },
            include: {
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        role: true
                    }
                }
            }
        })

        return schedule
    }

    /**
     * Delete a user schedule
     */
    static async deleteUserSchedule(tenantId: string, scheduleId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        await db.userSchedule.delete({
            where: { id: scheduleId }
        })

        return { success: true }
    }

    /**
     * Get user schedules
     */
    static async getUserSchedules(
        tenantId: string,
        userId?: string,
        dateRange?: DateRange
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const where: any = {
            tenantId,
            isActive: true
        }

        if (userId) {
            where.userId = userId
        }

        if (dateRange) {
            where.AND = [
                {
                    OR: [
                        { effectiveTo: null },
                        { effectiveTo: { gte: dateRange.start } }
                    ]
                },
                { effectiveFrom: { lte: dateRange.end } }
            ]
        }

        const schedules = await db.userSchedule.findMany({
            where,
            include: {
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        role: true,
                        specialty: true
                    }
                }
            },
            orderBy: [
                { userId: 'asc' },
                { dayOfWeek: 'asc' },
                { startTime: 'asc' }
            ]
        })

        return schedules
    }

    /**
     * Get active schedules for a specific date
     */
    static async getActiveSchedulesForDate(tenantId: string, date: Date) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const dayOfWeek = date.getDay()

        const schedules = await db.userSchedule.findMany({
            where: {
                tenantId,
                isActive: true,
                dayOfWeek,
                effectiveFrom: { lte: date },
                OR: [
                    { effectiveTo: null },
                    { effectiveTo: { gte: date } }
                ]
            },
            include: {
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        role: true,
                        specialty: true
                    }
                }
            },
            orderBy: { startTime: 'asc' }
        })

        return schedules
    }

    /**
     * Get user availability for a specific date
     */
    static async getUserAvailability(tenantId: string, userId: string, date: Date) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const dayOfWeek = date.getDay()

        const schedules = await db.userSchedule.findMany({
            where: {
                tenantId,
                userId,
                isActive: true,
                dayOfWeek,
                effectiveFrom: { lte: date },
                OR: [
                    { effectiveTo: null },
                    { effectiveTo: { gte: date } }
                ]
            },
            orderBy: { scheduleType: 'desc' } // override > temporary > regular
        })

        // Return the highest priority schedule (override > temporary > regular)
        return schedules[0] || null
    }

    /**
     * Bulk update schedules
     */
    static async bulkUpdateSchedules(
        tenantId: string,
        scheduleIds: string[],
        updates: Partial<UserScheduleData>
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const result = await db.userSchedule.updateMany({
            where: {
                id: { in: scheduleIds },
                tenantId
            },
            data: {
                isActive: updates.isActive,
                effectiveTo: updates.effectiveTo
            }
        })

        return result
    }
}
