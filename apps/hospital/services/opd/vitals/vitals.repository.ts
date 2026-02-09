/**
 * Vitals Repository
 * Location: apps/hospital/services/opd/vitals/vitals.repository.ts
 *
 * Data access layer for the OPD Vitals domain.
 * Wraps Vital and Appointment Prisma models for vitals recording operations.
 * CRUD only — no business logic. Tenant isolation enforced on all queries.
 *
 * @module VitalsRepository
 */

import { getHospitalTenantContext } from "@healthai/database";

import type { VitalsResponse } from "./vitals.contract";
import { DEFAULT_VITALS_HISTORY_LIMIT } from "./vitals.contract";
import { vitalsDatabaseError } from "./vitals.errors";

// =============================================================================
// TYPES
// =============================================================================

/** Raw Vital record shape from Prisma */
interface VitalRecord {
  id: string;
  patientId: string;
  bloodPressureSystolic: number | null;
  bloodPressureDiastolic: number | null;
  temperature: number | null;
  temperatureUnit: string;
  heartRate: number | null;
  respiratoryRate: number | null;
  oxygenSaturation: number | null;
  weight: number | null;
  height: number | null;
  bmi: number | null;
  painScore: number | null;
  bloodGlucose: number | null;
  bloodGlucoseType: string | null;
  notes: string | null;
  isAbnormal: boolean;
  alertFlags: string[];
  measuredAt: Date;
}

/** Data required to create a new Vital record */
export interface CreateVitalData {
  tenantId: string;
  patientId: string;
  medicalRecordId?: string | null;
  bloodPressureSystolic?: number | null;
  bloodPressureDiastolic?: number | null;
  temperature?: number | null;
  temperatureUnit?: string;
  heartRate?: number | null;
  respiratoryRate?: number | null;
  oxygenSaturation?: number | null;
  weight?: number | null;
  height?: number | null;
  bmi?: number | null;
  painScore?: number | null;
  bloodGlucose?: number | null;
  bloodGlucoseType?: string | null;
  notes?: string | null;
  isAbnormal?: boolean;
  alertFlags?: string[];
  measuredBy?: string | null;
}

/** JSON-compatible value type for Prisma Json fields */
type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

/** Data for updating appointment vitals fields */
export interface UpdateAppointmentVitalsData {
  vitalsRecorded: boolean;
  vitalsData: { [key: string]: JsonValue };
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Maps a raw Vital Prisma record to the contract response shape
 *
 * @param record - Raw Prisma Vital record
 * @returns Mapped VitalsResponse
 */
function toVitalsResponse(record: VitalRecord): VitalsResponse {
  return {
    id: record.id,
    patientId: record.patientId,
    bloodPressureSystolic: record.bloodPressureSystolic,
    bloodPressureDiastolic: record.bloodPressureDiastolic,
    temperature: record.temperature,
    temperatureUnit: record.temperatureUnit,
    heartRate: record.heartRate,
    respiratoryRate: record.respiratoryRate,
    oxygenSaturation: record.oxygenSaturation,
    weight: record.weight,
    height: record.height,
    bmi: record.bmi,
    painScore: record.painScore,
    bloodGlucose: record.bloodGlucose,
    bloodGlucoseType: record.bloodGlucoseType,
    notes: record.notes,
    isAbnormal: record.isAbnormal,
    alertFlags: record.alertFlags,
    measuredAt: record.measuredAt,
  };
}

// =============================================================================
// REPOSITORY
// =============================================================================

/**
 * Vitals Repository — Data access layer for OPD vitals operations
 *
 * Wraps the Vital and Appointment Prisma models. All queries enforce
 * tenant isolation via tenantId filtering.
 *
 * @class VitalsRepository
 */
export class VitalsRepository {
  /**
   * Creates a new Vital record in the database
   *
   * @param tenantId - Tenant identifier for isolation
   * @param data - Vital record data to create
   * @returns Created vital record mapped to response shape
   * @throws {OpdVitalsError} If database operation fails
   *
   * @example
   * ```typescript
   * const vital = await VitalsRepository.createVital('t1', {
   *   tenantId: 't1',
   *   patientId: 'p1',
   *   bloodPressureSystolic: 120,
   *   bloodPressureDiastolic: 80,
   * })
   * ```
   */
  static async createVital(
    tenantId: string,
    data: CreateVitalData,
  ): Promise<VitalsResponse> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      const created = (await db.vital.create({
        data: {
          tenantId: data.tenantId,
          patientId: data.patientId,
          medicalRecordId: data.medicalRecordId ?? null,
          bloodPressureSystolic: data.bloodPressureSystolic ?? null,
          bloodPressureDiastolic: data.bloodPressureDiastolic ?? null,
          temperature: data.temperature ?? null,
          temperatureUnit: data.temperatureUnit ?? "C",
          heartRate: data.heartRate ?? null,
          respiratoryRate: data.respiratoryRate ?? null,
          oxygenSaturation: data.oxygenSaturation ?? null,
          weight: data.weight ?? null,
          height: data.height ?? null,
          bmi: data.bmi ?? null,
          painScore: data.painScore ?? null,
          bloodGlucose: data.bloodGlucose ?? null,
          bloodGlucoseType: data.bloodGlucoseType ?? null,
          notes: data.notes ?? null,
          isAbnormal: data.isAbnormal ?? false,
          alertFlags: data.alertFlags ?? [],
          measuredBy: data.measuredBy ?? null,
        },
      })) as unknown as VitalRecord;

      return toVitalsResponse(created);
    } catch (error) {
      if (error instanceof Error && error.name === "OpdVitalsError")
        throw error;
      throw vitalsDatabaseError("createVital");
    }
  }

  /**
   * Finds vitals history for a patient, ordered by most recent first
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient ID to fetch vitals for
   * @param limit - Maximum number of records to return (defaults to 5)
   * @returns Array of vitals responses, most recent first
   * @throws {OpdVitalsError} If database operation fails
   *
   * @example
   * ```typescript
   * const history = await VitalsRepository.findByPatientId('t1', 'p1', 5)
   * ```
   */
  static async findByPatientId(
    tenantId: string,
    patientId: string,
    limit: number = DEFAULT_VITALS_HISTORY_LIMIT,
  ): Promise<VitalsResponse[]> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      const records = (await db.vital.findMany({
        where: { tenantId, patientId },
        orderBy: { measuredAt: "desc" },
        take: limit,
      })) as unknown as VitalRecord[];

      return records.map(toVitalsResponse);
    } catch (error) {
      if (error instanceof Error && error.name === "OpdVitalsError")
        throw error;
      throw vitalsDatabaseError("findByPatientId");
    }
  }

  /**
   * Updates an appointment's vitals-related fields
   *
   * Sets vitalsRecorded to true and stores a vitals summary in vitalsData JSON.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Appointment ID to update
   * @param data - Vitals data to store on the appointment
   * @throws {OpdVitalsError} If database operation fails
   *
   * @example
   * ```typescript
   * await VitalsRepository.updateAppointmentVitals('t1', 'a1', {
   *   vitalsRecorded: true,
   *   vitalsData: { bloodPressureSystolic: 120, bloodPressureDiastolic: 80 },
   * })
   * ```
   */
  static async updateAppointmentVitals(
    tenantId: string,
    appointmentId: string,
    data: UpdateAppointmentVitalsData,
  ): Promise<void> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      await db.appointment.update({
        where: { id: appointmentId },
        data: {
          vitalsRecorded: data.vitalsRecorded,
          vitalsData: data.vitalsData,
        },
      });
    } catch (error) {
      if (error instanceof Error && error.name === "OpdVitalsError")
        throw error;
      throw vitalsDatabaseError("updateAppointmentVitals");
    }
  }
}
