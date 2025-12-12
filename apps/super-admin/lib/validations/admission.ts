import * as z from "zod"

export const createAdmissionSchema = z.object({
    patientId: z.string().min(1, "Patient is required"),
    doctorId: z.string().min(1, "Doctor is required"),
    admissionDate: z.date({
        required_error: "Admission date is required",
    }),
    admissionType: z.enum(["emergency", "planned", "transfer"], {
        required_error: "Admission type is required",
    }),
    diagnosis: z.string().min(1, "Diagnosis is required"),
    treatmentPlan: z.string().optional(),
    notes: z.string().optional(),
    symptoms: z.array(z.string()).optional(),
    estimatedDischargeDate: z.date().optional(),
    bedId: z.string().optional(),
})

export type CreateAdmissionInput = z.infer<typeof createAdmissionSchema>

export const updateAdmissionSchema = z.object({
    status: z.enum(["admitted", "in-treatment", "discharged", "transferred"]).optional(),
    diagnosis: z.string().optional(),
    treatmentPlan: z.string().optional(),
    notes: z.string().optional(),
    symptoms: z.array(z.string()).optional(),
    estimatedDischargeDate: z.date().optional(),
})

export type UpdateAdmissionInput = z.infer<typeof updateAdmissionSchema>

export const transferPatientSchema = z.object({
    targetBedId: z.string().min(1, "Target bed is required"),
    transferReason: z.string().min(1, "Transfer reason is required"),
    transferDate: z.date().optional(),
})

export type TransferPatientInput = z.infer<typeof transferPatientSchema>

export const dischargePatientSchema = z.object({
    dischargeDate: z.date({
        required_error: "Discharge date is required",
    }),
    dischargeSummary: z.string().min(1, "Discharge summary is required"),
    dischargeInstructions: z.string().optional(),
})

export type DischargePatientInput = z.infer<typeof dischargePatientSchema>
