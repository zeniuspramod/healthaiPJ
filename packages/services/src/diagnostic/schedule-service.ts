import { getDiagnosticTenantContext } from '@healthai/database'
import { addDays, addWeeks, format, startOfDay } from 'date-fns'

type SlotCreateData = {
    serviceType: 'lab_test' | 'sonography' | 'xray' | 'consultation'
    doctorId?: string
    roomId?: string
    date: Date
    startTime: string
    endTime: string
    duration: number
    maxBookings?: number
}

type RecurringSlotData = {
    serviceType: 'lab_test' | 'sonography' | 'xray' | 'consultation'
    doctorId?: string
    roomId?: string
    startDate: Date
    endDate: Date
    daysOfWeek: number[] // 0-6 (Sunday-Saturday)
    timeSlots: Array<{
        startTime: string
        endTime: string
        duration: number
        maxBookings?: number
    }>
}

type SlotFilters = {
    serviceType?: string
    doctorId?: string
    date?: Date
    dateRange?: { start: Date; end: Date }
    isActive?: boolean
}

export class ScheduleService {
    /**
     * Create a single appointment slot
     */
    static async createSlot(tenantId: string, data: SlotCreateData) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const slot = await db.appointmentSlot.create({
            data: {
                tenantId,
                serviceType: data.serviceType,
                doctorId: data.doctorId,
                roomId: data.roomId,
                date: startOfDay(data.date),
                startTime: data.startTime,
                endTime: data.endTime,
                duration: data.duration,
                maxBookings: data.maxBookings || 1,
                currentBookings: 0,
                isActive: true
            }
        })

        return slot
    }

    /**
     * Create recurring appointment slots
     * Generates slots for multiple days based on pattern
     */
    static async createRecurringSlots(tenantId: string, data: RecurringSlotData) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const slots = []
        let currentDate = startOfDay(data.startDate)
        const endDate = startOfDay(data.endDate)

        // Generate slots for each day in range
        while (currentDate <= endDate) {
            const dayOfWeek = currentDate.getDay()

            // Check if this day is included in the pattern
            if (data.daysOfWeek.includes(dayOfWeek)) {
                // Create all time slots for this day
                for (const timeSlot of data.timeSlots) {
                    const slot = await db.appointmentSlot.create({
                        data: {
                            tenantId,
                            serviceType: data.serviceType,
                            doctorId: data.doctorId,
                            roomId: data.roomId,
                            date: currentDate,
                            startTime: timeSlot.startTime,
                            endTime: timeSlot.endTime,
                            duration: timeSlot.duration,
                            maxBookings: timeSlot.maxBookings || 1,
                            currentBookings: 0,
                            isActive: true
                        }
                    })
                    slots.push(slot)
                }
            }

            currentDate = addDays(currentDate, 1)
        }

        return {
            count: slots.length,
            slots
        }
    }

    /**
     * Update an appointment slot
     */
    static async updateSlot(tenantId: string, slotId: string, data: Partial<SlotCreateData>) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const slot = await db.appointmentSlot.update({
            where: { id: slotId },
            data: {
                serviceType: data.serviceType,
                doctorId: data.doctorId,
                roomId: data.roomId,
                date: data.date ? startOfDay(data.date) : undefined,
                startTime: data.startTime,
                endTime: data.endTime,
                duration: data.duration,
                maxBookings: data.maxBookings
            }
        })

        return slot
    }

    /**
     * Delete an appointment slot
     * Only allowed if no bookings exist
     */
    static async deleteSlot(tenantId: string, slotId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Check if slot has any bookings
        const slot = await db.appointmentSlot.findUnique({
            where: { id: slotId },
            include: {
                appointments: true
            }
        })

        if (!slot) {
            throw new Error('Slot not found')
        }

        if (slot.currentBookings > 0 || slot.appointments.length > 0) {
            throw new Error('Cannot delete slot with existing bookings')
        }

        await db.appointmentSlot.delete({
            where: { id: slotId }
        })

        return { success: true }
    }

    /**
     * Get appointment slots with filters
     */
    static async getSlots(tenantId: string, filters?: SlotFilters) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const where: any = {
            tenantId
        }

        if (filters?.serviceType) {
            where.serviceType = filters.serviceType
        }

        if (filters?.doctorId) {
            where.doctorId = filters.doctorId
        }

        if (filters?.date) {
            const startOfTargetDay = startOfDay(filters.date)
            const endOfTargetDay = addDays(startOfTargetDay, 1)
            where.date = {
                gte: startOfTargetDay,
                lt: endOfTargetDay
            }
        }

        if (filters?.dateRange) {
            where.date = {
                gte: startOfDay(filters.dateRange.start),
                lte: startOfDay(filters.dateRange.end)
            }
        }

        if (filters?.isActive !== undefined) {
            where.isActive = filters.isActive
        }

        const slots = await db.appointmentSlot.findMany({
            where,
            include: {
                appointments: {
                    select: {
                        id: true,
                        appointmentNumber: true,
                        status: true,
                        patient: {
                            select: {
                                firstName: true,
                                lastName: true
                            }
                        }
                    }
                }
            },
            orderBy: [
                { date: 'asc' },
                { startTime: 'asc' }
            ]
        })

        return slots
    }

    /**
     * Get available slots (with capacity)
     */
    static async getAvailableSlots(tenantId: string, filters: SlotFilters) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const where: any = {
            tenantId,
            isActive: true
        }

        if (filters.serviceType) {
            where.serviceType = filters.serviceType
        }

        if (filters.doctorId) {
            where.doctorId = filters.doctorId
        }

        if (filters.date) {
            const startOfTargetDay = startOfDay(filters.date)
            const endOfTargetDay = addDays(startOfTargetDay, 1)
            where.date = {
                gte: startOfTargetDay,
                lt: endOfTargetDay
            }
        }

        const slots = await db.appointmentSlot.findMany({
            where: {
                ...where,
                currentBookings: {
                    lt: db.appointmentSlot.fields.maxBookings
                }
            },
            orderBy: [
                { date: 'asc' },
                { startTime: 'asc' }
            ]
        })

        return slots
    }

    /**
     * Toggle slot active status (block/unblock)
     */
    static async toggleSlotStatus(tenantId: string, slotId: string, isActive: boolean) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const slot = await db.appointmentSlot.update({
            where: { id: slotId },
            data: { isActive }
        })

        return slot
    }

    /**
     * Bulk toggle slots for a date range
     */
    static async bulkToggleSlots(
        tenantId: string,
        filters: SlotFilters,
        isActive: boolean
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const where: any = { tenantId }

        if (filters.serviceType) where.serviceType = filters.serviceType
        if (filters.doctorId) where.doctorId = filters.doctorId
        if (filters.dateRange) {
            where.date = {
                gte: startOfDay(filters.dateRange.start),
                lte: startOfDay(filters.dateRange.end)
            }
        }

        const result = await db.appointmentSlot.updateMany({
            where,
            data: { isActive }
        })

        return result
    }
}
