/**
 * Slot Management Service
 * Handles dynamic slot generation based on test requirements and machine availability
 */

import { getDiagnosticTenantContext } from '@healthai/database'

export interface TestRequirement {
    testId: string
    estimatedDuration: number  // minutes
    requiresFasting: boolean
    machineRequired?: string
}

export interface GenerateSlotsInput {
    tenantId: string
    date: Date
    testIds: string[]
}

export class SlotManagementService {
    /**
     * Get test requirements
     */
    private static async getTestRequirements(
        tenantId: string,
        testIds: string[]
    ): Promise<TestRequirement[]> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const tests = await db.labTest.findMany({
            where: {
                id: { in: testIds },
                tenantId
            },
            select: {
                id: true,
                turnaroundTime: true,
                requiresFasting: true
            }
        })

        return tests.map(test => ({
            testId: test.id,
            estimatedDuration: test.turnaroundTime || 30,
            requiresFasting: test.requiresFasting,
            machineRequired: undefined // TODO: Add machine mapping
        }))
    }

    /**
     * Generate available slots for given tests
     */
    static async generateAvailableSlots(input: GenerateSlotsInput) {
        const requirements = await this.getTestRequirements(input.tenantId, input.testIds)

        // Check if any test requires fasting
        const requiresFasting = requirements.some(req => req.requiresFasting)

        // Calculate total duration
        const totalDuration = requirements.reduce((sum, req) => sum + req.estimatedDuration, 0)

        // Generate time slots
        const slots = []
        const startHour = requiresFasting ? 6 : 8  // Fasting tests: 6 AM, others: 8 AM
        const endHour = 20  // 8 PM

        for (let hour = startHour; hour < endHour; hour++) {
            for (let minute = 0; minute < 60; minute += 30) {
                const startTime = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`
                const endMinute = minute + 30
                const endHour = hour + Math.floor(endMinute / 60)
                const endTime = `${endHour.toString().padStart(2, '0')}:${(endMinute % 60).toString().padStart(2, '0')}`

                // Check if this slot is suitable for fasting tests
                if (requiresFasting && hour >= 10) {
                    continue  // Skip afternoon slots for fasting tests
                }

                slots.push({
                    date: input.date,
                    startTime,
                    endTime,
                    requiresFasting,
                    isAvailable: true,
                    recommended: requiresFasting && hour >= 6 && hour < 8
                })
            }
        }

        return slots
    }

    /**
     * Check slot availability
     */
    static async checkSlotAvailability(
        tenantId: string,
        date: Date,
        startTime: string,
        machineId?: string
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const slot = await db.slotAvailability.findFirst({
            where: {
                tenantId,
                date,
                startTime,
                machineId: machineId || null
            }
        })

        if (!slot) {
            return { available: true, capacity: 10, currentBookings: 0 }
        }

        return {
            available: slot.isAvailable && slot.currentBookings < slot.maxCapacity,
            capacity: slot.maxCapacity,
            currentBookings: slot.currentBookings
        }
    }

    /**
     * Book a slot
     */
    static async bookSlot(
        tenantId: string,
        date: Date,
        startTime: string,
        endTime: string,
        testTypes: string[],
        machineId?: string
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Try to find existing slot
        let slot = await db.slotAvailability.findFirst({
            where: {
                tenantId,
                date,
                startTime,
                machineId: machineId || null
            }
        })

        if (!slot) {
            // Create new slot
            slot = await db.slotAvailability.create({
                data: {
                    tenantId,
                    date,
                    startTime,
                    endTime,
                    machineId,
                    maxCapacity: 10,
                    currentBookings: 1,
                    isAvailable: true,
                    testTypes
                }
            })
        } else {
            // Update existing slot
            if (slot.currentBookings >= slot.maxCapacity) {
                throw new Error('Slot is fully booked')
            }

            slot = await db.slotAvailability.update({
                where: { id: slot.id },
                data: {
                    currentBookings: slot.currentBookings + 1,
                    isAvailable: slot.currentBookings + 1 < slot.maxCapacity
                }
            })
        }

        return slot
    }

    /**
     * Release a slot (on cancellation)
     */
    static async releaseSlot(
        tenantId: string,
        date: Date,
        startTime: string,
        machineId?: string
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const slot = await db.slotAvailability.findFirst({
            where: {
                tenantId,
                date,
                startTime,
                machineId: machineId || null
            }
        })

        if (!slot) {
            return
        }

        await db.slotAvailability.update({
            where: { id: slot.id },
            data: {
                currentBookings: Math.max(0, slot.currentBookings - 1),
                isAvailable: true
            }
        })
    }
}
