/**
 * Shift Contract
 * Location: apps/hospital/services/shift/shift.contract.ts
 * Requirements: 3.1, 3.2, 3.4
 */

import { z } from 'zod'

// ============================================================================
// ENUMS
// ============================================================================

// Shift Types (Requirement 3.2)
export const shiftTypeEnum = z.enum(['regular', 'rotational', 'on_call'])
export type ShiftType = z.infer<typeof shiftTypeEnum>

// Days of Week (Requirement 3.4)
export const dayOfWeekEnum = z.enum([
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
])
export type DayOfWeek = z.infer<typeof dayOfWeekEnum>

// ============================================================================
// VALIDATORS
// ============================================================================

// Time format validation (HH:MM)
export const timeFormatSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid time format. Use HH:MM (24-hour)')

// Shift code validation (uppercase, 2-10 chars)
export const shiftCodeSchema = z
  .string()
  .min(2, 'Code must be at least 2 characters')
  .max(10, 'Code must be at most 10 characters')
  .toUpperCase()
  .regex(/^[A-Z0-9]+$/, 'Code must contain only letters and numbers')

// ============================================================================
// PAGINATION
// ============================================================================

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
})

// ============================================================================
// CREATE REQUEST
// ============================================================================

export const createShiftRequestSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(50, 'Name must be at most 50 characters'),
  code: shiftCodeSchema,
  description: z.string().max(500).optional(),
  departmentId: z.string().cuid().optional(),
  startTime: timeFormatSchema,
  endTime: timeFormatSchema,
  duration: z.number().int().min(1, 'Duration must be at least 1 hour').max(24, 'Duration must be at most 24 hours'),
  shiftType: shiftTypeEnum.default('regular'),
  daysOfWeek: z.array(dayOfWeekEnum).optional().default([]),
  isActive: z.boolean().default(true),
})

export type CreateShiftRequest = z.infer<typeof createShiftRequestSchema>

// ============================================================================
// UPDATE REQUEST
// ============================================================================

export const updateShiftRequestSchema = createShiftRequestSchema.partial().omit({ code: true })

export type UpdateShiftRequest = z.infer<typeof updateShiftRequestSchema>

// ============================================================================
// QUERY SCHEMA
// ============================================================================

export const queryShiftSchema = z.object({
  search: z.string().optional(),
  departmentId: z.string().cuid().optional(),
  shiftType: shiftTypeEnum.optional(),
  isActive: z.coerce.boolean().optional(),
  sortBy: z.enum(['name', 'code', 'startTime', 'createdAt']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
}).merge(paginationSchema)

export type QueryShiftParams = z.infer<typeof queryShiftSchema>

// ============================================================================
// RESPONSE SCHEMAS
// ============================================================================

export const shiftResponseSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  departmentId: z.string().nullable(),
  name: z.string(),
  code: z.string(),
  description: z.string().nullable(),
  startTime: z.string(),
  endTime: z.string(),
  duration: z.number(),
  shiftType: shiftTypeEnum,
  daysOfWeek: z.array(z.string()),
  isActive: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date(),
  // Included relations
  department: z.object({
    id: z.string(),
    name: z.string(),
    code: z.string(),
  }).nullable().optional(),
  _count: z.object({
    staffShifts: z.number(),
  }).optional(),
})

export type ShiftResponse = z.infer<typeof shiftResponseSchema>

export const shiftListResponseSchema = z.object({
  data: z.array(shiftResponseSchema),
  pagination: z.object({
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
    totalPages: z.number(),
    hasNext: z.boolean(),
    hasPrevious: z.boolean(),
  }),
})

export type ShiftListResponse = z.infer<typeof shiftListResponseSchema>

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

export function validateCreateShiftRequest(data: unknown): CreateShiftRequest {
  return createShiftRequestSchema.parse(data)
}

export function validateUpdateShiftRequest(data: unknown): UpdateShiftRequest {
  return updateShiftRequestSchema.parse(data)
}

export function validateQueryShiftParams(data: unknown): QueryShiftParams {
  return queryShiftSchema.parse(data)
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Calculate shift duration from start and end times
 */
export function calculateShiftDuration(startTime: string, endTime: string): number {
  const [startHour, startMin] = startTime.split(':').map(Number)
  const [endHour, endMin] = endTime.split(':').map(Number)
  
  let startMinutes = startHour * 60 + startMin
  let endMinutes = endHour * 60 + endMin
  
  // Handle overnight shifts (e.g., 20:00 to 08:00)
  if (endMinutes <= startMinutes) {
    endMinutes += 24 * 60
  }
  
  return Math.round((endMinutes - startMinutes) / 60)
}

/**
 * Format time for display (24-hour to 12-hour)
 */
export function formatTimeDisplay(time: string): string {
  const [hour, minute] = time.split(':').map(Number)
  const period = hour >= 12 ? 'PM' : 'AM'
  const displayHour = hour % 12 || 12
  return `${displayHour}:${minute.toString().padStart(2, '0')} ${period}`
}
