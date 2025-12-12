import { z } from 'zod'

/**
 * Staff validation schemas
 */

export const createStaffSchema = z.object({
    // User account fields
    email: z.string().email('Invalid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    firstName: z.string().min(1, 'First name is required').max(100),
    lastName: z.string().min(1, 'Last name is required').max(100),
    role: z.enum(['admin', 'doctor', 'nurse', 'receptionist', 'surgeon']),
    phone: z.string().min(10, 'Phone number must be at least 10 digits'),
    avatar: z.string().optional(),

    // Staff member fields
    department: z.string().min(1, 'Department is required'),
    position: z.string().min(1, 'Position is required'),
    specialization: z.string().optional(),
    licenseNumber: z.string().optional(),
    licenseExpiry: z.string().or(z.date()).optional(),
    qualifications: z.array(z.string()).default([]),
    experience: z.number().min(0, 'Experience must be a positive number'),
    joinDate: z.string().or(z.date()),
    employmentType: z.enum(['full-time', 'part-time', 'contract', 'temporary']),
    salary: z.number().positive().optional(),
    emergencyContactName: z.string().min(1, 'Emergency contact name is required'),
    emergencyContactRelationship: z.string().min(1, 'Emergency contact relationship is required'),
    emergencyContactPhone: z.string().min(10, 'Emergency contact phone is required'),
    address: z.string().min(1, 'Address is required'),
    dateOfBirth: z.string().or(z.date()),
    bloodType: z.string().optional(),
    skills: z.array(z.string()).default([]),
    languages: z.array(z.string()).default([]),
})

export const updateStaffSchema = z.object({
    // User account fields
    firstName: z.string().min(1).max(100).optional(),
    lastName: z.string().min(1).max(100).optional(),
    phone: z.string().min(10).optional(),
    avatar: z.string().optional(),
    isActive: z.boolean().optional(),

    // Staff member fields
    department: z.string().optional(),
    position: z.string().optional(),
    specialization: z.string().optional(),
    licenseNumber: z.string().optional(),
    licenseExpiry: z.string().or(z.date()).optional(),
    qualifications: z.array(z.string()).optional(),
    experience: z.number().min(0).optional(),
    employmentType: z.enum(['full-time', 'part-time', 'contract', 'temporary']).optional(),
    salary: z.number().positive().optional(),
    emergencyContactName: z.string().optional(),
    emergencyContactRelationship: z.string().optional(),
    emergencyContactPhone: z.string().optional(),
    address: z.string().optional(),
    dateOfBirth: z.string().or(z.date()).optional(),
    bloodType: z.string().optional(),
    skills: z.array(z.string()).optional(),
    languages: z.array(z.string()).optional(),
    performanceRating: z.number().min(0).max(5).optional(),
    lastReviewDate: z.string().or(z.date()).optional(),
})

export const staffQuerySchema = z.object({
    search: z.string().optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
    department: z.string().optional(),
    role: z.enum(['admin', 'doctor', 'nurse', 'receptionist', 'surgeon']).optional(),
    employmentType: z.enum(['full-time', 'part-time', 'contract', 'temporary']).optional(),
    isActive: z.string().optional(),
})

export type CreateStaffInput = z.infer<typeof createStaffSchema>
export type UpdateStaffInput = z.infer<typeof updateStaffSchema>
export type StaffQueryInput = z.infer<typeof staffQuerySchema>
