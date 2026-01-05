import { getDiagnosticTenantContext } from '@healthai/database'

export interface HolidayData {
    name: string
    description?: string
    startDate: Date
    endDate: Date
    holidayType: 'public_holiday' | 'facility_closure' | 'maintenance'
    isRecurring?: boolean
    recurrencePattern?: {
        type: 'yearly'
        month: number // 1-12
        day: number // 1-31
    }
    affectedServices?: string[] // Empty array = all services
    isActive?: boolean
}

export interface DateRange {
    start: Date
    end: Date
}

export class HolidayService {
    /**
     * Create a holiday
     */
    static async createHoliday(tenantId: string, data: HolidayData) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const holiday = await db.holiday.create({
            data: {
                tenantId,
                name: data.name,
                description: data.description,
                startDate: data.startDate,
                endDate: data.endDate,
                holidayType: data.holidayType,
                isRecurring: data.isRecurring ?? false,
                recurrencePattern: (data.recurrencePattern as any) || null,
                affectedServices: data.affectedServices || [],
                isActive: data.isActive ?? true
            }
        })

        return holiday
    }

    /**
     * Update a holiday
     */
    static async updateHoliday(
        tenantId: string,
        holidayId: string,
        data: Partial<HolidayData>
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const holiday = await db.holiday.update({
            where: { id: holidayId },
            data: {
                name: data.name,
                description: data.description,
                startDate: data.startDate,
                endDate: data.endDate,
                holidayType: data.holidayType,
                isRecurring: data.isRecurring,
                recurrencePattern: data.recurrencePattern,
                affectedServices: data.affectedServices,
                isActive: data.isActive
            }
        })

        return holiday
    }

    /**
     * Delete a holiday
     */
    static async deleteHoliday(tenantId: string, holidayId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        await db.holiday.delete({
            where: { id: holidayId }
        })

        return { success: true }
    }

    /**
     * Get holidays
     */
    static async getHolidays(tenantId: string, dateRange?: DateRange) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const where: any = {
            tenantId,
            isActive: true
        }

        if (dateRange) {
            where.AND = [
                { startDate: { lte: dateRange.end } },
                { endDate: { gte: dateRange.start } }
            ]
        }

        const holidays = await db.holiday.findMany({
            where,
            orderBy: { startDate: 'asc' }
        })

        return holidays
    }

    /**
     * Check if a date is a holiday
     */
    static async isHoliday(
        tenantId: string,
        date: Date,
        serviceType?: string
    ): Promise<boolean> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const startOfDay = new Date(date)
        startOfDay.setHours(0, 0, 0, 0)
        const endOfDay = new Date(date)
        endOfDay.setHours(23, 59, 59, 999)

        const where: any = {
            tenantId,
            isActive: true,
            startDate: { lte: endOfDay },
            endDate: { gte: startOfDay }
        }

        const holidays = await db.holiday.findMany({ where })

        // Check if any holiday affects this service type
        for (const holiday of holidays) {
            // If affectedServices is empty, it affects all services
            if (holiday.affectedServices.length === 0) {
                return true
            }
            // If serviceType is specified and in affectedServices
            if (serviceType && holiday.affectedServices.includes(serviceType)) {
                return true
            }
        }

        return false
    }

    /**
     * Get upcoming holidays
     */
    static async getUpcomingHolidays(tenantId: string, days: number = 30) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const futureDate = new Date(today)
        futureDate.setDate(futureDate.getDate() + days)

        const holidays = await db.holiday.findMany({
            where: {
                tenantId,
                isActive: true,
                startDate: {
                    gte: today,
                    lte: futureDate
                }
            },
            orderBy: { startDate: 'asc' }
        })

        return holidays
    }

    /**
     * Generate recurring holidays for a year
     */
    static async generateRecurringHolidays(tenantId: string, year: number) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Get all recurring holiday templates
        const templates = await db.holiday.findMany({
            where: {
                tenantId,
                isRecurring: true,
                isActive: true
            }
        })

        const generatedHolidays = []

        for (const template of templates) {
            if (!template.recurrencePattern) continue

            const pattern = template.recurrencePattern as any

            if (pattern.type === 'yearly') {
                // Create holiday for this year
                const startDate = new Date(year, pattern.month - 1, pattern.day)
                const endDate = new Date(startDate)

                // Check if holiday already exists for this year
                const existing = await db.holiday.findFirst({
                    where: {
                        tenantId,
                        name: template.name,
                        startDate: {
                            gte: new Date(year, 0, 1),
                            lte: new Date(year, 11, 31)
                        },
                        isRecurring: false // Generated instances are not recurring
                    }
                })

                if (!existing) {
                    const holiday = await db.holiday.create({
                        data: {
                            tenantId,
                            name: `${template.name} ${year}`,
                            description: template.description,
                            startDate,
                            endDate,
                            holidayType: template.holidayType,
                            isRecurring: false, // Generated instances
                            affectedServices: template.affectedServices,
                            isActive: true
                        }
                    })
                    generatedHolidays.push(holiday)
                }
            }
        }

        return generatedHolidays
    }
}
