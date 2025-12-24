import { z } from 'zod'

/**
 * Appointment validation schemas
 */

export const createAppointmentSchema = z.object({
    patientId: z.string().cuid('Invalid patient ID'),
    doctorId: z.string().cuid('Invalid doctor ID'),
    type: z.enum(['consultation', 'follow-up', 'procedure', 'surgery', 'telehealth', 'diagnostic']),
    appointmentDate: z.string().or(z.date()),
    duration: z.number().min(15).max(480).default(30),
    reasonForVisit: z.string().min(1, 'Reason for visit is required'),
    notes: z.string().optional(),
    labTestId: z.string().optional(),
    labPackageId: z.string().optional(),
})

export const updateAppointmentSchema = z.object({
    type: z.enum(['consultation', 'follow-up', 'procedure', 'surgery', 'telehealth']).optional(),
    status: z.enum(['scheduled', 'confirmed', 'in-progress', 'completed', 'cancelled', 'no-show']).optional(),
    appointmentDate: z.string().or(z.date()).optional(),
    duration: z.number().min(15).max(240).optional(),
    reasonForVisit: z.string().optional(),
    notes: z.string().optional(),
    cancellationNotes: z.string().optional(),
})

export const appointmentQuerySchema = z.object({
    patientId: z.string().cuid().optional(),
    doctorId: z.string().cuid().optional(),
    status: z.enum(['scheduled', 'confirmed', 'in-progress', 'completed', 'cancelled', 'no-show']).optional(),
    type: z.enum(['consultation', 'follow-up', 'procedure', 'surgery', 'telehealth']).optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
})

export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>
export type UpdateAppointmentInput = z.infer<typeof updateAppointmentSchema>
export type AppointmentQueryInput = z.infer<typeof appointmentQuerySchema>
