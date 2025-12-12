import { z } from 'zod'

/**
 * Patient validation schemas for Patient Portal
 */

export const updatePatientProfileSchema = z.object({
    // Personal Information (limited fields patients can update)
    phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number format").optional(),
    address: z.string().min(5, "Address must be at least 5 characters").optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    zipCode: z.string().optional(),
    
    // Emergency Contact
    emergencyContactName: z.string().min(2, "Contact name is required").optional(),
    emergencyContactRelationship: z.string().min(2, "Relationship is required").optional(),
    emergencyContactPhone: z.string().min(10, "Valid phone number is required").optional(),

    // Communication Preferences
    primaryLanguage: z.string().optional(),
    preferredCommunicationMethod: z.enum(["email", "sms", "phone", "in-app"]).optional(),
    
    // Insurance (patients can update their insurance info)
    insuranceProvider: z.string().optional(),
    insurancePolicyNumber: z.string().optional(),
    insuranceGroupNumber: z.string().optional(),
})

export const patientMessageSchema = z.object({
    recipientId: z.string().cuid('Invalid recipient ID'),
    subject: z.string().min(1, "Subject is required").max(200, "Subject too long"),
    content: z.string().min(1, "Message content is required").max(2000, "Message too long"),
})

export const scheduleAppointmentSchema = z.object({
    doctorId: z.string().cuid('Invalid doctor ID'),
    scheduledDate: z.string().or(z.date()),
    duration: z.number().min(15).max(120).default(30),
    reason: z.string().min(1, 'Reason for visit is required').max(500, "Reason too long"),
    type: z.enum(['in-person', 'telehealth', 'follow-up']).default('in-person'),
    symptoms: z.array(z.string()).optional(),
    notes: z.string().max(1000, "Notes too long").optional(),
})

export const cancelAppointmentSchema = z.object({
    reason: z.string().min(1, "Cancellation reason is required").max(500, "Reason too long"),
})

export const rescheduleAppointmentSchema = z.object({
    newDate: z.string().or(z.date()),
    reason: z.string().max(500, "Reason too long").optional(),
})

export type UpdatePatientProfileInput = z.infer<typeof updatePatientProfileSchema>
export type PatientMessageInput = z.infer<typeof patientMessageSchema>
export type ScheduleAppointmentInput = z.infer<typeof scheduleAppointmentSchema>
export type CancelAppointmentInput = z.infer<typeof cancelAppointmentSchema>
export type RescheduleAppointmentInput = z.infer<typeof rescheduleAppointmentSchema>