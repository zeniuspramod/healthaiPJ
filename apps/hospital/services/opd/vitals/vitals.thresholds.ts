/**
 * Vitals Thresholds
 * Location: apps/hospital/services/opd/vitals/vitals.thresholds.ts
 *
 * Configurable clinical thresholds for triage evaluation and two pure functions:
 * - evaluateVitals: evaluates vital signs against thresholds to produce a TriageResult
 * - calculateBmi: computes BMI from weight (kg) and height (cm)
 *
 * All thresholds are in Fahrenheit for temperature (matching the UI input).
 * The service layer converts to Celsius before storage.
 *
 * @module VitalsThresholds
 */

import type { RecordVitals, TriageResult, VitalAlert } from "./vitals.contract";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Centimeters-to-meters divisor for BMI calculation */
const CM_TO_M_DIVISOR = 100;

/** BMI rounding precision (1 decimal place) */
const BMI_DECIMAL_PLACES = 1;

// =============================================================================
// THRESHOLD TYPES
// =============================================================================

/**
 * Threshold range for a vital sign with low, high, and critical boundaries
 *
 * - Values below `low` trigger a warning alert
 * - Values above `high` trigger a warning alert
 * - Values below `criticalLow` (if defined) or above `critical` trigger a critical alert
 */
interface VitalThreshold {
  /** Lower bound of normal range */
  low: number;
  /** Upper bound of normal range (optional for vitals like SpO2 where only low matters) */
  high?: number;
  /** Critical threshold — values beyond this are critical severity */
  critical: number;
}

// =============================================================================
// DEFAULT THRESHOLDS (Fahrenheit for temperature)
// =============================================================================

/**
 * Default clinical thresholds for triage evaluation
 *
 * These thresholds define normal ranges and critical boundaries for each vital sign.
 * Temperature thresholds are in Fahrenheit to match the UI input format.
 *
 * @example
 * ```typescript
 * // BP systolic: normal 90-140, critical above 180
 * DEFAULT_THRESHOLDS.bloodPressureSystolic // { low: 90, high: 140, critical: 180 }
 * ```
 */
export const DEFAULT_THRESHOLDS: Record<string, VitalThreshold> = {
  bloodPressureSystolic: { low: 90, high: 140, critical: 180 },
  bloodPressureDiastolic: { low: 60, high: 90, critical: 120 },
  heartRate: { low: 60, high: 100, critical: 150 },
  temperature: { low: 96.0, high: 100.4, critical: 103.0 },
  oxygenSaturation: { low: 95, critical: 90 },
  respiratoryRate: { low: 12, high: 20, critical: 30 },
} as const;

// =============================================================================
// ALERT FLAG NAMES
// =============================================================================

/** Maps vital name + direction to a human-readable alert flag */
const ALERT_FLAG_MAP: Record<string, Record<string, string>> = {
  bloodPressureSystolic: { low: "hypotension", high: "hypertension" },
  bloodPressureDiastolic: {
    low: "hypotension_diastolic",
    high: "hypertension_diastolic",
  },
  heartRate: { low: "bradycardia", high: "tachycardia" },
  temperature: { low: "hypothermia", high: "fever" },
  oxygenSaturation: { low: "low_spo2" },
  respiratoryRate: { low: "bradypnea", high: "tachypnea" },
} as const;

// =============================================================================
// PURE FUNCTIONS
// =============================================================================

/**
 * Evaluates a single vital sign against its threshold
 *
 * @param vitalName - Name of the vital sign (must match a key in DEFAULT_THRESHOLDS)
 * @param value - Measured value
 * @param threshold - Threshold configuration for this vital
 * @returns VitalAlert if abnormal, or null if within normal range
 */
function evaluateSingleVital(
  vitalName: string,
  value: number,
  threshold: VitalThreshold,
): VitalAlert | null {
  const flags = ALERT_FLAG_MAP[vitalName];
  if (!flags) return null;

  if (value < threshold.critical && vitalName === "oxygenSaturation") {
    return buildAlert(
      vitalName,
      value,
      `below critical (${threshold.critical})`,
      "critical",
      flags.low,
    );
  }

  if (value < threshold.low) {
    const severity = determineLowSeverity(value, threshold);
    const flagName = flags.low;
    if (!flagName) return null;
    return buildAlert(
      vitalName,
      value,
      `below ${threshold.low}`,
      severity,
      flagName,
    );
  }

  if (threshold.high !== undefined && value > threshold.high) {
    const severity = value >= threshold.critical ? "critical" : "warning";
    const flagName = flags.high;
    if (!flagName) return null;
    return buildAlert(
      vitalName,
      value,
      `above ${threshold.high}`,
      severity,
      flagName,
    );
  }

  return null;
}

/**
 * Determines severity for a low vital value
 *
 * For SpO2, values below the critical threshold are critical.
 * For other vitals, low values are always warnings (no critical-low defined).
 *
 * @param value - Measured value
 * @param threshold - Threshold configuration
 * @returns Alert severity level
 */
function determineLowSeverity(
  value: number,
  threshold: VitalThreshold,
): "warning" | "critical" {
  // For vitals without a high threshold (like SpO2), critical is the lower bound
  if (threshold.high === undefined && value < threshold.critical) {
    return "critical";
  }
  return "warning";
}

/**
 * Builds a VitalAlert object
 *
 * @param vitalName - Name of the vital sign
 * @param value - Measured value
 * @param threshold - Human-readable threshold description
 * @param severity - Alert severity
 * @param _flagName - Alert flag name (used for alertFlags array)
 * @returns Constructed VitalAlert
 */
function buildAlert(
  vitalName: string,
  value: number,
  threshold: string,
  severity: "warning" | "critical",
  _flagName: string,
): VitalAlert {
  return { vitalName, value, threshold, severity };
}

/**
 * Determines the recommended triage priority from alert severities
 *
 * - Any critical alert → "emergency"
 * - Any warning alert → "urgent"
 * - No alerts → "normal"
 *
 * @param alerts - Array of vital alerts
 * @returns Recommended triage priority
 */
function determineRecommendedPriority(
  alerts: VitalAlert[],
): "normal" | "urgent" | "emergency" {
  if (alerts.length === 0) return "normal";

  const hasCritical = alerts.some((a) => a.severity === "critical");
  return hasCritical ? "emergency" : "urgent";
}

/**
 * Extracts the vital sign values to evaluate from the input data
 *
 * @param vitals - Recorded vitals input
 * @returns Array of [vitalName, value] pairs for evaluation
 */
function extractEvaluableVitals(vitals: RecordVitals): Array<[string, number]> {
  const pairs: Array<[string, number]> = [];

  if (vitals.bloodPressureSystolic !== undefined) {
    pairs.push(["bloodPressureSystolic", vitals.bloodPressureSystolic]);
  }
  if (vitals.bloodPressureDiastolic !== undefined) {
    pairs.push(["bloodPressureDiastolic", vitals.bloodPressureDiastolic]);
  }
  if (vitals.heartRate !== undefined) {
    pairs.push(["heartRate", vitals.heartRate]);
  }
  if (vitals.temperature !== undefined) {
    pairs.push(["temperature", vitals.temperature]);
  }
  if (vitals.oxygenSaturation !== undefined) {
    pairs.push(["oxygenSaturation", vitals.oxygenSaturation]);
  }
  if (vitals.respiratoryRate !== undefined) {
    pairs.push(["respiratoryRate", vitals.respiratoryRate]);
  }

  return pairs;
}

/**
 * Evaluates all recorded vital signs against clinical thresholds
 *
 * Pure function — no side effects, no database access.
 * Produces a TriageResult with abnormality flags, alert details,
 * and a recommended priority level.
 *
 * @param vitals - Recorded vitals input (temperature expected in Fahrenheit)
 * @returns Triage result with alerts and recommended priority
 *
 * @example
 * ```typescript
 * const result = evaluateVitals({
 *   patientId: 'p1',
 *   appointmentId: 'a1',
 *   bloodPressureSystolic: 185,
 *   heartRate: 72,
 *   oxygenSaturation: 88,
 * })
 * // result.isAbnormal === true
 * // result.alertFlags === ['hypertension', 'low_spo2']
 * // result.recommendedPriority === 'emergency'
 * ```
 */
export function evaluateVitals(vitals: RecordVitals): TriageResult {
  const evaluable = extractEvaluableVitals(vitals);
  const alerts: VitalAlert[] = [];
  const alertFlags: string[] = [];

  for (const [vitalName, value] of evaluable) {
    const threshold = DEFAULT_THRESHOLDS[vitalName];
    if (!threshold) continue;

    const alert = evaluateSingleVital(vitalName, value, threshold);
    if (!alert) continue;

    alerts.push(alert);
    const flagName = ALERT_FLAG_MAP[vitalName];
    const direction = value < threshold.low ? "low" : "high";
    const flag = flagName?.[direction];
    if (flag) alertFlags.push(flag);
  }

  return {
    isAbnormal: alerts.length > 0,
    alertFlags,
    recommendedPriority: determineRecommendedPriority(alerts),
    alerts,
  };
}

/**
 * Calculates BMI from weight (kg) and height (cm)
 *
 * Formula: BMI = weight / (height_in_meters)^2
 * Result is rounded to 1 decimal place.
 *
 * @param weightKg - Weight in kilograms
 * @param heightCm - Height in centimeters
 * @returns BMI value rounded to 1 decimal place
 *
 * @example
 * ```typescript
 * const bmi = calculateBmi(70, 175) // 22.9
 * const bmi2 = calculateBmi(90, 170) // 31.1
 * ```
 */
export function calculateBmi(weightKg: number, heightCm: number): number {
  const heightM = heightCm / CM_TO_M_DIVISOR;
  const bmi = weightKg / (heightM * heightM);
  return Number(bmi.toFixed(BMI_DECIMAL_PLACES));
}
