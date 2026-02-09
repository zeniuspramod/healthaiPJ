/**
 * Vitals Service
 * Location: apps/hospital/services/opd/vitals/vitals.service.ts
 *
 * Business logic for OPD vitals recording including triage evaluation,
 * BMI auto-calculation, appointment vitals flag updates, and automatic
 * queue token priority escalation when abnormal vitals are detected.
 *
 * Temperature is accepted in Fahrenheit from the UI and converted to
 * Celsius before storage (Prisma Vital model stores Celsius by default).
 *
 * @module VitalsService
 */

import { getHospitalTenantContext } from "@healthai/database";

import type {
  RecordVitals,
  VitalsResponse,
  TriageResult,
} from "./vitals.contract";
import { DEFAULT_VITALS_HISTORY_LIMIT } from "./vitals.contract";
import { appointmentNotFoundError, vitalsDatabaseError } from "./vitals.errors";
import { evaluateVitals, calculateBmi } from "./vitals.thresholds";
import {
  VitalsRepository,
  type CreateVitalData,
  type UpdateAppointmentVitalsData,
} from "./vitals.repository";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Fahrenheit-to-Celsius conversion offset */
const FAHRENHEIT_OFFSET = 32;

/** Fahrenheit-to-Celsius conversion factor */
const FAHRENHEIT_FACTOR = 5 / 9;

/** Priority value that qualifies for auto-escalation */
const ESCALATION_SOURCE_PRIORITY = "normal";

/** Target priority after auto-escalation */
const ESCALATION_TARGET_PRIORITY = "urgent";

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Converts a temperature from Fahrenheit to Celsius
 *
 * @param fahrenheit - Temperature in Fahrenheit
 * @returns Temperature in Celsius, rounded to 1 decimal place
 */
function fahrenheitToCelsius(fahrenheit: number): number {
  return Number(
    ((fahrenheit - FAHRENHEIT_OFFSET) * FAHRENHEIT_FACTOR).toFixed(1),
  );
}

/**
 * Computes BMI if both weight and height are provided
 *
 * @param weight - Weight in kg (optional)
 * @param height - Height in cm (optional)
 * @returns Calculated BMI or null if either value is missing
 */
function computeBmiIfPossible(weight?: number, height?: number): number | null {
  if (weight === undefined || height === undefined) return null;
  if (weight <= 0 || height <= 0) return null;
  return calculateBmi(weight, height);
}

/**
 * Converts temperature to Celsius for storage based on the input unit
 *
 * @param temperature - Temperature value (optional)
 * @param unit - Temperature unit ('F' or 'C')
 * @returns Temperature in Celsius or null if not provided
 */
function convertTemperatureForStorage(
  temperature?: number,
  unit?: string,
): number | null {
  if (temperature === undefined) return null;
  return unit === "F" ? fahrenheitToCelsius(temperature) : temperature;
}

/**
 * Builds the vitals summary JSON for the appointment's vitalsData field
 *
 * @param data - Original vitals input
 * @param bmi - Computed BMI value
 * @param triage - Triage evaluation result
 * @returns JSON-safe vitals summary object
 */
function buildVitalsSummary(
  data: RecordVitals,
  bmi: number | null,
  triage: TriageResult,
): UpdateAppointmentVitalsData["vitalsData"] {
  return {
    bloodPressureSystolic: data.bloodPressureSystolic ?? null,
    bloodPressureDiastolic: data.bloodPressureDiastolic ?? null,
    temperature: data.temperature ?? null,
    temperatureUnit: data.temperatureUnit ?? "F",
    heartRate: data.heartRate ?? null,
    respiratoryRate: data.respiratoryRate ?? null,
    oxygenSaturation: data.oxygenSaturation ?? null,
    weight: data.weight ?? null,
    height: data.height ?? null,
    bmi,
    painScore: data.painScore ?? null,
    bloodGlucose: data.bloodGlucose ?? null,
    isAbnormal: triage.isAbnormal,
    alertFlags: triage.alertFlags,
  };
}

/**
 * Builds the CreateVitalData from input, triage result, and computed values
 *
 * @param tenantId - Tenant identifier
 * @param data - Original vitals input
 * @param storedTemp - Temperature converted to Celsius
 * @param bmi - Computed BMI value
 * @param triage - Triage evaluation result
 * @returns Data object ready for repository creation
 */
function buildCreateVitalData(
  tenantId: string,
  data: RecordVitals,
  storedTemp: number | null,
  bmi: number | null,
  triage: TriageResult,
): CreateVitalData {
  return {
    tenantId,
    patientId: data.patientId,
    bloodPressureSystolic: data.bloodPressureSystolic ?? null,
    bloodPressureDiastolic: data.bloodPressureDiastolic ?? null,
    temperature: storedTemp,
    temperatureUnit: "C",
    heartRate: data.heartRate ?? null,
    respiratoryRate: data.respiratoryRate ?? null,
    oxygenSaturation: data.oxygenSaturation ?? null,
    weight: data.weight ?? null,
    height: data.height ?? null,
    bmi,
    painScore: data.painScore ?? null,
    bloodGlucose: data.bloodGlucose ?? null,
    bloodGlucoseType: data.bloodGlucoseType ?? null,
    notes: data.notes ?? null,
    isAbnormal: triage.isAbnormal,
    alertFlags: triage.alertFlags,
  };
}

/**
 * Auto-escalates a queue token's priority from "normal" to "urgent"
 * when abnormal vitals are detected. Best-effort — does not fail vitals recording.
 *
 * @param tenantId - Tenant identifier
 * @param appointmentId - Appointment ID to find the linked token
 * @param triage - Triage result to check for abnormality
 */
async function escalateTokenPriorityIfNeeded(
  tenantId: string,
  appointmentId: string,
  triage: TriageResult,
): Promise<void> {
  if (!triage.isAbnormal) return;

  try {
    const { db } = await getHospitalTenantContext(tenantId);
    const appointment = await db.appointment.findUnique({
      where: { id: appointmentId },
      select: { queueTokenId: true },
    });
    if (!appointment?.queueTokenId) return;

    const token = await db.queueToken.findUnique({
      where: { id: appointment.queueTokenId },
      select: { id: true, priority: true },
    });
    if (!token || token.priority !== ESCALATION_SOURCE_PRIORITY) return;

    await db.queueToken.update({
      where: { id: token.id },
      data: { priority: ESCALATION_TARGET_PRIORITY, isPriority: true },
    });
  } catch {
    // Priority escalation is best-effort; do not fail vitals recording
  }
}

/**
 * Validates that the appointment exists for the given tenant
 *
 * @param tenantId - Tenant identifier
 * @param appointmentId - Appointment ID to validate
 * @throws {OpdVitalsError} If appointment is not found
 */
async function validateAppointmentExists(
  tenantId: string,
  appointmentId: string,
): Promise<void> {
  try {
    const { db } = await getHospitalTenantContext(tenantId);
    const appointment = await db.appointment.findFirst({
      where: { id: appointmentId, tenantId },
      select: { id: true },
    });
    if (!appointment) throw appointmentNotFoundError(appointmentId);
  } catch (error) {
    if (error instanceof Error && error.name === "OpdVitalsError") throw error;
    throw vitalsDatabaseError("validateAppointmentExists");
  }
}

// =============================================================================
// SERVICE
// =============================================================================

/**
 * Vitals Service — Business logic for OPD vitals recording
 *
 * Manages vitals recording with triage evaluation, BMI auto-calculation,
 * appointment flag updates, and automatic queue token priority escalation.
 *
 * @class VitalsService
 */
export class VitalsService {
  /**
   * Records vitals, runs triage, updates appointment, and auto-escalates priority
   *
   * @param tenantId - Tenant identifier for isolation
   * @param data - Validated vitals recording input
   * @returns Created vitals response with triage flags
   * @throws {OpdVitalsError} If appointment not found or database fails
   *
   * @example
   * ```typescript
   * const result = await VitalsService.recordVitals('t1', {
   *   patientId: 'p1', appointmentId: 'a1',
   *   bloodPressureSystolic: 185, bloodPressureDiastolic: 95,
   *   temperature: 101.2, temperatureUnit: 'F',
   * })
   * ```
   */
  static async recordVitals(
    tenantId: string,
    data: RecordVitals,
  ): Promise<VitalsResponse> {
    await validateAppointmentExists(tenantId, data.appointmentId);

    const triage = evaluateVitals(data);
    const storedTemp = convertTemperatureForStorage(
      data.temperature,
      data.temperatureUnit,
    );
    const bmi = computeBmiIfPossible(data.weight, data.height);

    const createData = buildCreateVitalData(
      tenantId,
      data,
      storedTemp,
      bmi,
      triage,
    );
    const vital = await VitalsRepository.createVital(tenantId, createData);

    const vitalsSummary = buildVitalsSummary(data, bmi, triage);
    await VitalsRepository.updateAppointmentVitals(
      tenantId,
      data.appointmentId,
      {
        vitalsRecorded: true,
        vitalsData: vitalsSummary,
      },
    );

    await escalateTokenPriorityIfNeeded(tenantId, data.appointmentId, triage);
    return vital;
  }

  /**
   * Gets vitals history for a patient (last N readings, most recent first)
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient ID to fetch vitals for
   * @param limit - Maximum number of records (defaults to 5)
   * @returns Array of vitals responses, most recent first
   *
   * @example
   * ```typescript
   * const history = await VitalsService.getVitalsHistory('t1', 'p1', 5)
   * ```
   */
  static async getVitalsHistory(
    tenantId: string,
    patientId: string,
    limit: number = DEFAULT_VITALS_HISTORY_LIMIT,
  ): Promise<VitalsResponse[]> {
    return VitalsRepository.findByPatientId(tenantId, patientId, limit);
  }
}
