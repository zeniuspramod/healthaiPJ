import { getDiagnosticTenantContext } from '@healthai/database'
import { CapacityService } from './capacity-service'
import { HomeCollectionService } from './home-collection-service'

/**
 * Unified Appointment Service
 * Handles all appointment types: walk-in, scheduled, home collection
 * Supports both staff and patient self-scheduling
 * Following ADR-001: All database access through service layer
 */
export class UnifiedAppointmentService {
    /**
     * Create appointment with flexible requirements
     * Supports staff and patient self-scheduling
     */
    static async createAppointment(
        tenantId: string,
        data: {
            // Required
            patientId: string
            bookingType: 'walk_in' | 'scheduled' | 'home_collection'
            appointmentDate: Date
            appointmentTime: string
            serviceType: string
            capacityBlockId?: string // Required for capacity-based scheduling (Optional for Home Collection)

            // Optional
            bookingSource?: 'staff' | 'patient_portal' | 'mobile_app'
            tests?: Array<{ testId: string, testType: string, price: number }>
            payment?: { amount: number, method: string }
            homeCollectionSlotId?: string
            collectionAddress?: string
            collectionPincode?: string
            collectionLandmark?: string
            patientNotes?: string
            patientPhone?: string
        }
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Validate: Walk-in MUST have payment
        if (data.bookingType === 'walk_in' && !data.payment) {
            throw new Error('Walk-in appointments require full payment')
        }

        // Validate: Clinic appointments MUST have capacity block
        if (['scheduled', 'walk_in'].includes(data.bookingType) && !data.capacityBlockId) {
            throw new Error('Capacity Block ID is required for clinic appointments')
        }

        // Calculate amounts
        const totalAmount = data.tests
            ? data.tests.reduce((sum, t) => sum + t.price, 0)
            : null

        const advanceAmount = data.payment?.amount || 0
        const paidAmount = advanceAmount
        const balanceAmount = totalAmount ? totalAmount - paidAmount : null

        // Determine payment status
        let paymentStatus = 'PENDING'
        if (paidAmount > 0 && paidAmount < (totalAmount || 0)) {
            paymentStatus = 'PARTIAL'
        } else if (paidAmount >= (totalAmount || 0) && totalAmount) {
            paymentStatus = 'PAID'
        }

        // Determine payment timing
        let paymentTiming = 'on_service'
        if (data.bookingType === 'walk_in') {
            paymentTiming = 'advance'
        } else if (data.payment && data.payment.amount > 0) {
            paymentTiming = 'advance'
        }

        // Calculate capacity weight from tests
        const capacityWeight = data.tests
            ? data.tests.reduce((sum, t) => sum + 1, 0) // Default weight of 1 per test
            : 1

        // Generate appointment number
        const appointmentNumber = await this.generateAppointmentNumber(db, tenantId)

        // Create appointment
        const appointment = await db.appointment.create({
            data: {
                tenantId,
                appointmentNumber,
                patientId: data.patientId,
                patientPhone: data.patientPhone,
                bookingType: data.bookingType,
                appointmentDate: data.appointmentDate,
                appointmentTime: data.appointmentTime,
                serviceType: data.serviceType,
                bookingSource: data.bookingSource || 'staff',
                testsConfirmed: !!data.tests && data.tests.length > 0,
                paymentRequired: data.bookingType === 'walk_in' || !!data.payment,
                patientNotes: data.patientNotes,
                totalAmount,
                advanceAmount,
                paidAmount,
                balanceAmount,
                paymentStatus,
                paymentTiming,
                status: 'scheduled',
                capacityBlockId: data.capacityBlockId,
                capacityWeight,
                homeCollectionSlotId: data.homeCollectionSlotId,
                collectionAddress: data.collectionAddress,
                collectionPincode: data.collectionPincode,
                collectionLandmark: data.collectionLandmark,
            },
            include: {
                patient: true
            }
        })

        // Reserve capacity
        // Reserve capacity (Atomic check and update)
        if (data.capacityBlockId) {
            const result = await db.capacityBlock.updateMany({
                where: {
                    id: data.capacityBlockId,
                    availableCapacity: { gte: capacityWeight } // Ensure sufficient capacity
                },
                data: {
                    scheduledCount: { increment: 1 },
                    availableCapacity: { decrement: capacityWeight }
                }
            })

            if (result.count === 0) {
                // Determine if block exists or just full
                const block = await db.capacityBlock.findUnique({ where: { id: data.capacityBlockId } })
                if (!block) {
                    throw new Error('Capacity Block not found')
                } else {
                    throw new Error(`Insufficient capacity. Required: ${capacityWeight}, Available: ${block.availableCapacity}`)
                }
            }
        }

        // Book home collection slot if provided
        if (data.homeCollectionSlotId) {
            await HomeCollectionService.bookSlot(tenantId, data.homeCollectionSlotId)
        }

        return appointment
    }

    /**
     * Get available slots without test information (Voice Agent)
     * Returns all capacity blocks for a service type and date
     * Use when test is not yet known (e.g., voice agent initial query)
     */
    static async getAvailableSlotsGeneric(
        tenantId: string,
        serviceType: 'lab' | 'imaging' | 'consultation',
        date: Date,
        doctorId?: string
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // For consultations, we might want different logic
        // For now, treat all service types uniformly with capacity blocks

        // Get capacity blocks for the service type
        const capacityBlocks = await CapacityService.getAvailableCapacity(
            tenantId,
            serviceType === 'consultation' ? 'lab' : serviceType, // Map consultation to lab for now
            date
        )

        // Transform to simple slot format
        return capacityBlocks
            .filter(block => block.availableCapacity > 0)
            .map(block => {
                const [startTime, endTime] = block.hourBlock.split('-')
                return {
                    id: block.id,
                    time: startTime.trim(),
                    hourBlock: block.hourBlock,
                    available: true,
                    capacityBlockId: block.id,
                    remainingCapacity: block.availableCapacity,
                    maxCapacity: block.totalCapacity
                }
            })
    }

    /**
     * Get available slots for a specific test
     * Respects test constraints (fasting, duration, timing)
     */
    static async getAvailableSlotsForTest(
        tenantId: string,
        testId: string,
        testType: string,
        date: Date
    ) {
        // Import services dynamically to avoid circular dependencies
        const { LabTestService } = await import('./lab-test-service')
        const { ImagingServiceService } = await import('./imaging-service-service')

        // 1. Get test constraints from LabTest or ImagingService model
        const constraint = testType === 'lab'
            ? await LabTestService.getSchedulingConstraints(tenantId, testId)
            : await ImagingServiceService.getSchedulingConstraints(tenantId, testId)

        // 2. Generate potential slots (9 AM - 5 PM, every 30 min)
        const allSlots = this.generateTimeSlots(date, "09:00", "17:00", 30)

        // 3. Filter by test constraints
        let availableSlots = allSlots

        // Morning only (fasting tests)
        if (constraint?.morningOnly) {
            availableSlots = availableSlots.filter(s => s.time < "12:00")
        }

        // 4. Check capacity for each slot
        const slotsWithCapacity = []
        for (const slot of availableSlots) {
            const capacity = await CapacityService.getAvailableCapacity(
                tenantId,
                testType, // Use testType as serviceType
                date
            )

            // Find matching hour block
            const matchingBlock = capacity.find(c => c.hourBlock === slot.hourBlock)

            if (matchingBlock && matchingBlock.availableCapacity >= (constraint?.capacityWeight || 1)) {
                slotsWithCapacity.push({
                    time: slot.time,
                    available: true,
                    capacityBlockId: matchingBlock.id,
                    testingDuration: constraint.testingDuration,
                    capacityNeeded: constraint.capacityWeight
                })
            }
        }

        return slotsWithCapacity
    }

    /**
     * Generate appointment number
     */
    private static async generateAppointmentNumber(db: any, tenantId: string): Promise<string> {
        const today = new Date()
        const year = today.getFullYear()
        const month = String(today.getMonth() + 1).padStart(2, '0')
        const day = String(today.getDate()).padStart(2, '0')

        // Count appointments today
        const count = await db.appointment.count({
            where: {
                tenantId,
                appointmentDate: {
                    gte: new Date(today.setHours(0, 0, 0, 0)),
                    lt: new Date(today.setHours(23, 59, 59, 999))
                }
            }
        })

        const sequence = String(count + 1).padStart(4, '0')
        return `APT-${year}${month}${day}-${sequence}`
    }

    /**
     * Generate time slots
     */
    private static generateTimeSlots(
        date: Date,
        startTime: string,
        endTime: string,
        intervalMinutes: number
    ): Array<{ time: string, hourBlock: string }> {
        const slots = []
        const [startHour, startMin] = startTime.split(':').map(Number)
        const [endHour, endMin] = endTime.split(':').map(Number)

        let currentHour = startHour
        let currentMin = startMin

        while (currentHour < endHour || (currentHour === endHour && currentMin < endMin)) {
            const timeStr = `${String(currentHour).padStart(2, '0')}:${String(currentMin).padStart(2, '0')}`
            const hourBlockEnd = currentMin + intervalMinutes >= 60 ? currentHour + 1 : currentHour
            const hourBlock = `${String(currentHour).padStart(2, '0')}:00-${String(hourBlockEnd).padStart(2, '0')}:00`

            slots.push({ time: timeStr, hourBlock })

            currentMin += intervalMinutes
            if (currentMin >= 60) {
                currentHour += 1
                currentMin = 0
            }
        }

        return slots
    }

    /**
     * Reschedule appointment with capacity management
     */
    static async rescheduleAppointment(
        tenantId: string,
        appointmentId: string,
        newCapacityBlockId: string,
        newDate: Date,
        newTime: string
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Get current appointment
        const currentAppointment = await db.appointment.findUnique({
            where: { id: appointmentId }
        })

        if (!currentAppointment) {
            throw new Error('Appointment not found')
        }

        // Validate new capacity block
        const newCapacityBlock = await db.capacityBlock.findUnique({
            where: { id: newCapacityBlockId }
        })

        if (!newCapacityBlock) {
            throw new Error('New capacity block not found')
        }

        if (newCapacityBlock.availableCapacity < currentAppointment.capacityWeight) {
            throw new Error(`Insufficient capacity. Required: ${currentAppointment.capacityWeight}, Available: ${newCapacityBlock.availableCapacity}`)
        }

        // Release old capacity
        if (currentAppointment.capacityBlockId) {
            await db.capacityBlock.update({
                where: { id: currentAppointment.capacityBlockId },
                data: {
                    scheduledCount: { decrement: 1 },
                    availableCapacity: { increment: currentAppointment.capacityWeight }
                }
            })
        }

        // Reserve new capacity
        await db.capacityBlock.update({
            where: { id: newCapacityBlockId },
            data: {
                scheduledCount: { increment: 1 },
                availableCapacity: { decrement: currentAppointment.capacityWeight }
            }
        })

        // Update appointment
        const appointment = await db.appointment.update({
            where: { id: appointmentId },
            data: {
                capacityBlockId: newCapacityBlockId,
                appointmentDate: newDate,
                appointmentTime: newTime,
                status: 'scheduled' // Reset to scheduled after reschedule
            },
            include: {
                patient: true
            }
        })

        return appointment
    }

    /**
     * Cancel appointment with capacity release
     */
    static async cancelAppointment(
        tenantId: string,
        appointmentId: string,
        reason: string
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Get appointment
        const appointment = await db.appointment.findUnique({
            where: { id: appointmentId }
        })

        if (!appointment) {
            throw new Error('Appointment not found')
        }

        // Release capacity
        if (appointment.capacityBlockId) {
            await db.capacityBlock.update({
                where: { id: appointment.capacityBlockId },
                data: {
                    scheduledCount: { decrement: 1 },
                    availableCapacity: { increment: appointment.capacityWeight }
                }
            })
        }

        // Update appointment status
        const cancelledAppointment = await db.appointment.update({
            where: { id: appointmentId },
            data: {
                status: 'cancelled',
                cancelledAt: new Date(),
                cancellationReason: reason
            },
            include: {
                patient: true
            }
        })

        return cancelledAppointment
    }

    /**
     * Confirm appointment (Voice Agent)
     */
    static async confirmAppointment(
        tenantId: string,
        appointmentId: string
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const appointment = await db.appointment.update({
            where: { id: appointmentId },
            data: { status: 'confirmed' },
            include: { patient: true }
        })

        return appointment
    }

    /**
     * Find active appointment by phone number (Voice Agent)
     */
    static async findActiveAppointmentByPhone(
        tenantId: string,
        phone: string
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const appointment = await db.appointment.findFirst({
            where: {
                tenantId,
                status: { in: ['scheduled', 'confirmed'] },
                patient: {
                    phone: phone
                },
                appointmentDate: {
                    gte: new Date()
                }
            },
            include: {
                patient: true
            },
            orderBy: {
                appointmentDate: 'asc'
            }
        })

        return appointment
    }

    /**
     * Get appointments with filters
     * @param tenantId - Tenant identifier
     * @param filters - Optional filters (date, status, patientId)
     * @returns List of appointments
     */
    static async getAppointments(
        tenantId: string,
        filters?: {
            date?: Date
            status?: string | string[]
            patientId?: string
            limit?: number
        }
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Build where clause
        const where: any = {
            tenantId
        }

        if (filters?.date) {
            // Create start and end of day in local timezone
            const year = filters.date.getFullYear()
            const month = filters.date.getMonth()
            const day = filters.date.getDate()

            const localStart = new Date(year, month, day, 0, 0, 0, 0)
            const localEnd = new Date(year, month, day, 23, 59, 59, 999)

            where.appointmentDate = {
                gte: localStart,
                lte: localEnd
            }
        }

        if (filters?.status) {
            if (Array.isArray(filters.status)) {
                where.status = { in: filters.status }
            } else {
                where.status = filters.status
            }
        }

        if (filters?.patientId) {
            where.patientId = filters.patientId
        }

        const appointments = await db.appointment.findMany({
            where,
            include: {
                patient: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        phone: true,
                        email: true,
                        mrn: true
                    }
                }
            },
            orderBy: [
                { appointmentDate: 'asc' },
                { appointmentTime: 'asc' }
            ],
            take: filters?.limit
        })

        return appointments
    }
}
