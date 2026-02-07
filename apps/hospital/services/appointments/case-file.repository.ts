/**
 * Case File Repository
 * Location: apps/hospital/services/appointments/case-file.repository.ts
 *
 * Data access layer for ConsultationNote (case file) operations.
 * CRUD only — no business logic. Tenant isolation enforced on all queries.
 *
 * @module CaseFileRepository
 */

import { getHospitalTenantContext } from "@healthai/database";
import type {
  CaseFileResponse,
  UpdateCaseFileRequest,
} from "./case-file.contract";
import { databaseError } from "./appointment.errors";

// =============================================================================
// TYPES
// =============================================================================

/** Data shape for creating a case file with pre-populated patient data */
export interface CreateCaseFileData {
  appointmentId: string;
  patientId: string;
  providerId: string;
  noteType: string;
  pastMedicalHistory: string | null;
  allergies: string | null;
  currentMedications: string | null;
  socialHistory: string | null;
}

/** Raw ConsultationNote record from Prisma */
export interface CaseFileRecord {
  id: string;
  tenantId: string;
  appointmentId: string;
  patientId: string;
  providerId: string;
  noteType: string;
  chiefComplaint: string | null;
  historyOfPresentIllness: string | null;
  pastMedicalHistory: string | null;
  familyHistory: string | null;
  socialHistory: string | null;
  allergies: string | null;
  currentMedications: string | null;
  generalExamination: string | null;
  provisionalDiagnosis: string | null;
  treatmentPlan: string | null;
  prescriptions: string | null;
  followUpAdvice: string | null;
  isDraft: boolean;
  isFinalized: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// =============================================================================
// RESPONSE MAPPER
// =============================================================================

/**
 * Maps a Prisma ConsultationNote record to the contract response
 *
 * @param record - Raw ConsultationNote from Prisma
 * @returns Formatted CaseFileResponse
 */
function toCaseFileResponse(record: CaseFileRecord): CaseFileResponse {
  return {
    id: record.id,
    tenantId: record.tenantId,
    appointmentId: record.appointmentId,
    patientId: record.patientId,
    providerId: record.providerId,
    noteType: record.noteType,
    chiefComplaint: record.chiefComplaint,
    historyOfPresentIllness: record.historyOfPresentIllness,
    pastMedicalHistory: record.pastMedicalHistory,
    familyHistory: record.familyHistory,
    socialHistory: record.socialHistory,
    allergies: record.allergies,
    currentMedications: record.currentMedications,
    generalExamination: record.generalExamination,
    provisionalDiagnosis: record.provisionalDiagnosis,
    treatmentPlan: record.treatmentPlan,
    prescriptions: record.prescriptions,
    followUpAdvice: record.followUpAdvice,
    isDraft: record.isDraft,
    isFinalized: record.isFinalized,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

// =============================================================================
// REPOSITORY
// =============================================================================

/**
 * Case File Repository — Data access for ConsultationNote operations
 *
 * Creates, reads, and updates case files (ConsultationNote records)
 * linked to appointments. Tenant isolation enforced on all queries.
 *
 * @class CaseFileRepository
 */
export class CaseFileRepository {
  /**
   * Creates a new case file for an appointment
   *
   * @param tenantId - Tenant identifier for isolation
   * @param data - Case file creation data with pre-populated fields
   * @returns Created case file response
   * @throws {AppointmentError} If database operation fails
   *
   * @example
   * ```typescript
   * const cf = await CaseFileRepository.create('t1', {
   *   appointmentId: 'a1', patientId: 'p1', providerId: 'dr1',
   *   noteType: 'consultation', pastMedicalHistory: null,
   *   allergies: null, currentMedications: null, socialHistory: null,
   * })
   * ```
   */
  static async create(
    tenantId: string,
    data: CreateCaseFileData,
  ): Promise<CaseFileResponse> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      const record = await db.consultationNote.create({
        data: {
          tenantId,
          appointmentId: data.appointmentId,
          patientId: data.patientId,
          providerId: data.providerId,
          noteType: data.noteType,
          pastMedicalHistory: data.pastMedicalHistory,
          allergies: data.allergies,
          currentMedications: data.currentMedications,
          socialHistory: data.socialHistory,
          isDraft: true,
        },
      });

      return toCaseFileResponse(record as unknown as CaseFileRecord);
    } catch (error) {
      if (error instanceof Error && error.name === "AppointmentError")
        throw error;
      throw databaseError("createCaseFile");
    }
  }

  /**
   * Finds a case file by appointment ID with tenant isolation
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Appointment whose case file to retrieve
   * @returns Case file response or null if not found
   * @throws {AppointmentError} If database operation fails
   *
   * @example
   * ```typescript
   * const cf = await CaseFileRepository.findByAppointmentId('t1', 'a1')
   * ```
   */
  static async findByAppointmentId(
    tenantId: string,
    appointmentId: string,
  ): Promise<CaseFileResponse | null> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      const record = await db.consultationNote.findFirst({
        where: { tenantId, appointmentId },
      });

      if (!record) return null;
      return toCaseFileResponse(record as unknown as CaseFileRecord);
    } catch (error) {
      throw databaseError("findCaseFileByAppointmentId");
    }
  }

  /**
   * Updates a case file with new clinical data
   *
   * @param tenantId - Tenant identifier for isolation
   * @param caseFileId - Case file ID to update
   * @param data - Partial update data
   * @returns Updated case file response
   * @throws {AppointmentError} If database operation fails
   *
   * @example
   * ```typescript
   * const cf = await CaseFileRepository.update('t1', 'cf1', {
   *   chiefComplaint: 'Headache for 3 days',
   * })
   * ```
   */
  static async update(
    tenantId: string,
    caseFileId: string,
    data: UpdateCaseFileRequest,
  ): Promise<CaseFileResponse> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      await db.consultationNote.updateMany({
        where: { id: caseFileId, tenantId },
        data,
      });

      const updated = await db.consultationNote.findFirst({
        where: { id: caseFileId, tenantId },
      });

      return toCaseFileResponse(updated as unknown as CaseFileRecord);
    } catch (error) {
      throw databaseError("updateCaseFile");
    }
  }
}
