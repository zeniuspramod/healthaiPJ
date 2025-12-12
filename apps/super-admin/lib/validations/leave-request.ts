import { z } from 'zod'

/**
 * Leave Request validation schemas
 */

export const createLeaveRequestSchema = z.object({
    staffId: z.string().min(1, 'Staff ID is required'),
    staffName: z.string().min(1, 'Staff name is required'),
    leaveType: z.enum(['sick', 'vacation', 'personal', 'emergency', 'maternity', 'paternity']),
    startDate: z.string().or(z.date()),
    endDate: z.string().or(z.date()),
    reason: z.string().min(1, 'Reason is required'),
})

export const updateLeaveRequestSchema = z.object({
    status: z.enum(['pending', 'approved', 'rejected', 'cancelled']),
    approvedBy: z.string().optional(),
    rejectionReason: z.string().optional(),
})

export const leaveRequestQuerySchema = z.object({
    staffId: z.string().optional(),
    status: z.enum(['pending', 'approved', 'rejected', 'cancelled']).optional(),
    leaveType: z.enum(['sick', 'vacation', 'personal', 'emergency', 'maternity', 'paternity']).optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
})

export type CreateLeaveRequestInput = z.infer<typeof createLeaveRequestSchema>
export type UpdateLeaveRequestInput = z.infer<typeof updateLeaveRequestSchema>
export type LeaveRequestQueryInput = z.infer<typeof leaveRequestQuerySchema>
