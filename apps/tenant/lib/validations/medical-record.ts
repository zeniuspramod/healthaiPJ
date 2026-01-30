import { z } from "zod"

export const medicalRecordSchema = z.object({
    patientId: z.string().min(1, "Patient is required"),
    visitDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
        message: "Invalid date format",
    }),
    chiefComplaint: z.string().min(1, "Chief complaint is required"),
    diagnosis: z.string().min(1, "Diagnosis is required"),
    treatment: z.string().min(1, "Treatment plan is required"),
    notes: z.string().optional(),
    symptoms: z.array(z.string()).default([]),
    vitals: z.object({
        temperature: z.number().min(90).max(110).optional().nullable(),
        bloodPressure: z.string().regex(/^\d{2,3}\/\d{2,3}$/, "Invalid BP format (e.g., 120/80)").optional().nullable().or(z.literal("")),
        heartRate: z.number().min(30).max(250).optional().nullable(),
        respiratoryRate: z.number().min(8).max(60).optional().nullable(),
        oxygenSaturation: z.number().min(50).max(100).optional().nullable(),
        weight: z.number().min(0).max(1000).optional().nullable(),
        height: z.number().min(0).max(120).optional().nullable(),
    }).optional(),
    prescriptions: z.array(z.object({
        medication: z.string().min(1, "Medication name is required"),
        dosage: z.string().min(1, "Dosage is required"),
        frequency: z.string().min(1, "Frequency is required"),
        duration: z.string().min(1, "Duration is required"),
        instructions: z.string().optional(),
    })).default([]),
})

export type MedicalRecordFormValues = z.infer<typeof medicalRecordSchema>
