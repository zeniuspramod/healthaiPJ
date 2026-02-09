/**
 * Admission Bridge
 * Location: apps/hospital/services/opd/shared/admission-bridge.ts
 *
 * Handles OPD-to-IPD admission handoff by creating admission requests
 * pre-populated with clinical context from the active OPD consultation.
 * Coordinates with BillingBridge for unbilled charge carry-forward and
 * updates the ConsultationNote to record the admission linkage.
 *
 * All queries enforce tenant isolation via tenantId filtering.
 *
 * @module AdmissionBridge
 */

import { getHospitalTenantContext } from "@healthai/database";

import type { ConsultationResponse } from "../consultation/consultation.contract";
import {
  consultationDatabaseError,
  consultationNotFoundError,
  isOpdConsultationError,
} from "../consultation/consultation.errors";
import { ConsultationRepository } from "../consultation/consultation.repository";

import { BillingBridge } from "./billing-bridge";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Default admission status for newly created requests */
const ADMISSION_STATUS_REQUESTED = "requested";

/** Admission source identifier for OPD-originated requests */
const ADMISSION_SOURCE_OPD = "opd";

// =============================================================================
// TYPES
// =============================================================================

/**
 * Admission request returned by AdmissionBridge.createAdmissionRequest
 *
 * Contains clinical context auto-carried from the OPD consultation,
 * ward/bed preferences from the doctor, and admission metadata.
 */
export interface AdmissionRequest {
  /** Unique admission request identifier */
  admissionId: string;
  /** OPD appointment that initiated the admission */
  appointmentId: string;
  /** Patient being admitted */
  patientId: string;
  /** Ordering provider (doctor who initiated admission) */
  providerId: string;
  /** Current diagnosis from the consultation (final or provisional) */
  diagnosis: string | null;
  /** Treatment plan from the consultation */
  treatmentPlan: string | null;
  /** Clinical notes summary (chief complaint) */
  clinicalNotes: string | null;
  /** Doctor-selected ward preference */
  wardPreference: string | null;
  /** Doctor-selected bed type */
  bedType: string | null;
  /** Admission status */
  status: string;
  /** Source of the admission request */
  source: string;
  /** ISO timestamp of when the request was created */
  requestedAt: string;
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Loads a consultation note by appointment ID or throws a domain error
 *
 * @param tenantId - Tenant identifier for isolation
 * @param appointmentId - Appointment ID to find the consultation for
 * @returns Existing ConsultationResponse
 * @throws {OpdConsultationError} If consultation not found
 */
async function loadConsultationOrThrow(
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
 * Builds an AdmissionRequest from consultation context and doctor preferences
 *
 * @param note - Consultation note with clinical context
 * @param appointmentId - Appointment ID for the admission
 * @param admissionId - Generated admission request ID
 * @param wardPreference - Doctor-selected ward preference
 * @param bedType - Doctor-selected bed type
 * @returns Structured AdmissionRequest with clinical context
 */
function buildAdmissionRequest(
  note: ConsultationResponse,
  appointmentId: string,
  admissionId: string,
  wardPreference?: string,
  bedType?: string,
): AdmissionRequest {
  return {
    admissionId,
    appointmentId,
    patientId: note.patientId,
    providerId: note.providerId,
    diagnosis: note.finalDiagnosis ?? note.provisionalDiagnosis,
    treatmentPlan: note.treatmentPlan,
    clinicalNotes: note.chiefComplaint,
    wardPreference: wardPreference ?? null,
    bedType: bedType ?? null,
    status: ADMISSION_STATUS_REQUESTED,
    source: ADMISSION_SOURCE_OPD,
    requestedAt: new Date().toISOString(),
  };
}

/**
 * Records the admission request linkage on the ConsultationNote
 *
 * Stores the admission request ID in the ConsultationNote's metadata
 * JSON field under the "admissionRequestId" key, preserving any
 * existing metadata entries.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param noteId - ConsultationNote ID to update
 * @param admissionId - Admission request ID to link
 * @throws {OpdConsultationError} If database operation fails
 */
async function linkAdmissionToConsultation(
  tenantId: string,
  noteId: string,
  admissionId: string,
): Promise<void> {
  try {
    const { db } = await getHospitalTenantContext(tenantId);
    const note = await db.consultationNote.findUnique({
      where: { id: noteId },
      select: { metadata: true },
    });

    const existingMetadata = (note?.metadata as Record<string, unknown>) ?? {};
    const updatedMetadata = {
      ...existingMetadata,
      admissionRequestId: admissionId,
    };

    await db.consultationNote.update({
      where: { id: noteId },
      data: { metadata: updatedMetadata },
    });
  } catch (error) {
    if (isOpdConsultationError(error)) throw error;
    throw consultationDatabaseError("linkAdmissionToConsultation");
  }
}

/**
 * Carries forward unbilled OPD charges to the IPD billing context
 *
 * Best-effort operation — billing carry-forward failures do not block
 * the admission request creation.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param appointmentId - OPD appointment ID with existing charges
 * @param admissionId - IPD admission ID to carry charges to
 */
async function carryForwardBilling(
  tenantId: string,
  appointmentId: string,
  admissionId: string,
): Promise<void> {
  try {
    await BillingBridge.carryForwardToIpd(tenantId, appointmentId, admissionId);
  } catch {
    // Best-effort: billing carry-forward failure should not block admission
  }
}

/**
 * Generates a unique admission request ID with timestamp prefix
 *
 * @returns Admission request ID string (e.g., "ADM-1706000000000")
 */
function generateAdmissionId(): string {
  return `ADM-${Date.now()}`;
}

// =============================================================================
// ADMISSION BRIDGE
// =============================================================================

/**
 * Admission Bridge — Handles OPD-to-IPD admission handoff
 *
 * Creates admission requests pre-populated with clinical context from
 * the active OPD consultation. Coordinates billing carry-forward and
 * consultation note linkage as part of the admission workflow.
 *
 * @class AdmissionBridge
 */
export class AdmissionBridge {
  /**
   * Creates an admission request pre-populated from OPD consultation
   *
   * Loads the active consultation note, extracts clinical context
   * (diagnosis, treatment plan, clinical notes), generates an admission
   * request, links it to the consultation, and carries forward unbilled
   * OPD charges to the IPD billing context.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - OPD appointment ID with active consultation
   * @param wardPreference - Doctor-selected ward preference
   * @param bedType - Doctor-selected bed type (general, semi_private, private, icu, nicu)
   * @returns AdmissionRequest with pre-populated clinical context
   * @throws {OpdConsultationError} If consultation not found or database fails
   *
   * @example
   * ```typescript
   * const admission = await AdmissionBridge.createAdmissionRequest(
   *   'tenant_1',
   *   'apt_123',
   *   'General Ward',
   *   'semi_private',
   * )
   * // { admissionId: 'ADM-...', diagnosis: 'Type 2 DM', treatmentPlan: '...' }
   * ```
   */
  static async createAdmissionRequest(
    tenantId: string,
    appointmentId: string,
    wardPreference?: string,
    bedType?: string,
  ): Promise<AdmissionRequest> {
    const note = await loadConsultationOrThrow(tenantId, appointmentId);
    const admissionId = generateAdmissionId();

    const request = buildAdmissionRequest(
      note,
      appointmentId,
      admissionId,
      wardPreference,
      bedType,
    );

    await linkAdmissionToConsultation(tenantId, note.id, admissionId);
    await carryForwardBilling(tenantId, appointmentId, admissionId);

    return request;
  }
}
