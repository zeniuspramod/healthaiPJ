/**
 * Consultation Helpers
 * Location: apps/hospital/services/opd/consultation/consultation.helpers.ts
 *
 * Core helper functions for the Consultation Service: consultation lookup,
 * appointment validation, note creation, and diagnosis data building.
 *
 * @module ConsultationHelpers
 */

import { getHospitalTenantContext } from "@healthai/database";

import type {
  AddDiagnosis,
  ConsultationResponse,
  InitiateAdmission,
} from "./consultation.contract";
import {
  alreadyFinalizedError,
  appointmentNotFoundError,
  consultationDatabaseError,
  consultationNotFoundError,
  isOpdConsultationError,
  missingChiefComplaintError,
  missingDiagnosisError,
} from "./consultation.errors";
import {
  ConsultationRepository,
  type CreateDiagnosisData,
} from "./consultation.repository";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Appointment status value for completed consultations */
export const APPOINTMENT_STATUS_COMPLETED = "COMPLETED";

/** Queue token status value for completed tokens */
export const TOKEN_STATUS_COMPLETED = "completed";

/** ProviderFavorite type for diagnosis favorites */
export const FAVORITE_TYPE_DIAGNOSIS = "diagnosis";

// =============================================================================
// TYPES
// =============================================================================

/**
 * Admission response returned by initiateAdmission.
 * Structured placeholder until AdmissionBridge is created in Task 10.3.
 */
export interface AdmissionResponse {
  appointmentId: string;
  patientId: string;
  providerId: string;
  diagnosis: string | null;
  treatmentPlan: string | null;
  clinicalNotes: string | null;
  wardPreference: string | null;
  bedType: string | null;
  admissionReason: string | null;
  requestedAt: string;
}

/** Core appointment fields needed by the consultation service */
export interface AppointmentCore {
  id: string;
  patientId: string;
  providerId: string;
  queueTokenId: string | null;
}

// =============================================================================
// CONSULTATION LOOKUP
// =============================================================================

/**
 * Finds a consultation note by appointment ID or throws a domain error
 *
 * @param tenantId - Tenant identifier for isolation
 * @param appointmentId - Appointment ID to find the consultation for
 * @returns Existing ConsultationResponse
 * @throws {OpdConsultationError} If consultation not found
 */
export async function findConsultationOrThrow(
  tenantId: string,
  appointmentId: string,
): Promise<ConsultationResponse> {
  const note = await ConsultationRepository.findByAppointmentId(
    tenantId,
    appointmentId,
  );
  if (!note) throw consultationNotFoundError(appointmentId);
  return note;
}

/**
 * Validates that a consultation has not been finalized
 *
 * @param note - Consultation response to validate
 * @param appointmentId - Appointment ID for error context
 * @throws {OpdConsultationError} If consultation is already finalized
 */
export function validateNotFinalized(
  note: ConsultationResponse,
  appointmentId: string,
): void {
  if (note.isFinalized) throw alreadyFinalizedError(appointmentId);
}

// =============================================================================
// APPOINTMENT HELPERS
// =============================================================================

/**
 * Validates that the appointment exists and returns its core fields
 *
 * @param tenantId - Tenant identifier for isolation
 * @param appointmentId - Appointment ID to validate
 * @returns Appointment record with patientId, providerId, queueTokenId
 * @throws {OpdConsultationError} If appointment not found or database fails
 */
export async function findAppointmentOrThrow(
  tenantId: string,
  appointmentId: string,
): Promise<AppointmentCore> {
  try {
    const { db } = await getHospitalTenantContext(tenantId);
    const appointment = await db.appointment.findFirst({
      where: { id: appointmentId, tenantId },
      select: {
        id: true,
        patientId: true,
        providerId: true,
        queueTokenId: true,
      },
    });
    if (!appointment) throw appointmentNotFoundError(appointmentId);
    return appointment;
  } catch (error) {
    if (isOpdConsultationError(error)) throw error;
    throw consultationDatabaseError("findAppointment");
  }
}

/**
 * Creates a new ConsultationNote for an appointment that has no existing note
 *
 * @param tenantId - Tenant identifier for isolation
 * @param appointmentId - Appointment ID to link the note to
 * @param patientId - Patient ID from the appointment
 * @param providerId - Provider ID from the appointment
 * @returns Newly created ConsultationResponse
 * @throws {OpdConsultationError} If database operation fails
 */
export async function createNewConsultationNote(
  tenantId: string,
  appointmentId: string,
  patientId: string,
  providerId: string,
): Promise<ConsultationResponse> {
  try {
    const { db } = await getHospitalTenantContext(tenantId);
    await db.consultationNote.create({
      data: {
        tenantId,
        appointmentId,
        patientId,
        providerId,
        isDraft: true,
        isFinalized: false,
      },
    });
    const note = await ConsultationRepository.findByAppointmentId(
      tenantId,
      appointmentId,
    );
    if (!note) throw consultationDatabaseError("createConsultationNote");
    return note;
  } catch (error) {
    if (isOpdConsultationError(error)) throw error;
    throw consultationDatabaseError("createConsultationNote");
  }
}

// =============================================================================
// DIAGNOSIS HELPERS
// =============================================================================

/**
 * Builds CreateDiagnosisData from AddDiagnosis input and consultation context
 *
 * @param tenantId - Tenant identifier for isolation
 * @param note - Existing consultation note with patient context
 * @param data - Diagnosis input from the doctor
 * @returns Data object ready for repository creation
 */
export function buildDiagnosisData(
  tenantId: string,
  note: ConsultationResponse,
  data: AddDiagnosis,
): CreateDiagnosisData {
  return {
    tenantId,
    patientId: note.patientId,
    diagnosisCode: data.icd10Code,
    diagnosisName: data.diagnosisName,
    icd10Code: data.icd10Code,
    diagnosisType: data.diagnosisType,
    isPrimary: data.diagnosisType === "primary",
    severity: data.severity ?? null,
    clinicalNotes: data.notes ?? null,
    diagnosedBy: note.providerId,
  };
}

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

/**
 * Validates that a consultation meets finalization requirements
 *
 * @param note - Consultation response to validate
 * @throws {OpdConsultationError} If chief complaint or diagnosis is missing
 */
export function validateFinalizationRequirements(
  note: ConsultationResponse,
): void {
  if (!note.chiefComplaint?.trim()) throw missingChiefComplaintError();
  if (!note.diagnoses || note.diagnoses.length === 0)
    throw missingDiagnosisError();
}

// =============================================================================
// ADMISSION HELPERS
// =============================================================================

/**
 * Builds an AdmissionResponse from consultation context and admission input
 *
 * @param note - Consultation note with clinical context
 * @param appointmentId - Appointment ID for the admission
 * @param data - Admission request input from the doctor
 * @returns Structured admission response with clinical context
 */
export function buildAdmissionResponse(
  note: ConsultationResponse,
  appointmentId: string,
  data: InitiateAdmission,
): AdmissionResponse {
  return {
    appointmentId,
    patientId: note.patientId,
    providerId: note.providerId,
    diagnosis: note.finalDiagnosis ?? note.provisionalDiagnosis,
    treatmentPlan: note.treatmentPlan,
    clinicalNotes: note.chiefComplaint,
    wardPreference: data.wardPreference ?? null,
    bedType: data.bedType ?? null,
    admissionReason: data.admissionReason ?? null,
    requestedAt: new Date().toISOString(),
  };
}
