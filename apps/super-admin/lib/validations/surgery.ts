import { z } from "zod"

export const createSurgerySchema = z.object({
    patientId: z.string().min(1, "Patient ID is required"),
    surgeonId: z.string().min(1, "Surgeon ID is required"),
    operationTheaterId: z.string().optional(),
    surgeryType: z.string().min(1, "Surgery type is required"),
    procedure: z.string().min(1, "Procedure is required"),
    scheduledDate: z.string().or(z.date()),
    status: z.enum(["scheduled", "in-progress", "completed", "cancelled"]).default("scheduled"),
    priority: z.enum(["routine", "urgent", "emergency"]),
    estimatedDuration: z.number().min(1, "Estimated duration is required"),
    anesthesiaType: z.string().optional(),
    preOpNotes: z.string().optional(),
    teamMembers: z.array(z.object({
        userId: z.string(),
        role: z.string(),
    })).optional(),
})

export const updateSurgerySchema = z.object({
    operationTheaterId: z.string().optional().nullable(),
    scheduledDate: z.string().or(z.date()).optional(),
    startTime: z.string().or(z.date()).optional().nullable(),
    endTime: z.string().or(z.date()).optional().nullable(),
    status: z.enum(["scheduled", "in-progress", "completed", "cancelled"]).optional(),
    priority: z.enum(["routine", "urgent", "emergency"]).optional(),
    estimatedDuration: z.number().optional(),
    actualDuration: z.number().optional().nullable(),
    anesthesiaType: z.string().optional().nullable(),
    preOpNotes: z.string().optional().nullable(),
    postOpNotes: z.string().optional().nullable(),
    complications: z.string().optional().nullable(),
})

export const addTeamMemberSchema = z.object({
    userId: z.string().min(1, "User ID is required"),
    role: z.enum(["anesthesiologist", "nurse", "assistant", "technician"]),
})

export type CreateSurgeryInput = z.infer<typeof createSurgerySchema>
export type UpdateSurgeryInput = z.infer<typeof updateSurgerySchema>
export type AddTeamMemberInput = z.infer<typeof addTeamMemberSchema>
