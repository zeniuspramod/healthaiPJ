import { z } from 'zod'

/**
 * Equipment status enum
 */
export const EquipmentStatusSchema = z.enum(['ACTIVE', 'MAINTENANCE', 'OFFLINE'])

/**
 * Equipment type enum
 */
export const EquipmentTypeSchema = z.enum([
    'analyzer',
    'centrifuge',
    'microscope',
    'xray',
    'ct',
    'mri',
    'ultrasound',
    'mammography',
    'lab_machine',
    'imaging_machine'
])

/**
 * Base equipment schema (without refinements)
 * Used for creating UpdateEquipmentSchema with .partial()
 */
const BaseEquipmentSchema = z.object({
    // Required fields
    name: z.string().min(1, 'Name is required').max(255, 'Name too long'),
    type: EquipmentTypeSchema,

    // Optional basic info
    code: z.string().max(50).optional(),
    manufacturer: z.string().max(255).optional(),
    model: z.string().max(255).optional(),
    serialNumber: z.string().max(255).optional(),

    // Status
    status: EquipmentStatusSchema.optional(),

    // Location
    location: z.string().max(255).optional(),
    department: z.string().max(255).optional(),

    // Dates
    purchaseDate: z.coerce.date().optional(),
    warrantyExpiry: z.coerce.date().optional(),
    lastServiceDate: z.coerce.date().optional(),
    nextServiceDate: z.coerce.date().optional(),

    // Calibration
    requiresCalibration: z.boolean().optional(),
    calibrationFrequency: z.number().int().positive().optional(),
    lastCalibrationDate: z.coerce.date().optional(),

    // Availability
    availableFrom: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).optional(),
    availableTo: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).optional(),
    maintenanceSlots: z.array(z.string()).optional(),

    // Capacity
    maxCapacity: z.number().int().positive().optional(),

    // Other
    notes: z.string().optional(),
    isActive: z.boolean().optional()
})

/**
 * Create equipment validation schema (with refinements)
 */
export const CreateEquipmentSchema = BaseEquipmentSchema.refine(
    (data) => {
        // If calibration is required, frequency must be provided
        if (data.requiresCalibration && !data.calibrationFrequency) {
            return false
        }
        return true
    },
    {
        message: 'Calibration frequency is required when calibration is enabled',
        path: ['calibrationFrequency']
    }
).refine(
    (data) => {
        // Warranty expiry cannot be before purchase date
        if (data.warrantyExpiry && data.purchaseDate) {
            return data.warrantyExpiry >= data.purchaseDate
        }
        return true
    },
    {
        message: 'Warranty expiry cannot be before purchase date',
        path: ['warrantyExpiry']
    }
).refine(
    (data) => {
        // Available to must be after available from
        if (data.availableFrom && data.availableTo) {
            return data.availableTo > data.availableFrom
        }
        return true
    },
    {
        message: 'Available to time must be after available from time',
        path: ['availableTo']
    }
)

/**
 * Update equipment validation schema
 * All fields are optional for updates
 */
export const UpdateEquipmentSchema = BaseEquipmentSchema.partial()

/**
 * Equipment filter validation schema
 */
export const EquipmentFilterSchema = z.object({
    status: EquipmentStatusSchema.optional(),
    type: EquipmentTypeSchema.optional(),
    isActive: z.coerce.boolean().optional(),
    requiresCalibration: z.coerce.boolean().optional()
})

/**
 * Equipment ID parameter validation
 */
export const EquipmentIdSchema = z.object({
    id: z.string().cuid()
})

/**
 * Validation helper function
 */
export function validateRequest<T>(
    schema: z.ZodSchema<T>,
    data: unknown
): { success: true; data: T } | { success: false; error: string } {
    try {
        const validated = schema.parse(data)
        return { success: true, data: validated }
    } catch (error) {
        if (error instanceof z.ZodError) {
            const errorMessage = error.errors
                .map((err) => `${err.path.join('.')}: ${err.message}`)
                .join(', ')
            return { success: false, error: errorMessage }
        }
        return { success: false, error: 'Validation failed' }
    }
}

// Re-export availability schemas
export {
    SetAvailabilitySchema,
    CheckAvailabilitySchema,
    GetAvailableEquipmentSchema,
    UpdateCapacitySchema
} from './equipment-availability-schemas'
