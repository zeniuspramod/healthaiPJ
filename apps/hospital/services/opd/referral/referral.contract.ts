/**
 * Referral Contract
 *
 * Zod schemas, TypeScript types, and validation helpers for the OPD Referral
 * domain. Uses the existing Referral Prisma model (referrals-triage.prisma)
 * with referralDirection="outgoing" for internal and external referrals.
 *
 * @module ReferralContract
 */

import { z } from "zod";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Maximum character length for referral reason text */
export const MAX_REASON_LENGTH = 1000;

/** Maximum character length for clinical summary text */
export const MAX_CLINICAL_SUMMARY_LENGTH = 2000;

/** Valid referral types: internal (inter-department) or external (other facility) */
export const REFERRAL_TYPES = ["internal", "external"] as const;

/** Valid urgency levels for referrals */
export const URGENCY_LEVELS = ["routine", "urgent", "emergency"] as const;

/** Valid referral statuses matching Referral.status field */
export const REFERRAL_STATUSES = [
  "pending",
  "accepted",
  "completed",
  "cancelled",
] as const;

/** Default number of items per page for referral list queries */
export const DEFAULT_PAGE_SIZE = 20;

/** Maximum number of items per page for referral list queries */
export const MAX_PAGE_SIZE = 100;

// =============================================================================
// REQUEST SCHEMAS
// =============================================================================

/**
 * Create referral request schema — creates a Referral record with
 * referralDirection="outgoing". Supports internal (department + specialty)
 * and external (facility + specialist) referrals.
 *
 * @schema
 *
 * @example
 * ```typescript
 * const referral = validateCreateReferral({
 *   appointmentId: 'apt_123',
 *   referralType: 'internal',
 *   referredToSpecialty: 'Cardiology',
 *   targetDepartmentId: 'dept_456',
 *   reason: 'Suspected cardiac arrhythmia',
 *   urgency: 'urgent',
 * })
 * ```
 */
export const createReferralSchema = z.object({
  appointmentId: z.string().min(1, "Appointment ID is required"),
  referralType: z.enum(REFERRAL_TYPES, {
    errorMap: () => ({ message: "Invalid referral type" }),
  }),
  referredToSpecialty: z.string().optional(),
  targetDepartmentId: z.string().optional(),
  referredToFacility: z.string().optional(),
  referredToDoctor: z.string().optional(),
  reason: z
    .string()
    .min(1, "Referral reason is required")
    .max(MAX_REASON_LENGTH),
  urgency: z.enum(URGENCY_LEVELS).default("routine"),
  clinicalSummary: z.string().max(MAX_CLINICAL_SUMMARY_LENGTH).optional(),
});

/** Inferred type for create referral request */
export type CreateReferral = z.infer<typeof createReferralSchema>;

/**
 * Referral list query schema — filters by status and provider with pagination.
 *
 * @schema
 *
 * @example
 * ```typescript
 * const query = validateQueryReferrals({ status: 'pending', page: 1 })
 * ```
 */
export const queryReferralsSchema = z.object({
  status: z
    .enum(REFERRAL_STATUSES, {
      errorMap: () => ({ message: "Invalid referral status" }),
    })
    .optional(),
  providerId: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_SIZE)
    .default(DEFAULT_PAGE_SIZE),
});

/** Inferred type for referral list query */
export type QueryReferrals = z.infer<typeof queryReferralsSchema>;

// =============================================================================
// RESPONSE SCHEMAS
// =============================================================================

/**
 * Single referral response schema with patient, provider, target, and status.
 *
 * @schema
 */
export const referralResponseSchema = z.object({
  id: z.string(),
  referralNumber: z.string(),
  appointmentId: z.string().nullable(),
  patientId: z.string(),
  patientName: z.string(),
  referralType: z.string(),
  referredToSpecialty: z.string().nullable(),
  referredToFacility: z.string().nullable(),
  referredToDoctor: z.string().nullable(),
  referredByDoctorId: z.string().nullable(),
  referralReason: z.string(),
  urgency: z.string(),
  clinicalSummary: z.string().nullable(),
  status: z.string(),
  referralDate: z.coerce.date(),
  createdAt: z.coerce.date(),
});

/** Inferred type for referral response */
export type ReferralResponse = z.infer<typeof referralResponseSchema>;

/** Paginated referral list response with pagination metadata. @schema */
export const referralListResponseSchema = z.object({
  items: z.array(referralResponseSchema),
  total: z.number(),
  page: z.number(),
  pageSize: z.number(),
});

/** Inferred type for referral list response */
export type ReferralListResponse = z.infer<typeof referralListResponseSchema>;

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

/**
 * Validates create referral input against the schema
 *
 * @param data - Raw input to validate
 * @returns Parsed and validated create referral request
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const referral = validateCreateReferral({
 *   appointmentId: 'apt_123',
 *   referralType: 'external',
 *   referredToFacility: 'City Heart Hospital',
 *   reason: 'Advanced cardiac evaluation',
 * })
 * ```
 */
export function validateCreateReferral(data: unknown): CreateReferral {
  return createReferralSchema.parse(data);
}

/**
 * Validates referral list query input against the schema
 *
 * @param data - Raw input to validate
 * @returns Parsed and validated referral query parameters
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const query = validateQueryReferrals({
 *   status: 'pending',
 *   page: 1,
 *   pageSize: 20,
 * })
 * ```
 */
export function validateQueryReferrals(data: unknown): QueryReferrals {
  return queryReferralsSchema.parse(data);
}
