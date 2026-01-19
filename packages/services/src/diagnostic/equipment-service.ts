import { getDiagnosticTenantContext } from '@healthai/database'
import type { Equipment, EquipmentStatus, Prisma } from '@prisma/client'

/**
 * Equipment data for creation
 */
export interface CreateEquipmentData {
    name: string
    code?: string
    type: string
    manufacturer?: string
    model?: string
    serialNumber?: string
    status?: EquipmentStatus
    location?: string
    department?: string
    purchaseDate?: Date
    warrantyExpiry?: Date
    lastServiceDate?: Date
    nextServiceDate?: Date
    requiresCalibration?: boolean
    calibrationFrequency?: number
    lastCalibrationDate?: Date
    availableFrom?: string
    availableTo?: string
    maintenanceSlots?: string[]
    maxCapacity?: number
    notes?: string
    isActive?: boolean
}

/**
 * Equipment filter options
 */
export interface EquipmentFilters {
    status?: EquipmentStatus
    type?: string
    isActive?: boolean
    requiresCalibration?: boolean
}

/**
 * Availability data
 */
export interface AvailabilityData {
    availableFrom: string
    availableTo: string
    maintenanceSlots?: string[]
}

/**
 * Equipment Service
 * 
 * Handles all equipment-related business logic and database operations.
 * Follows service layer pattern (ADR-001).
 * 
 * @example
 * ```typescript
 * const equipment = await EquipmentService.findMany(tenantId, { status: 'ACTIVE' })
 * ```
 */
export class EquipmentService {
    /**
     * Find all equipment for a tenant
     * 
     * @param tenantId - Tenant ID
     * @param filters - Optional filters
     * @returns Array of equipment
     */
    static async findMany(
        tenantId: string,
        filters?: EquipmentFilters
    ): Promise<Equipment[]> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const where: Prisma.EquipmentWhereInput = {
            tenantId,
            ...(filters?.status && { status: filters.status }),
            ...(filters?.type && { type: filters.type }),
            ...(filters?.isActive !== undefined && { isActive: filters.isActive }),
            ...(filters?.requiresCalibration !== undefined && {
                requiresCalibration: filters.requiresCalibration
            })
        }

        return db.equipment.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            include: {
                labTests: {
                    select: { id: true, name: true }
                },
                imagingServices: {
                    select: { id: true, name: true }
                }
            }
        })
    }

    /**
     * Find equipment by ID
     * 
     * @param tenantId - Tenant ID
     * @param id - Equipment ID
     * @returns Equipment or null
     */
    static async findById(
        tenantId: string,
        id: string
    ): Promise<Equipment | null> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.equipment.findFirst({
            where: { id, tenantId },
            include: {
                labTests: {
                    select: { id: true, name: true }
                },
                imagingServices: {
                    select: { id: true, name: true }
                }
            }
        })
    }

    /**
     * Create new equipment
     * 
     * @param tenantId - Tenant ID
     * @param data - Equipment data
     * @returns Created equipment
     */
    static async create(
        tenantId: string,
        data: CreateEquipmentData
    ): Promise<Equipment> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Business logic: Validate calibration settings
        if (data.requiresCalibration && !data.calibrationFrequency) {
            throw new Error('Calibration frequency is required when calibration is enabled')
        }

        // Business logic: Validate dates
        if (data.warrantyExpiry && data.purchaseDate) {
            if (data.warrantyExpiry < data.purchaseDate) {
                throw new Error('Warranty expiry cannot be before purchase date')
            }
        }

        return db.equipment.create({
            data: {
                tenantId,
                name: data.name,
                code: data.code,
                type: data.type,
                manufacturer: data.manufacturer,
                model: data.model,
                serialNumber: data.serialNumber,
                status: data.status || 'ACTIVE',
                location: data.location,
                department: data.department,
                purchaseDate: data.purchaseDate,
                warrantyExpiry: data.warrantyExpiry,
                lastServiceDate: data.lastServiceDate,
                nextServiceDate: data.nextServiceDate,
                requiresCalibration: data.requiresCalibration || false,
                calibrationFrequency: data.calibrationFrequency,
                lastCalibrationDate: data.lastCalibrationDate,
                availableFrom: data.availableFrom,
                availableTo: data.availableTo,
                maintenanceSlots: data.maintenanceSlots || [],
                maxCapacity: data.maxCapacity || 1,
                currentLoad: 0,
                notes: data.notes,
                isActive: data.isActive ?? true
            }
        })
    }

    /**
     * Update equipment
     * 
     * @param tenantId - Tenant ID
     * @param id - Equipment ID
     * @param data - Partial equipment data
     * @returns Updated equipment
     */
    static async update(
        tenantId: string,
        id: string,
        data: Partial<CreateEquipmentData>
    ): Promise<Equipment> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Verify equipment exists and belongs to tenant
        const existing = await this.findById(tenantId, id)
        if (!existing) {
            throw new Error('Equipment not found')
        }

        // Business logic: Validate calibration settings
        if (data.requiresCalibration && !data.calibrationFrequency && !existing.calibrationFrequency) {
            throw new Error('Calibration frequency is required when calibration is enabled')
        }

        return db.equipment.update({
            where: { id },
            data: {
                ...(data.name && { name: data.name }),
                ...(data.code !== undefined && { code: data.code }),
                ...(data.type && { type: data.type }),
                ...(data.manufacturer !== undefined && { manufacturer: data.manufacturer }),
                ...(data.model !== undefined && { model: data.model }),
                ...(data.serialNumber !== undefined && { serialNumber: data.serialNumber }),
                ...(data.status && { status: data.status }),
                ...(data.location !== undefined && { location: data.location }),
                ...(data.department !== undefined && { department: data.department }),
                ...(data.purchaseDate !== undefined && { purchaseDate: data.purchaseDate }),
                ...(data.warrantyExpiry !== undefined && { warrantyExpiry: data.warrantyExpiry }),
                ...(data.lastServiceDate !== undefined && { lastServiceDate: data.lastServiceDate }),
                ...(data.nextServiceDate !== undefined && { nextServiceDate: data.nextServiceDate }),
                ...(data.requiresCalibration !== undefined && { requiresCalibration: data.requiresCalibration }),
                ...(data.calibrationFrequency !== undefined && { calibrationFrequency: data.calibrationFrequency }),
                ...(data.lastCalibrationDate !== undefined && { lastCalibrationDate: data.lastCalibrationDate }),
                ...(data.availableFrom !== undefined && { availableFrom: data.availableFrom }),
                ...(data.availableTo !== undefined && { availableTo: data.availableTo }),
                ...(data.maintenanceSlots !== undefined && { maintenanceSlots: data.maintenanceSlots }),
                ...(data.maxCapacity !== undefined && { maxCapacity: data.maxCapacity }),
                ...(data.notes !== undefined && { notes: data.notes }),
                ...(data.isActive !== undefined && { isActive: data.isActive })
            }
        })
    }

    /**
     * Delete equipment
     * 
     * @param tenantId - Tenant ID
     * @param id - Equipment ID
     */
    static async delete(
        tenantId: string,
        id: string
    ): Promise<void> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Verify equipment exists and belongs to tenant
        const existing = await this.findById(tenantId, id)
        if (!existing) {
            throw new Error('Equipment not found')
        }

        await db.equipment.delete({
            where: { id }
        })
    }

    /**
     * Update equipment load (capacity tracking)
     * 
     * @param tenantId - Tenant ID
     * @param id - Equipment ID
     * @param increment - Amount to increment/decrement (-1, +1)
     * @returns Updated equipment
     */
    static async updateLoad(
        tenantId: string,
        id: string,
        increment: number
    ): Promise<Equipment> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const equipment = await this.findById(tenantId, id)
        if (!equipment) {
            throw new Error('Equipment not found')
        }

        const newLoad = equipment.currentLoad + increment

        // Business logic: Validate capacity
        if (newLoad < 0) {
            throw new Error('Equipment load cannot be negative')
        }

        if (newLoad > equipment.maxCapacity) {
            throw new Error('Equipment capacity exceeded')
        }

        return db.equipment.update({
            where: { id },
            data: { currentLoad: newLoad }
        })
    }

    /**
     * Get equipment capacity status
     * 
     * @param tenantId - Tenant ID
     * @param type - Optional equipment type filter
     * @returns Capacity status summary
     */
    static async getCapacityStatus(
        tenantId: string,
        type?: string
    ): Promise<{
        total: number
        available: number
        atCapacity: number
        utilization: number
    }> {
        const equipment = await this.findMany(tenantId, {
            type,
            isActive: true
        })

        const total = equipment.length
        const atCapacity = equipment.filter(e => e.currentLoad >= e.maxCapacity).length
        const available = total - atCapacity
        const totalCapacity = equipment.reduce((sum, e) => sum + e.maxCapacity, 0)
        const totalLoad = equipment.reduce((sum, e) => sum + e.currentLoad, 0)
        const utilization = totalCapacity > 0 ? (totalLoad / totalCapacity) * 100 : 0

        return {
            total,
            available,
            atCapacity,
            utilization: Math.round(utilization * 100) / 100
        }
    }

    /**
     * Set equipment availability hours
     * 
     * @param tenantId - Tenant ID
     * @param id - Equipment ID
     * @param data - Availability data
     * @returns Updated equipment
     */
    static async setAvailability(
        tenantId: string,
        id: string,
        data: AvailabilityData
    ): Promise<Equipment> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Verify equipment exists
        const existing = await this.findById(tenantId, id)
        if (!existing) {
            throw new Error('Equipment not found')
        }

        // Business logic: Validate time range
        if (data.availableTo <= data.availableFrom) {
            throw new Error('Available to time must be after available from time')
        }

        return db.equipment.update({
            where: { id },
            data: {
                availableFrom: data.availableFrom,
                availableTo: data.availableTo,
                maintenanceSlots: data.maintenanceSlots || []
            }
        })
    }

    /**
     * Check if equipment is available at a specific date and time
     * 
     * @param tenantId - Tenant ID
     * @param id - Equipment ID
     * @param date - Date to check
     * @param time - Time to check (HH:MM format)
     * @returns Whether equipment is available
     */
    static async checkAvailability(
        tenantId: string,
        id: string,
        date: Date,
        time: string
    ): Promise<boolean> {
        const equipment = await this.findById(tenantId, id)
        if (!equipment) {
            throw new Error('Equipment not found')
        }

        // Check if equipment is active
        if (!equipment.isActive || equipment.status !== 'ACTIVE') {
            return false
        }

        // Check if within availability hours
        if (equipment.availableFrom && equipment.availableTo) {
            if (time < equipment.availableFrom || time > equipment.availableTo) {
                return false
            }
        }

        // Check if in maintenance slot
        if (equipment.maintenanceSlots && equipment.maintenanceSlots.length > 0) {
            for (const slot of equipment.maintenanceSlots) {
                const [start, end] = slot.split('-')
                if (time >= start && time <= end) {
                    return false
                }
            }
        }

        // Check capacity
        if (equipment.currentLoad >= equipment.maxCapacity) {
            return false
        }

        return true
    }

    /**
     * Get available equipment for a specific type, date, and time
     * 
     * @param tenantId - Tenant ID
     * @param type - Equipment type
     * @param date - Date to check
     * @param time - Time to check (HH:MM format)
     * @returns Array of available equipment
     */
    static async getAvailableEquipment(
        tenantId: string,
        type: string,
        date: Date,
        time: string
    ): Promise<Equipment[]> {
        const allEquipment = await this.findMany(tenantId, {
            type,
            isActive: true,
            status: 'ACTIVE'
        })

        const availableEquipment: Equipment[] = []

        for (const equipment of allEquipment) {
            const isAvailable = await this.checkAvailability(tenantId, equipment.id, date, time)
            if (isAvailable) {
                availableEquipment.push(equipment)
            }
        }

        return availableEquipment
    }
}
