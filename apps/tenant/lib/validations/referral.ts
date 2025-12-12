import { z } from "zod"

export const createReferralSchema = z.object({
    patientId: z.string().min(1, "Patient ID is required"),
    specialistId: z.string().optional().nullable(),
    priority: z.enum(["routine", "urgent", "emergency"]),
    reason: z.string().min(10, "Reason must be at least 10 characters"),
    referralType: z.enum(["internal", "external", "specialist"]),
    appointmentDate: z.string().or(z.date()).optional().nullable(),
    clinicalNotes: z.string().optional().nullable(),
})

export const updateReferralSchema = z.object({
    status: z.enum(["pending", "accepted", "rejected", "completed"]).optional(),
    specialistId: z.string().optional().nullable(),
    appointmentDate: z.string().or(z.date()).optional().nullable(),
    responseNotes: z.string().optional().nullable(),
    clinicalNotes: z.string().optional().nullable(),
})

export type CreateReferralInput = z.infer<typeof createReferralSchema>
export type UpdateReferralInput = z.infer<typeof updateReferralSchema>
