import { z } from 'zod'

/**
 * Set availability validation schema
 */
export const SetAvailabilitySchema = z.object({
    availableFrom: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:MM)'),
    availableTo: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:MM)'),
    maintenanceSlots: z.array(
        z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]-([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time range format (HH:MM-HH:MM)')
    ).optional()
}).refine(
    (data) => data.availableTo > data.availableFrom,
    {
        message: 'Available to time must be after available from time',
        path: ['availableTo']
    }
)

/**
 * Check availability query schema
 */
export const CheckAvailabilitySchema = z.object({
    date: z.coerce.date(),
    time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:MM)')
})

/**
 * Get available equipment query schema
 */
export const GetAvailableEquipmentSchema = z.object({
    type: z.string().min(1, 'Equipment type is required'),
    date: z.coerce.date(),
    time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:MM)')
})

/**
 * Update capacity schema
 */
export const UpdateCapacitySchema = z.object({
    increment: z.number().int().min(-1).max(1, 'Increment must be -1 or +1')
})
