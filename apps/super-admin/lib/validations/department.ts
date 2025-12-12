import { z } from 'zod'

/**
 * Department validation schemas
 */

export const createDepartmentSchema = z.object({
    name: z.string().min(1, 'Department name is required').max(100),
    description: z.string().min(1, 'Description is required'),
    headOfDepartment: z.string().min(1, 'Head of department is required'),
    budget: z.number().positive().optional(),
    location: z.string().min(1, 'Location is required'),
    phone: z.string().min(10, 'Phone number must be at least 10 digits'),
    email: z.string().email('Invalid email address'),
})

export const updateDepartmentSchema = createDepartmentSchema.partial()

export const departmentQuerySchema = z.object({
    search: z.string().optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
})

export type CreateDepartmentInput = z.infer<typeof createDepartmentSchema>
export type UpdateDepartmentInput = z.infer<typeof updateDepartmentSchema>
export type DepartmentQueryInput = z.infer<typeof departmentQuerySchema>
