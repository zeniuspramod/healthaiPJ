/**
 * Walk-In Contract
 * Location: apps/hospital/services/opd/queue/walkin.contract.ts
 *
 * Zod schemas, TypeScript types, and validation helpers for the OPD Walk-In
 * Registration domain. Walk-in registration creates both an Appointment
 * (bookingSource="walk_in", status=CHECKED_IN) and a QueueToken with the
 * correct prefix and priority based on patient criteria.
 *
 * Priority Logic:
 * - Emergency complaint → "emergency" priority
 * - Senior citizen / pregnant / disabled → "urgent" priority with isPriority=true
 * - Otherwise → "normal" priority
 *
 * Schemas:
 * - registerWalkInSchema: Register a walk-in patient with triage-based priority
 *
 * @module WalkInContract
 */

import { z } from "zod";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Maximum character length for reason-for-visit text */
export const MAX_REASON_LENGTH = 500;

/**
 * Valid consultation types for walk-in registration
 *
 * @constant
 */
export const WALK_IN_CONSULTATION_TYPES = [
  "opd",
  "emergency",
  "teleconsult",
] as const;

// =============================================================================
// REQUEST SCHEMAS
// =============================================================================

/**
 * Walk-in patient registration request schema
 *
 * Registers a walk-in patient by creating an Appointment with
 * bookingSource="walk_in" and status=CHECKED_IN, then generates a
 * QueueToken with the appropriate prefix (OPD or EMR) and priority
 * based on patient criteria (emergency, senior citizen, pregnant,
 * disabled).
 *
 * Priority assignment:
 * - isEmergency=true → priority "emergency"
 * - isSeniorCitizen / isPregnant / isDisabled → priority "urgent", isPriority=true
 * - Otherwise → priority "normal"
 *
 * @schema
 *
 * @example
 * ```typescript
 * const walkIn = validateRegisterWalkIn({
 *   patientId: 'pat_123',
 *   providerId: 'doc_456',
 *   consultationType: 'opd',
 *   reasonForVisit: 'Fever and cough for 3 days',
 *   isEmergency: false,
 *   isSeniorCitizen: true,
 *   isPregnant: false,
 *   isDisabled: false,
 * })
 * ```
 */
export const registerWalkInSchema = z.object({
  /** Patient ID to register as walk-in */
  patientId: z.string().min(1, "Patient ID is required"),

  /** Type of consultation for the walk-in visit */
  consultationType: z
    .enum(WALK_IN_CONSULTATION_TYPES, {
      errorMap: () => ({ message: "Invalid consultation type" }),
    })
    .default("opd"),

  /** Target department for the walk-in (optional) */
  departmentId: z.string().optional(),

  /** Assigned provider/doctor for the walk-in */
  providerId: z.string().min(1, "Provider ID is required"),

  /** Brief reason for the walk-in visit */
  reasonForVisit: z.string().max(MAX_REASON_LENGTH).optional(),

  /** Whether the patient has an emergency complaint */
  isEmergency: z.boolean().default(false),

  /** Whether the patient is a senior citizen (age 60+) */
  isSeniorCitizen: z.boolean().default(false),

  /** Whether the patient is pregnant */
  isPregnant: z.boolean().default(false),

  /** Whether the patient has a disability */
  isDisabled: z.boolean().default(false),
});

/** Inferred type for walk-in registration request */
export type RegisterWalkIn = z.infer<typeof registerWalkInSchema>;

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

/**
 * Validates walk-in registration input against the schema
 *
 * @param data - Raw input to validate
 * @returns Parsed and validated walk-in registration request
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const walkIn = validateRegisterWalkIn({
 *   patientId: 'pat_123',
 *   providerId: 'doc_456',
 *   consultationType: 'emergency',
 *   isEmergency: true,
 * })
 * ```
 */
export function validateRegisterWalkIn(data: unknown): RegisterWalkIn {
  return registerWalkInSchema.parse(data);
}
