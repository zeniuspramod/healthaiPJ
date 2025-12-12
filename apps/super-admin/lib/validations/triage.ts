import * as z from "zod"

export const triageAssessmentSchema = z.object({
    patientId: z.string().min(1, "Patient is required"),
    chiefComplaint: z.string().min(1, "Chief complaint is required"),
    triageLevel: z.string().min(1, "Triage level is required"),
    painLevel: z.string().min(1, "Pain level is required"),
    consciousLevel: z.string().min(1, "Conscious level is required"),
    temperature: z.string().optional(),
    bloodPressure: z.string().optional(),
    heartRate: z.string().optional(),
    respiratoryRate: z.string().optional(),
    oxygenSaturation: z.string().optional(),
    notes: z.string().optional(),
})

export type TriageAssessmentFormValues = z.infer<typeof triageAssessmentSchema>
