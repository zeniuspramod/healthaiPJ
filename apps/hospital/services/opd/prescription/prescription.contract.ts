/**
 * Prescription Contract
 * Location: apps/hospital/services/opd/prescription/prescription.contract.ts
 *
 * Zod schemas, TypeScript types, and validation helpers for the OPD Prescription domain.
 * Uses existing Prescription + Medication + DrugInteraction Prisma models for
 * prescription creation, drug search, interaction checking, and e-prescription generation.
 *
 * Schemas:
 * - createPrescriptionSchema: Create prescription with medications array
 * - drugSearchResultSchema: Drug search result with favorite flag
 * - interactionCheckResultSchema: Drug interaction check result
 * - ePrescriptionSchema: E-prescription document structure
 * - prescriptionResponseSchema: Single prescription record response
 *
 * @module PrescriptionContract
 */

import { z } from "zod";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Maximum character length for medication instructions */
export const MAX_INSTRUCTIONS_LENGTH = 500;

/** Maximum character length for substitution notes */
export const MAX_SUBSTITUTION_NOTES_LENGTH = 500;

/** Maximum character length for special instructions */
export const MAX_SPECIAL_INSTRUCTIONS_LENGTH = 500;

/** Maximum number of medications per prescription */
export const MAX_MEDICATIONS_PER_PRESCRIPTION = 30;

/** Maximum drug search results returned */
export const DRUG_SEARCH_LIMIT = 20;

/** Valid dosage forms matching Prescription.dosageForm field */
export const DOSAGE_FORMS = [
  "tablet",
  "capsule",
  "syrup",
  "injection",
  "cream",
  "ointment",
  "drops",
  "inhaler",
  "patch",
  "suppository",
  "other",
] as const;

/** Valid administration routes matching Prescription.route field */
export const ROUTES = [
  "oral",
  "iv",
  "im",
  "sc",
  "topical",
  "inhalation",
  "rectal",
  "sublingual",
  "other",
] as const;

/** Valid frequency codes for prescription frequency shortcuts */
export const FREQUENCY_CODES = [
  "OD",
  "BD",
  "TDS",
  "QID",
  "SOS",
  "HS",
  "STAT",
  "WEEKLY",
  "OTHER",
] as const;

/** India drug schedule classifications per Drugs and Cosmetics Act */
export const DRUG_SCHEDULES = ["H", "H1", "X", "GENERAL"] as const;

/** Drug interaction severity levels */
export const INTERACTION_SEVERITIES = [
  "low",
  "moderate",
  "high",
  "severe",
] as const;

/** Prescription status values */
export const PRESCRIPTION_STATUSES = [
  "active",
  "completed",
  "discontinued",
  "cancelled",
] as const;

// =============================================================================
// REQUEST SCHEMAS
// =============================================================================

/**
 * Single medication item within a prescription request
 *
 * Represents one medication line with dosage, frequency, route, duration,
 * quantity, and instructions. Maps to a single Prescription Prisma record.
 *
 * @schema
 */
export const medicationItemSchema = z.object({
  medicationName: z.string().min(1, "Medication name is required"),
  genericName: z.string().optional(),
  brandName: z.string().optional(),
  dosage: z.string().min(1, "Dosage is required"),
  dosageForm: z.enum(DOSAGE_FORMS, {
    errorMap: () => ({ message: "Invalid dosage form" }),
  }),
  route: z.enum(ROUTES, {
    errorMap: () => ({ message: "Invalid administration route" }),
  }),
  frequency: z.string().min(1, "Frequency is required"),
  frequencyCode: z.enum(FREQUENCY_CODES).optional(),
  duration: z.string().min(1, "Duration is required"),
  durationDays: z.number().int().positive().optional(),
  quantity: z.number().int().positive("Quantity must be positive"),
  quantityUnit: z.string().min(1, "Quantity unit is required"),
  instructions: z.string().max(MAX_INSTRUCTIONS_LENGTH),
  beforeFood: z.boolean().optional(),
  afterFood: z.boolean().optional(),
  substitutionAllowed: z.boolean().default(true),
});

export type MedicationItem = z.infer<typeof medicationItemSchema>;

/**
 * Create prescription request schema
 *
 * Creates one or more Prescription records linked to a patient's medical record.
 * Each medication in the array becomes a separate Prescription record.
 * Interaction checks and drug schedule validation are performed before creation.
 *
 * @schema
 */
export const createPrescriptionSchema = z.object({
  appointmentId: z.string().min(1, "Appointment ID is required"),
  patientId: z.string().min(1, "Patient ID is required"),
  medications: z
    .array(medicationItemSchema)
    .min(1, "At least one medication is required")
    .max(MAX_MEDICATIONS_PER_PRESCRIPTION),
});

export type CreatePrescription = z.infer<typeof createPrescriptionSchema>;

// =============================================================================
// RESPONSE SCHEMAS
// =============================================================================

/**
 * Drug search result schema
 *
 * Returned when a doctor searches for medications by name.
 * Includes default dosage/frequency/route/duration from the Medication model
 * and a favorite flag for provider-specific prioritization.
 *
 * @schema
 */
export const drugSearchResultSchema = z.object({
  id: z.string(),
  medicationName: z.string(),
  genericName: z.string().nullable(),
  brandName: z.string().nullable(),
  dosageForm: z.string(),
  defaultDosage: z.string().nullable(),
  defaultFrequency: z.string().nullable(),
  defaultRoute: z.string().nullable(),
  defaultDuration: z.string().nullable(),
  drugSchedule: z.enum(DRUG_SCHEDULES).nullable(),
  isFavorite: z.boolean(),
});

export type DrugSearchResult = z.infer<typeof drugSearchResultSchema>;

/**
 * Single drug interaction entry within an interaction check result
 *
 * @schema
 */
export const interactionEntrySchema = z.object({
  drug1: z.string(),
  drug2: z.string(),
  severity: z.enum(INTERACTION_SEVERITIES),
  description: z.string(),
});

export type InteractionEntry = z.infer<typeof interactionEntrySchema>;

/**
 * Drug interaction check result schema
 *
 * Returned after checking drug-drug interactions for a set of medications.
 * Contains a flag indicating whether any interactions were found and
 * an array of interaction details with severity levels.
 *
 * @schema
 */
export const interactionCheckResultSchema = z.object({
  hasInteractions: z.boolean(),
  interactions: z.array(interactionEntrySchema),
});

export type InteractionCheckResult = z.infer<
  typeof interactionCheckResultSchema
>;

/**
 * E-prescription medication entry for the generated document
 *
 * @schema
 */
export const ePrescriptionMedicationSchema = z.object({
  medicationName: z.string(),
  genericName: z.string().nullable(),
  dosage: z.string(),
  dosageForm: z.string(),
  route: z.string(),
  frequency: z.string(),
  duration: z.string(),
  quantity: z.number(),
  quantityUnit: z.string(),
  instructions: z.string(),
  drugSchedule: z.string().nullable(),
  substitutionAllowed: z.boolean(),
});

export type EPrescriptionMedication = z.infer<
  typeof ePrescriptionMedicationSchema
>;

/**
 * E-prescription document schema
 *
 * Structured document containing all data needed to render a printable
 * or shareable e-prescription. Includes patient details, provider details
 * with registration number, all medications with dosage instructions,
 * drug schedule warnings, and a digital signature placeholder.
 *
 * @schema
 */
export const ePrescriptionSchema = z.object({
  prescriptionDate: z.string(),
  prescriptionNumbers: z.array(z.string()),
  patient: z.object({
    id: z.string(),
    name: z.string().nullable(),
  }),
  provider: z.object({
    id: z.string(),
    name: z.string(),
    registrationNumber: z.string().nullable(),
    signature: z.string().nullable(),
  }),
  medications: z.array(ePrescriptionMedicationSchema),
  hasScheduledDrugs: z.boolean(),
  generatedAt: z.string(),
});

export type EPrescription = z.infer<typeof ePrescriptionSchema>;

/**
 * Single prescription record response schema
 *
 * Returned when a prescription is created or queried.
 * Maps directly to the Prescription Prisma model fields.
 *
 * @schema
 */
export const prescriptionResponseSchema = z.object({
  id: z.string(),
  prescriptionNumber: z.string(),
  medicationName: z.string(),
  genericName: z.string().nullable(),
  brandName: z.string().nullable(),
  dosage: z.string(),
  dosageForm: z.string(),
  route: z.string(),
  frequency: z.string(),
  frequencyCode: z.string().nullable(),
  duration: z.string(),
  durationDays: z.number().nullable(),
  quantity: z.number(),
  quantityUnit: z.string(),
  instructions: z.string(),
  beforeFood: z.boolean().nullable(),
  afterFood: z.boolean().nullable(),
  drugSchedule: z.string().nullable(),
  hasInteractions: z.boolean(),
  interactionSeverity: z.string().nullable(),
  substitutionAllowed: z.boolean(),
  status: z.string(),
  createdAt: z.date(),
});

export type PrescriptionResponse = z.infer<typeof prescriptionResponseSchema>;

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

/**
 * Validates create prescription input against the schema
 *
 * @param data - Raw input to validate
 * @returns Parsed and validated create prescription request
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const prescription = validateCreatePrescription({
 *   appointmentId: 'apt_123',
 *   patientId: 'pat_456',
 *   medications: [{ medicationName: 'Paracetamol', dosage: '500mg', ... }],
 * })
 * ```
 */
export function validateCreatePrescription(data: unknown): CreatePrescription {
  return createPrescriptionSchema.parse(data);
}
