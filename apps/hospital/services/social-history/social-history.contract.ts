/**
 * Social History Contract
 * Location: apps/hospital/services/social-history/social-history.contract.ts
 *
 * Defines Zod schemas and TypeScript types for the Social History domain.
 * Single source of truth for request/response shapes.
 * Supports structured enum values for lifestyle factors and social determinants.
 *
 * @module SocialHistoryContract
 */

import { z } from "zod";

// =============================================================================
// ENUM SCHEMAS
// =============================================================================

/** Smoking status enum values */
export const smokingStatusEnum = z.enum([
  "never",
  "former",
  "current",
  "unknown",
]);

/** Alcohol use frequency enum values */
export const alcoholUseEnum = z.enum([
  "never",
  "occasional",
  "moderate",
  "heavy",
  "unknown",
]);

/** Tobacco use status enum values */
export const tobaccoUseEnum = z.enum(["never", "former", "current", "unknown"]);

/** Substance use status enum values */
export const substanceUseEnum = z.enum([
  "none",
  "former",
  "current",
  "unknown",
]);

/** Diet type enum values */
export const dietTypeEnum = z.enum([
  "vegetarian",
  "non_vegetarian",
  "vegan",
  "eggetarian",
  "other",
]);

/** Exercise frequency enum values */
export const exerciseFrequencyEnum = z.enum([
  "sedentary",
  "light",
  "moderate",
  "active",
  "very_active",
]);

/** Sleep duration range enum values */
export const sleepDurationEnum = z.enum([
  "less_than_5h",
  "5_to_6h",
  "6_to_7h",
  "7_to_8h",
  "more_than_8h",
]);

/** Education level enum values */
export const educationLevelEnum = z.enum([
  "none",
  "primary",
  "secondary",
  "graduate",
  "postgraduate",
  "other",
]);

/** Housing status enum values */
export const housingStatusEnum = z.enum([
  "owned",
  "rented",
  "homeless",
  "assisted_living",
  "other",
]);

/** Financial stability enum values */
export const financialStabilityEnum = z.enum([
  "stable",
  "moderate",
  "unstable",
  "unknown",
]);

// =============================================================================
// UPSERT SCHEMA
// =============================================================================

/**
 * Social history upsert request schema
 *
 * Updates the current snapshot and creates a historical record.
 * All lifestyle fields are optional to support partial updates.
 * The `changeNote` field captures the reason for the update.
 *
 * @schema
 */
export const upsertSocialHistorySchema = z.object({
  smokingStatus: smokingStatusEnum.optional(),
  alcoholUse: alcoholUseEnum.optional(),
  tobaccoUse: tobaccoUseEnum.optional(),
  substanceUse: substanceUseEnum.optional(),
  dietType: dietTypeEnum.optional(),
  exerciseFrequency: exerciseFrequencyEnum.optional(),
  sleepDuration: sleepDurationEnum.optional(),
  occupation: z.string().max(100).trim().optional(),
  educationLevel: educationLevelEnum.optional(),
  housingStatus: housingStatusEnum.optional(),
  financialStability: financialStabilityEnum.optional(),
  socialNotes: z.string().trim().optional(),
  changeNote: z.string().max(500).trim().optional(),
});

// =============================================================================
// RESPONSE SCHEMAS
// =============================================================================

/**
 * Social history response schema (current snapshot)
 *
 * Includes computed `riskFactors` array derived from current values.
 *
 * @schema
 */
export const socialHistoryResponseSchema = z.object({
  id: z.string(),
  patientId: z.string(),
  smokingStatus: z.string().nullable(),
  alcoholUse: z.string().nullable(),
  tobaccoUse: z.string().nullable(),
  substanceUse: z.string().nullable(),
  dietType: z.string().nullable(),
  exerciseFrequency: z.string().nullable(),
  sleepDuration: z.string().nullable(),
  occupation: z.string().nullable(),
  educationLevel: z.string().nullable(),
  housingStatus: z.string().nullable(),
  financialStability: z.string().nullable(),
  socialNotes: z.string().nullable(),
  riskFactors: z.array(z.string()),
  updatedAt: z.coerce.date(),
});

/**
 * Social history record response schema (historical entry)
 *
 * Represents a point-in-time snapshot of social history with metadata
 * about who recorded it and why.
 *
 * @schema
 */
export const socialHistoryRecordResponseSchema = z.object({
  id: z.string(),
  patientId: z.string(),
  smokingStatus: z.string().nullable(),
  alcoholUse: z.string().nullable(),
  tobaccoUse: z.string().nullable(),
  substanceUse: z.string().nullable(),
  dietType: z.string().nullable(),
  exerciseFrequency: z.string().nullable(),
  sleepDuration: z.string().nullable(),
  occupation: z.string().nullable(),
  educationLevel: z.string().nullable(),
  housingStatus: z.string().nullable(),
  financialStability: z.string().nullable(),
  socialNotes: z.string().nullable(),
  recordedAt: z.coerce.date(),
  recordedBy: z.string(),
  changeNote: z.string().nullable(),
});

/**
 * Social history record list response schema
 *
 * @schema
 */
export const socialHistoryRecordListResponseSchema = z.object({
  data: z.array(socialHistoryRecordResponseSchema),
  total: z.number(),
});

// =============================================================================
// TYPE EXPORTS
// =============================================================================

export type UpsertSocialHistoryRequest = z.infer<
  typeof upsertSocialHistorySchema
>;
export type SocialHistoryResponse = z.infer<typeof socialHistoryResponseSchema>;
export type SocialHistoryRecordResponse = z.infer<
  typeof socialHistoryRecordResponseSchema
>;
export type SocialHistoryRecordListResponse = z.infer<
  typeof socialHistoryRecordListResponseSchema
>;

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

/**
 * Validates and parses social history upsert request data
 *
 * @param data - Raw input data to validate
 * @returns Parsed and validated upsert request
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const validated = validateUpsertSocialHistory(req.body)
 * ```
 */
export function validateUpsertSocialHistory(
  data: unknown,
): UpsertSocialHistoryRequest {
  return upsertSocialHistorySchema.parse(data);
}
