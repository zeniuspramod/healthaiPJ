/**
 * Case File Contract
 * Location: apps/hospital/services/appointments/case-file.contract.ts
 *
 * Zod schemas and types for case file (ConsultationNote) operations.
 * Case files are auto-generated when appointments are created and
 * pre-populated with patient demographics and social history.
 *
 * @module CaseFileContract
 */

import { z } from "zod";

// =============================================================================
// RESPONSE SCHEMA
// =============================================================================

/**
 * Case file response schema (maps from ConsultationNote)
 *
 * Returned when viewing or updating a case file. Includes pre-populated
 * patient data and clinical documentation sections.
 *
 * @schema
 */
export const caseFileResponseSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  appointmentId: z.string(),
  patientId: z.string(),
  providerId: z.string(),
  noteType: z.string(),
  chiefComplaint: z.string().nullable(),
  historyOfPresentIllness: z.string().nullable(),
  pastMedicalHistory: z.string().nullable(),
  familyHistory: z.string().nullable(),
  socialHistory: z.string().nullable(),
  allergies: z.string().nullable(),
  currentMedications: z.string().nullable(),
  generalExamination: z.string().nullable(),
  provisionalDiagnosis: z.string().nullable(),
  treatmentPlan: z.string().nullable(),
  prescriptions: z.string().nullable(),
  followUpAdvice: z.string().nullable(),
  isDraft: z.boolean(),
  isFinalized: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type CaseFileResponse = z.infer<typeof caseFileResponseSchema>;

// =============================================================================
// UPDATE SCHEMA
// =============================================================================

/**
 * Case file update request schema
 *
 * All fields optional — doctors update sections incrementally
 * during consultation.
 *
 * @schema
 */
export const updateCaseFileSchema = z.object({
  chiefComplaint: z.string().max(2000).optional(),
  historyOfPresentIllness: z.string().max(5000).optional(),
  pastMedicalHistory: z.string().max(5000).optional(),
  familyHistory: z.string().max(2000).optional(),
  socialHistory: z.string().max(2000).optional(),
  allergies: z.string().max(2000).optional(),
  currentMedications: z.string().max(2000).optional(),
  generalExamination: z.string().max(5000).optional(),
  systemicExamination: z.string().max(5000).optional(),
  provisionalDiagnosis: z.string().max(2000).optional(),
  finalDiagnosis: z.string().max(2000).optional(),
  treatmentPlan: z.string().max(5000).optional(),
  prescriptions: z.string().max(5000).optional(),
  procedures: z.string().max(2000).optional(),
  followUpAdvice: z.string().max(2000).optional(),
  dietaryAdvice: z.string().max(2000).optional(),
  lifestyleAdvice: z.string().max(2000).optional(),
  requiresFollowUp: z.boolean().optional(),
  followUpDate: z.coerce.date().optional(),
  followUpReason: z.string().max(500).optional(),
});

export type UpdateCaseFileRequest = z.infer<typeof updateCaseFileSchema>;

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

/**
 * Validates a case file update request
 *
 * @param data - Raw input to validate
 * @returns Parsed and validated case file update data
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const update = validateCaseFileUpdate({ chiefComplaint: 'Headache' })
 * ```
 */
export function validateCaseFileUpdate(data: unknown): UpdateCaseFileRequest {
  return updateCaseFileSchema.parse(data);
}
