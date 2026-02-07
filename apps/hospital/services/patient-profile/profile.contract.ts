/**
 * Patient Profile Aggregation Contract
 * Location: apps/hospital/services/patient-profile/profile.contract.ts
 *
 * Zod schemas and types for the 360-degree patient profile view.
 * Aggregates vitals, insurance, diagnoses, prescriptions, and
 * social history into a unified summary.
 *
 * @module ProfileContract
 */

import { z } from "zod";

// =============================================================================
// VITALS SCHEMAS
// =============================================================================

/** Range classification for vital sign values */
export const VITAL_RANGE = ["normal", "warning", "critical"] as const;

/**
 * Single vital sign reading with range classification
 * @schema
 */
export const vitalReadingSchema = z.object({
  id: z.string(),
  measuredAt: z.date(),
  temperature: z.number().nullable(),
  bloodPressureSystolic: z.number().nullable(),
  bloodPressureDiastolic: z.number().nullable(),
  heartRate: z.number().nullable(),
  oxygenSaturation: z.number().nullable(),
  weight: z.number().nullable(),
  height: z.number().nullable(),
  bmi: z.number().nullable(),
  isAbnormal: z.boolean(),
  alerts: z.array(z.string()),
});

export type VitalReading = z.infer<typeof vitalReadingSchema>;

/**
 * Vitals history response with trend data
 * @schema
 */
export const vitalsHistorySchema = z.object({
  data: z.array(vitalReadingSchema),
  total: z.number(),
});

export type VitalsHistoryResponse = z.infer<typeof vitalsHistorySchema>;

// =============================================================================
// INSURANCE SCHEMAS
// =============================================================================

/**
 * Insurance policy summary for profile view
 * @schema
 */
export const insurancePolicySummarySchema = z.object({
  id: z.string(),
  policyNumber: z.string(),
  policyName: z.string(),
  insuranceCompany: z.string(),
  policyType: z.string(),
  sumInsured: z.number(),
  sumAvailable: z.number(),
  policyStartDate: z.date(),
  policyEndDate: z.date(),
  isActive: z.boolean(),
  isExpiringSoon: z.boolean(),
  daysUntilExpiry: z.number().nullable(),
});

export type InsurancePolicySummary = z.infer<
  typeof insurancePolicySummarySchema
>;

// =============================================================================
// DIAGNOSIS & PRESCRIPTION SCHEMAS
// =============================================================================

/**
 * Recent diagnosis summary
 * @schema
 */
export const diagnosisSummarySchema = z.object({
  id: z.string(),
  diagnosisName: z.string(),
  icd10Code: z.string(),
  diagnosisType: z.string(),
  status: z.string(),
  diagnosedAt: z.date(),
});

export type DiagnosisSummary = z.infer<typeof diagnosisSummarySchema>;

/**
 * Recent prescription summary
 * @schema
 */
export const prescriptionSummarySchema = z.object({
  id: z.string(),
  medicationName: z.string(),
  dosage: z.string(),
  frequency: z.string(),
  duration: z.string(),
  status: z.string(),
  prescriptionDate: z.date(),
  providerName: z.string(),
});

export type PrescriptionSummary = z.infer<typeof prescriptionSummarySchema>;

// =============================================================================
// PROFILE SUMMARY SCHEMA
// =============================================================================

/**
 * 360-degree patient profile summary
 * @schema
 */
export const profileSummarySchema = z.object({
  latestVitals: vitalReadingSchema.nullable(),
  insurancePolicies: z.array(insurancePolicySummarySchema),
  recentDiagnoses: z.array(diagnosisSummarySchema),
  recentPrescriptions: z.array(prescriptionSummarySchema),
  socialHistoryRiskFactors: z.array(z.string()),
});

export type ProfileSummary = z.infer<typeof profileSummarySchema>;

// =============================================================================
// CONSTANTS
// =============================================================================

/** Default limit for recent items in profile summary */
export const DEFAULT_RECENT_LIMIT = 10;

/** Number of days before expiry to flag insurance as "expiring soon" */
export const EXPIRY_WARNING_DAYS = 30;

/** Default limit for vitals history */
export const DEFAULT_VITALS_HISTORY_LIMIT = 50;
