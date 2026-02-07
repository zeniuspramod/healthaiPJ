/**
 * Consultation Contract
 * Location: apps/hospital/services/opd/consultation/consultation.contract.ts
 *
 * Zod schemas, TypeScript types, and validation helpers for the OPD Consultation domain.
 * Uses existing ConsultationNote + Diagnosis Prisma models for SOAP-based consultation
 * documentation, diagnosis recording, consultation finalization, and IPD admission handoff.
 *
 * Schemas:
 * - updateConsultationSchema: Auto-save draft with SOAP fields (incremental save)
 * - addDiagnosisSchema: Add diagnosis with ICD-10 code, type, and severity
 * - finalizeConsultationSchema: Finalize a consultation by appointment ID
 * - icd10SearchResultSchema: ICD-10 search result with favorite flag
 * - initiateAdmissionSchema: OPD-to-IPD admission request
 * - consultationResponseSchema: Full consultation note response
 * - diagnosisResponseSchema: Single diagnosis response
 *
 * @module ConsultationContract
 */

import { z } from "zod";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Maximum character length for chief complaint field */
export const MAX_CHIEF_COMPLAINT_LENGTH = 2000;

/** Maximum character length for long-form clinical text fields (HPI, examination, SOAP) */
export const MAX_CLINICAL_TEXT_LENGTH = 5000;

/** Maximum character length for diagnosis-related text fields */
export const MAX_DIAGNOSIS_TEXT_LENGTH = 2000;

/** Maximum character length for diagnosis notes */
export const MAX_DIAGNOSIS_NOTES_LENGTH = 1000;

/** Maximum character length for admission reason */
export const MAX_ADMISSION_REASON_LENGTH = 1000;

/** Valid diagnosis types matching Diagnosis.diagnosisType field */
export const DIAGNOSIS_TYPES = [
  "primary",
  "secondary",
  "differential",
  "provisional",
  "confirmed",
] as const;

/** Valid diagnosis severity levels matching Diagnosis.severity field */
export const DIAGNOSIS_SEVERITIES = [
  "mild",
  "moderate",
  "severe",
  "critical",
] as const;

/** Valid bed types for IPD admission requests */
export const BED_TYPES = [
  "general",
  "semi_private",
  "private",
  "icu",
  "nicu",
] as const;

// =============================================================================
// REQUEST SCHEMAS
// =============================================================================

/**
 * Update consultation note schema (auto-save draft)
 *
 * Supports incremental saving of SOAP fields and clinical documentation.
 * All fields are optional to allow partial updates — only the fields
 * included in the request are updated, preserving unchanged fields.
 *
 * Maps to ConsultationNote Prisma model fields:
 * - subjective → historyOfPresentIllness
 * - objective → generalExamination
 * - assessment → provisionalDiagnosis
 * - plan → treatmentPlan
 *
 * @schema
 */
export const updateConsultationSchema = z.object({
  chiefComplaint: z.string().max(MAX_CHIEF_COMPLAINT_LENGTH).optional(),
  historyOfPresentIllness: z.string().max(MAX_CLINICAL_TEXT_LENGTH).optional(),
  generalExamination: z.string().max(MAX_CLINICAL_TEXT_LENGTH).optional(),
  systemicExamination: z.string().max(MAX_CLINICAL_TEXT_LENGTH).optional(),
  provisionalDiagnosis: z.string().max(MAX_DIAGNOSIS_TEXT_LENGTH).optional(),
  finalDiagnosis: z.string().max(MAX_DIAGNOSIS_TEXT_LENGTH).optional(),
  treatmentPlan: z.string().max(MAX_CLINICAL_TEXT_LENGTH).optional(),
  investigationsOrdered: z.string().max(MAX_CLINICAL_TEXT_LENGTH).optional(),
  followUpAdvice: z.string().max(MAX_DIAGNOSIS_TEXT_LENGTH).optional(),
  dietaryAdvice: z.string().max(MAX_DIAGNOSIS_TEXT_LENGTH).optional(),
  lifestyleAdvice: z.string().max(MAX_DIAGNOSIS_TEXT_LENGTH).optional(),
  subjective: z.string().max(MAX_CLINICAL_TEXT_LENGTH).optional(),
  objective: z.string().max(MAX_CLINICAL_TEXT_LENGTH).optional(),
  assessment: z.string().max(MAX_CLINICAL_TEXT_LENGTH).optional(),
  plan: z.string().max(MAX_CLINICAL_TEXT_LENGTH).optional(),
});

export type UpdateConsultation = z.infer<typeof updateConsultationSchema>;

/**
 * Add diagnosis request schema
 *
 * Creates a Diagnosis record linked to the patient and medical record
 * with the selected ICD-10 code, diagnosis type, and optional severity.
 *
 * @schema
 */
export const addDiagnosisSchema = z.object({
  icd10Code: z.string().min(1, "ICD-10 code is required"),
  diagnosisName: z.string().min(1, "Diagnosis name is required"),
  diagnosisType: z.enum(DIAGNOSIS_TYPES, {
    errorMap: () => ({ message: "Invalid diagnosis type" }),
  }),
  severity: z.enum(DIAGNOSIS_SEVERITIES).optional(),
  notes: z.string().max(MAX_DIAGNOSIS_NOTES_LENGTH).optional(),
});

export type AddDiagnosis = z.infer<typeof addDiagnosisSchema>;

/**
 * Finalize consultation request schema
 *
 * Marks a consultation as finalized, updating the ConsultationNote,
 * Appointment status, and QueueToken status atomically.
 * Requires a non-empty chief complaint and at least one diagnosis.
 *
 * @schema
 */
export const finalizeConsultationSchema = z.object({
  appointmentId: z.string().min(1, "Appointment ID is required"),
});

export type FinalizeConsultation = z.infer<typeof finalizeConsultationSchema>;

/**
 * Initiate IPD admission request schema
 *
 * Creates an admission request pre-populated with clinical context
 * from the active OPD consultation. Only ward preference and bed type
 * are required from the doctor — all other data is auto-carried.
 *
 * @schema
 */
export const initiateAdmissionSchema = z.object({
  wardPreference: z.string().optional(),
  bedType: z.enum(BED_TYPES).optional(),
  admissionReason: z.string().max(MAX_ADMISSION_REASON_LENGTH).optional(),
});

export type InitiateAdmission = z.infer<typeof initiateAdmissionSchema>;

// =============================================================================
// RESPONSE SCHEMAS
// =============================================================================

/**
 * ICD-10 search result schema
 *
 * Returned when a doctor searches for diagnoses by code or name.
 * Includes a favorite flag indicating whether the result is in
 * the provider's frequently used diagnoses list.
 *
 * @schema
 */
export const icd10SearchResultSchema = z.object({
  code: z.string(),
  name: z.string(),
  category: z.string().nullable(),
  chapter: z.string().nullable(),
  isFavorite: z.boolean(),
});

export type Icd10SearchResult = z.infer<typeof icd10SearchResultSchema>;

/**
 * Single diagnosis response schema
 *
 * Returned when a diagnosis is added or when listing diagnoses
 * for a consultation. Includes the full diagnosis record details.
 *
 * @schema
 */
export const diagnosisResponseSchema = z.object({
  id: z.string(),
  icd10Code: z.string(),
  diagnosisName: z.string(),
  diagnosisType: z.string(),
  severity: z.string().nullable(),
  notes: z.string().nullable(),
  createdAt: z.date(),
});

export type DiagnosisResponse = z.infer<typeof diagnosisResponseSchema>;

/**
 * Full consultation note response schema
 *
 * Returned when loading or updating a consultation. Includes all SOAP
 * fields, vitals summary, linked diagnoses, finalization status, and
 * timestamps for the consultation lifecycle.
 *
 * @schema
 */
export const consultationResponseSchema = z.object({
  id: z.string(),
  appointmentId: z.string(),
  patientId: z.string(),
  providerId: z.string(),
  chiefComplaint: z.string().nullable(),
  historyOfPresentIllness: z.string().nullable(),
  generalExamination: z.string().nullable(),
  systemicExamination: z.string().nullable(),
  provisionalDiagnosis: z.string().nullable(),
  finalDiagnosis: z.string().nullable(),
  treatmentPlan: z.string().nullable(),
  investigationsOrdered: z.string().nullable(),
  followUpAdvice: z.string().nullable(),
  dietaryAdvice: z.string().nullable(),
  lifestyleAdvice: z.string().nullable(),
  subjective: z.string().nullable(),
  objective: z.string().nullable(),
  assessment: z.string().nullable(),
  plan: z.string().nullable(),
  vitals: z.record(z.unknown()).nullable(),
  diagnoses: z.array(diagnosisResponseSchema),
  isFinalized: z.boolean(),
  finalizedAt: z.date().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type ConsultationResponse = z.infer<typeof consultationResponseSchema>;

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

/**
 * Validates consultation update input against the schema
 *
 * @param data - Raw input to validate
 * @returns Parsed and validated consultation update request
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const update = validateUpdateConsultation({
 *   chiefComplaint: 'Fever for 3 days',
 *   subjective: 'Patient reports high fever with chills',
 * })
 * ```
 */
export function validateUpdateConsultation(data: unknown): UpdateConsultation {
  return updateConsultationSchema.parse(data);
}

/**
 * Validates add diagnosis input against the schema
 *
 * @param data - Raw input to validate
 * @returns Parsed and validated add diagnosis request
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const diagnosis = validateAddDiagnosis({
 *   icd10Code: 'E11.9',
 *   diagnosisName: 'Type 2 diabetes mellitus',
 *   diagnosisType: 'primary',
 *   severity: 'moderate',
 * })
 * ```
 */
export function validateAddDiagnosis(data: unknown): AddDiagnosis {
  return addDiagnosisSchema.parse(data);
}

/**
 * Validates finalize consultation input against the schema
 *
 * @param data - Raw input to validate
 * @returns Parsed and validated finalize consultation request
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const req = validateFinalizeConsultation({ appointmentId: 'apt_123' })
 * ```
 */
export function validateFinalizeConsultation(
  data: unknown,
): FinalizeConsultation {
  return finalizeConsultationSchema.parse(data);
}

/**
 * Validates initiate admission input against the schema
 *
 * @param data - Raw input to validate
 * @returns Parsed and validated initiate admission request
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const admission = validateInitiateAdmission({
 *   bedType: 'semi_private',
 *   admissionReason: 'Uncontrolled blood sugar requiring IV insulin',
 * })
 * ```
 */
export function validateInitiateAdmission(data: unknown): InitiateAdmission {
  return initiateAdmissionSchema.parse(data);
}
