import { z } from 'zod'

/**
 * Patient validation schemas
 */

export const createPatientSchema = z.object({
    // Medical Record Number (optional - auto-generated if not provided)
    mrn: z.string().regex(/^[A-Z0-9]{3}-\d{6}$/, "Invalid MRN format. Expected: XXX-NNNNNN").optional(),

    // Personal Information
    firstName: z.string().min(2, "First name must be at least 2 characters"),
    lastName: z.string().min(2, "Last name must be at least 2 characters"),
    dateOfBirth: z.string().or(z.date()),
    gender: z.enum(["male", "female", "other"]),
    email: z.string().email("Invalid email address"),
    phone: z.string().regex(/^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/, "Invalid phone number format"),
    address: z.string().min(5, "Address must be at least 5 characters"),
    city: z.string().optional(),
    state: z.string().optional(),
    zipCode: z.string().optional(),
    country: z.string().optional(),

    // Emergency Contact
    emergencyContactName: z.string().min(2, "Contact name is required"),
    emergencyContactRelationship: z.string().min(2, "Relationship is required"),
    emergencyContactPhone: z.string().min(10, "Valid phone number is required"),

    // Medical & Insurance
    bloodType: z.string().optional(),
    allergies: z.array(z.string()).default([]),
    familyHistory: z.array(z.object({
        relative: z.string(),
        condition: z.string(),
        notes: z.string().optional()
    })).optional().default([]),

    insuranceProvider: z.string().optional(),
    insurancePolicyNumber: z.string().optional(),
    insuranceGroupNumber: z.string().optional(),

    // Nested relations
    conditions: z.array(z.object({
        name: z.string().min(1, "Condition name is required"),
        code: z.string().optional(),
        status: z.string().min(1, "Status is required"),
        diagnosedDate: z.string().or(z.date()).optional(),
        notes: z.string().optional()
    })).optional().default([]),

    insurancePolicies: z.array(z.object({
        provider: z.string().min(1, "Provider is required"),
        policyNumber: z.string().min(1, "Policy number is required"),
        groupNumber: z.string().optional(),
        planName: z.string().optional(),
        coverageType: z.string().optional(),
        startDate: z.string().or(z.date()).optional(),
        endDate: z.string().or(z.date()).optional(),
        isPrimary: z.boolean().default(false),
        status: z.string().default("active")
    })).optional().default([]),

    consents: z.array(z.object({
        type: z.string().min(1, "Type is required"),
        title: z.string().min(1, "Title is required"),
        description: z.string().optional(),
        status: z.string().default("granted"),
        grantedDate: z.string().or(z.date()).default(() => new Date())
    })).optional().default([]),

    documents: z.array(z.object({
        title: z.string().min(1, "Title is required"),
        type: z.string().min(1, "Type is required"),
        fileUrl: z.string().min(1, "File URL is required"),
        fileType: z.string().min(1, "File type is required"),
        size: z.number().min(0),
        description: z.string().optional()
    })).optional().default([]),

    // Next-Gen Profile Fields
    primaryLanguage: z.string().optional(),
    photoUrl: z.string().optional(),
    advanceDirectives: z.string().optional(),
    preferredCommunicationMethod: z.string().optional(),
    communicationChannel: z.string().optional(),

    lifestyle: z.object({
        dietaryHabits: z.string().optional(),
        exerciseFrequency: z.string().optional(),
        sleepDuration: z.string().optional(),
        smokingStatus: z.string().optional(),
        alcoholConsumption: z.string().optional(),
        stressLevel: z.string().optional(),
    }).optional(),

    socialDeterminants: z.object({
        housingStatus: z.string().optional(),
        financialStability: z.string().optional(),
        transportationAccess: z.string().optional(),
        foodSecurity: z.string().optional(),
        socialSupport: z.string().optional(),
        educationLevel: z.string().optional(),
    }).optional(),

    mentalHealthAssessments: z.array(z.object({
        assessmentDate: z.string().or(z.date()),
        type: z.string(),
        score: z.number(),
        interpretation: z.string().optional(),
        notes: z.string().optional(),
    })).optional().default([]),

    careGaps: z.array(z.object({
        title: z.string(),
        description: z.string().optional(),
        status: z.string(),
        dueDate: z.string().or(z.date()).optional(),
    })).optional().default([]),

    journeyStages: z.array(z.object({
        stage: z.string(),
        status: z.string(),
        startDate: z.string().or(z.date()),
        endDate: z.string().or(z.date()).optional(),
        description: z.string().optional(),
    })).optional().default([]),

    symptomLogs: z.array(z.object({
        symptom: z.string(),
        severity: z.number(),
        onset: z.string().or(z.date()),
        duration: z.string().optional(),
        triggers: z.string().optional(),
        notes: z.string().optional(),
    })).optional().default([]),

    reminders: z.array(z.object({
        title: z.string(),
        type: z.string(),
        dueDate: z.string().or(z.date()),
        status: z.string(),
    })).optional().default([]),
})

export const updatePatientSchema = createPatientSchema.partial()

export const patientQuerySchema = z.object({
    search: z.string().optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
    gender: z.enum(['male', 'female', 'other']).optional(),
    bloodType: z.string().optional(),
})

export type CreatePatientInput = z.infer<typeof createPatientSchema>
export type UpdatePatientInput = z.infer<typeof updatePatientSchema>
export type PatientQueryInput = z.infer<typeof patientQuerySchema>
