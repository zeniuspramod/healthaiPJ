import { getDiagnosticTenantContext, DiagnosticTypes } from '@healthai/database'

type HomeCollectionSlot = DiagnosticTypes.HomeCollectionSlot

/**
 * Home collection slot availability information
 */
export interface HomeCollectionAvailability {
    id: string
    areaCode: string
    areaName: string
    timeWindow: string
    maxCollections: number
    bookedCount: number
    availableSlots: number
    isAvailable: boolean
}

/**
 * Input for creating home collection slots
 */
export interface HomeCollectionSlotCreateInput {
    areaCode: string
    areaName: string
    date: Date
    timeWindow: string
    maxCollections: number
}

/**
 * Service for managing home collection scheduling
 * Follows ADR-001: Service Layer Pattern
 */
export class HomeCollectionService {
    /**
     * Get available home collection slots for an area
     * @param tenantId - Tenant identifier
     * @param pincode - Pincode/area code
     * @param date - Date to check availability for
     * @returns Array of available slots
     */
    static async getAvailableSlots(
        tenantId: string,
        pincode: string,
        date: Date
    ): Promise<HomeCollectionAvailability[]> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const slots = await db.homeCollectionSlot.findMany({
            where: {
                tenantId,
                areaCode: pincode,
                date,
                isActive: true
            },
            orderBy: {
                timeWindow: 'asc'
            }
        })

        return slots.map(slot => ({
            id: slot.id,
            areaCode: slot.areaCode,
            areaName: slot.areaName,
            timeWindow: slot.timeWindow,
            maxCollections: slot.maxCollections,
            bookedCount: slot.bookedCount,
            availableSlots: slot.maxCollections - slot.bookedCount,
            isAvailable: slot.bookedCount < slot.maxCollections
        }))
    }

    /**
     * Check if home collection is available for a pincode
     * @param tenantId - Tenant identifier
     * @param pincode - Pincode to check
     * @param date - Date to check
     * @returns True if available, false otherwise
     */
    static async checkAvailability(
        tenantId: string,
        pincode: string,
        date: Date
    ): Promise<boolean> {
        const slots = await this.getAvailableSlots(tenantId, pincode, date)
        return slots.some(slot => slot.isAvailable)
    }

    /**
     * Book a home collection slot
     * @param tenantId - Tenant identifier
     * @param slotId - ID of the slot to book
     * @returns Updated slot
     * @throws Error if slot not found or fully booked
     */
    static async bookSlot(
        tenantId: string,
        slotId: string
    ): Promise<HomeCollectionSlot> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const slot = await db.homeCollectionSlot.findUnique({
            where: { id: slotId }
        })

        if (!slot) {
            throw new Error('Home collection slot not found')
        }

        if (slot.bookedCount >= slot.maxCollections) {
            throw new Error('Home collection slot is fully booked')
        }

        return db.homeCollectionSlot.update({
            where: { id: slotId },
            data: {
                bookedCount: { increment: 1 }
            }
        })
    }

    /**
     * Release a home collection slot (when appointment cancelled)
     * @param tenantId - Tenant identifier
     * @param slotId - ID of the slot to release
     * @returns Updated slot
     */
    static async releaseSlot(
        tenantId: string,
        slotId: string
    ): Promise<HomeCollectionSlot> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.homeCollectionSlot.update({
            where: { id: slotId },
            data: {
                bookedCount: { decrement: 1 }
            }
        })
    }

    /**
     * Create home collection slots for a date range
     * @param tenantId - Tenant identifier
     * @param input - Array of slot configurations
     * @returns Created slots
     */
    static async createSlots(
        tenantId: string,
        input: HomeCollectionSlotCreateInput[]
    ): Promise<HomeCollectionSlot[]> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Validate no duplicates
        for (const slot of input) {
            const existing = await db.homeCollectionSlot.findUnique({
                where: {
                    tenantId_areaCode_date_timeWindow: {
                        tenantId,
                        areaCode: slot.areaCode,
                        date: slot.date,
                        timeWindow: slot.timeWindow
                    }
                }
            })

            if (existing) {
                throw new Error(`Home collection slot already exists for ${slot.areaCode} on ${slot.date.toISOString()} at ${slot.timeWindow}`)
            }
        }

        // Create all slots
        await db.homeCollectionSlot.createMany({
            data: input.map(slot => ({
                tenantId,
                areaCode: slot.areaCode,
                areaName: slot.areaName,
                date: slot.date,
                timeWindow: slot.timeWindow,
                maxCollections: slot.maxCollections
            }))
        })

        // Return created slots
        return db.homeCollectionSlot.findMany({
            where: {
                tenantId,
                date: input[0].date,
                areaCode: input[0].areaCode
            },
            orderBy: {
                timeWindow: 'asc'
            }
        })
    }

    /**
     * Get home collection slot by ID
     * @param tenantId - Tenant identifier
     * @param slotId - ID of the slot
     * @returns Slot or null if not found
     */
    static async findById(
        tenantId: string,
        slotId: string
    ): Promise<HomeCollectionSlot | null> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.homeCollectionSlot.findFirst({
            where: {
                id: slotId,
                tenantId
            }
        })
    }

    /**
     * Find home collection slots with filters
     * @param tenantId - Tenant identifier
     * @param filters - Query filters (date range, area code)
     * @returns Array of home collection slots
     */
    static async findSlots(
        tenantId: string,
        filters: {
            date?: string
            areaCode?: string
        }
    ): Promise<HomeCollectionSlot[]> {
        const { db } = await getDiagnosticTenantContext(tenantId)
        const where: any = { tenantId }

        if (filters.date) {
            // Parse date to start/end of day range
            const queryDate = new Date(filters.date)
            // Ensure valid date
            if (!isNaN(queryDate.getTime())) {
                const startOfDay = new Date(queryDate.setHours(0, 0, 0, 0))
                const endOfDay = new Date(queryDate.setHours(23, 59, 59, 999))
                where.date = {
                    gte: startOfDay,
                    lte: endOfDay
                }
            }
        }

        if (filters.areaCode) {
            where.areaCode = filters.areaCode
        }

        return db.homeCollectionSlot.findMany({
            where,
            orderBy: [
                { date: 'asc' },
                { timeWindow: 'asc' }
            ]
        })
    }
}
