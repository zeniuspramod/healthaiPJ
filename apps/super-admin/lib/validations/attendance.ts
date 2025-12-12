import { z } from 'zod'

/**
 * Attendance validation schemas
 */

export const createAttendanceSchema = z.object({
    staffId: z.string().min(1, 'Staff ID is required'),
    date: z.string().or(z.date()),
    checkInTime: z.string().or(z.date()).optional(),
    checkOutTime: z.string().or(z.date()).optional(),
    status: z.enum(['present', 'absent', 'late', 'half-day', 'on-leave']),
    notes: z.string().optional(),
})

export const updateAttendanceSchema = z.object({
    checkInTime: z.string().or(z.date()).optional(),
    checkOutTime: z.string().or(z.date()).optional(),
    status: z.enum(['present', 'absent', 'late', 'half-day', 'on-leave']).optional(),
    notes: z.string().optional(),
})

export const attendanceQuerySchema = z.object({
    staffId: z.string().optional(),
    date: z.string().optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    status: z.enum(['present', 'absent', 'late', 'half-day', 'on-leave']).optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
})

export type CreateAttendanceInput = z.infer<typeof createAttendanceSchema>
export type UpdateAttendanceInput = z.infer<typeof updateAttendanceSchema>
export type AttendanceQueryInput = z.infer<typeof attendanceQuerySchema>
