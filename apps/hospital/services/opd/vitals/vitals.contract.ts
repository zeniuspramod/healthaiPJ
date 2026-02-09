/**
 * Vitals Contract
 * Location: apps/hospital/services/opd/vitals/vitals.contract.ts
 *
 * Zod schemas, TypeScript types, and validation helpers for the OPD Vitals domain.
 * Uses existing Vital + Appointment Prisma models for vitals recording and triage.
 *
 * Schemas:
 * - recordVitalsSchema: Vitals recording request with validation ranges
 * - vitalsResponseSchema: Vitals response with alert flags and BMI
 * - triageResultSchema: Triage evaluation result from vitals assessment
 *
 * @module VitalsContract
 */

import { z } from "zod";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Supported temperature units */
export const TEMPERATURE_UNITS = ["C", "F"] as const;

/** Supported blood glucose measurement types */
export const BLOOD_GLUCOSE_TYPES = [
  "fasting",
  "random",
  "post_prandial",
] as const;

/** Triage priority levels produced by the triage engine */
export const TRIAGE_PRIORITIES = ["normal", "urgent", "emergency"] as const;

/** Alert severity levels for individual vital sign alerts */
export const ALERT_SEVERITIES = ["warning", "critical"] as const;

/** Default number of vitals history readings to return */
export const DEFAULT_VITALS_HISTORY_LIMIT = 5;

/** Maximum allowed notes length in characters */
export const MAX_NOTES_LENGTH = 500;

// =============================================================================
// VITALS RANGE CONSTANTS
// =============================================================================

/** Blood pressure systolic range (mmHg) */
export const BP_SYSTOLIC_MIN = 50;
export const BP_SYSTOLIC_MAX = 300;

/** Blood pressure diastolic range (mmHg) */
export const BP_DIASTOLIC_MIN = 30;
export const BP_DIASTOLIC_MAX = 200;

/** Temperature range (Fahrenheit) */
export const TEMPERATURE_MIN = 90;
export const TEMPERATURE_MAX = 110;

/** Heart rate range (bpm) */
export const HEART_RATE_MIN = 20;
export const HEART_RATE_MAX = 250;

/** Respiratory rate range (breaths/min) */
export const RESPIRATORY_RATE_MIN = 5;
export const RESPIRATORY_RATE_MAX = 60;

/** Oxygen saturation range (%) */
export const SPO2_MIN = 50;
export const SPO2_MAX = 100;

/** Weight range (kg) */
export const WEIGHT_MIN = 0.5;
export const WEIGHT_MAX = 500;

/** Height range (cm) */
export const HEIGHT_MIN = 20;
export const HEIGHT_MAX = 300;

/** Pain score range (0-10 NRS) */
export const PAIN_SCORE_MIN = 0;
export const PAIN_SCORE_MAX = 10;

/** Blood glucose range (mg/dL) */
export const BLOOD_GLUCOSE_MIN = 20;
export const BLOOD_GLUCOSE_MAX = 600;

// =============================================================================
// REQUEST SCHEMAS
// =============================================================================

/**
 * Vitals recording request schema
 *
 * Validates all vital sign fields with clinical range constraints.
 * Temperature is accepted in Fahrenheit (UI default) and converted
 * to Celsius before storage by the service layer.
 *
 * @schema
 */
export const recordVitalsSchema = z.object({
  patientId: z.string().min(1, "Patient ID is required"),
  appointmentId: z.string().min(1, "Appointment ID is required"),
  bloodPressureSystolic: z
    .number()
    .int()
    .min(BP_SYSTOLIC_MIN)
    .max(BP_SYSTOLIC_MAX)
    .optional(),
  bloodPressureDiastolic: z
    .number()
    .int()
    .min(BP_DIASTOLIC_MIN)
    .max(BP_DIASTOLIC_MAX)
    .optional(),
  temperature: z.number().min(TEMPERATURE_MIN).max(TEMPERATURE_MAX).optional(),
  temperatureUnit: z.enum(TEMPERATURE_UNITS).default("F"),
  heartRate: z
    .number()
    .int()
    .min(HEART_RATE_MIN)
    .max(HEART_RATE_MAX)
    .optional(),
  respiratoryRate: z
    .number()
    .int()
    .min(RESPIRATORY_RATE_MIN)
    .max(RESPIRATORY_RATE_MAX)
    .optional(),
  oxygenSaturation: z.number().min(SPO2_MIN).max(SPO2_MAX).optional(),
  weight: z.number().min(WEIGHT_MIN).max(WEIGHT_MAX).optional(),
  height: z.number().min(HEIGHT_MIN).max(HEIGHT_MAX).optional(),
  painScore: z
    .number()
    .int()
    .min(PAIN_SCORE_MIN)
    .max(PAIN_SCORE_MAX)
    .optional(),
  bloodGlucose: z
    .number()
    .min(BLOOD_GLUCOSE_MIN)
    .max(BLOOD_GLUCOSE_MAX)
    .optional(),
  bloodGlucoseType: z.enum(BLOOD_GLUCOSE_TYPES).optional(),
  notes: z.string().max(MAX_NOTES_LENGTH).optional(),
});

export type RecordVitals = z.infer<typeof recordVitalsSchema>;

// =============================================================================
// RESPONSE SCHEMAS
// =============================================================================

/**
 * Individual vital sign alert detail
 *
 * Describes a single abnormal vital with the threshold it violated
 * and the severity of the deviation.
 *
 * @schema
 */
export const vitalAlertSchema = z.object({
  vitalName: z.string(),
  value: z.number(),
  threshold: z.string(),
  severity: z.enum(ALERT_SEVERITIES),
});

export type VitalAlert = z.infer<typeof vitalAlertSchema>;

/**
 * Vitals response with computed BMI, triage flags, and alert details
 *
 * Returned after recording vitals and when fetching vitals history.
 * Includes all recorded vital fields plus computed isAbnormal and alertFlags.
 *
 * @schema
 */
export const vitalsResponseSchema = z.object({
  id: z.string(),
  patientId: z.string(),
  bloodPressureSystolic: z.number().int().nullable(),
  bloodPressureDiastolic: z.number().int().nullable(),
  temperature: z.number().nullable(),
  temperatureUnit: z.string(),
  heartRate: z.number().int().nullable(),
  respiratoryRate: z.number().int().nullable(),
  oxygenSaturation: z.number().nullable(),
  weight: z.number().nullable(),
  height: z.number().nullable(),
  bmi: z.number().nullable(),
  painScore: z.number().int().nullable(),
  bloodGlucose: z.number().nullable(),
  bloodGlucoseType: z.string().nullable(),
  notes: z.string().nullable(),
  isAbnormal: z.boolean(),
  alertFlags: z.array(z.string()),
  measuredAt: z.date(),
});

export type VitalsResponse = z.infer<typeof vitalsResponseSchema>;

/**
 * Triage result from vitals evaluation
 *
 * Produced by the triage engine after evaluating vital signs against
 * clinical thresholds. Contains the overall abnormality flag, alert flags,
 * recommended priority level, and detailed per-vital alerts.
 *
 * @schema
 */
export const triageResultSchema = z.object({
  isAbnormal: z.boolean(),
  alertFlags: z.array(z.string()),
  recommendedPriority: z.enum(TRIAGE_PRIORITIES),
  alerts: z.array(vitalAlertSchema),
});

export type TriageResult = z.infer<typeof triageResultSchema>;

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

/**
 * Validates vitals recording input against the schema
 *
 * @param data - Raw input to validate
 * @returns Parsed and validated vitals recording request
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const vitals = validateRecordVitals({
 *   patientId: 'p1',
 *   appointmentId: 'a1',
 *   bloodPressureSystolic: 120,
 *   bloodPressureDiastolic: 80,
 * })
 * ```
 */
export function validateRecordVitals(data: unknown): RecordVitals {
  return recordVitalsSchema.parse(data);
}
