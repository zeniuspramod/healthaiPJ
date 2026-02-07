/**
 * Consultation Service
 * Location: apps/hospital/services/opd/consultation/consultation.service.ts
 *
 * Business logic for OPD consultation operations including case file loading,
 * auto-save draft updates, diagnosis recording with ICD-10 search, consultation
 * finalization with validation, and OPD-to-IPD admission initiation.
 *
 * Follows the vitals service pattern: static methods, extracted helpers,
 * domain errors, and best-effort side effects (favorites, token updates).
 *
 * @module ConsultationService
 */

import type {
  AddDiagnosis,
  ConsultationResponse,
  DiagnosisResponse,
  Icd10SearchResult,
  InitiateAdmission,
  UpdateConsultation,
} from "./consultation.contract";
import { ConsultationRepository } from "./consultation.repository";
import {
  type AdmissionResponse,
  buildAdmissionResponse,
  buildDiagnosisData,
  createNewConsultationNote,
  findAppointmentOrThrow,
  findConsultationOrThrow,
  validateFinalizationRequirements,
  validateNotFinalized,
} from "./consultation.helpers";
import {
  enrichWithFavorites,
  fetchFavoriteCodes,
  finalizeAppointmentAndToken,
  upsertProviderFavorite,
} from "./consultation.favorites";

// =============================================================================
// SERVICE
// =============================================================================

/**
 * Consultation Service — Business logic for OPD consultation operations
 *
 * Manages consultation note lifecycle: loading case files with vitals,
 * auto-saving drafts, recording diagnoses with ICD-10 codes, searching
 * ICD-10 with provider favorites, finalizing consultations with validation,
 * and initiating OPD-to-IPD admissions.
 *
 * @class ConsultationService
 */
export class ConsultationService {
  /**
   * Gets or creates a consultation note for an appointment
   *
   * Loads the existing ConsultationNote with vitals and diagnoses.
   * If no note exists, validates the appointment and creates a new draft note.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Appointment ID to load the consultation for
   * @returns ConsultationResponse with pre-populated clinical data
   * @throws {OpdConsultationError} If appointment not found or database fails
   *
   * @example
   * ```typescript
   * const consultation = await ConsultationService.getConsultation('t1', 'apt_123')
   * ```
   */
  static async getConsultation(
    tenantId: string,
    appointmentId: string,
  ): Promise<ConsultationResponse> {
    const existing = await ConsultationRepository.findByAppointmentId(
      tenantId,
      appointmentId,
    );
    if (existing) return existing;

    const appointment = await findAppointmentOrThrow(tenantId, appointmentId);
    return createNewConsultationNote(
      tenantId,
      appointmentId,
      appointment.patientId,
      appointment.providerId,
    );
  }

  /**
   * Auto-saves consultation note sections as a draft
   *
   * Performs incremental updates — only the provided fields are updated,
   * preserving unchanged fields. Rejects updates to finalized consultations.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Appointment ID for the consultation
   * @param data - Partial update fields (SOAP sections, clinical text)
   * @returns Updated ConsultationResponse
   * @throws {OpdConsultationError} If not found, already finalized, or database fails
   *
   * @example
   * ```typescript
   * const updated = await ConsultationService.updateConsultation('t1', 'apt_123', {
   *   chiefComplaint: 'Fever for 3 days',
   *   subjective: 'Patient reports high fever with chills',
   * })
   * ```
   */
  static async updateConsultation(
    tenantId: string,
    appointmentId: string,
    data: UpdateConsultation,
  ): Promise<ConsultationResponse> {
    const note = await findConsultationOrThrow(tenantId, appointmentId);
    validateNotFinalized(note, appointmentId);
    return ConsultationRepository.updateNote(tenantId, note.id, data);
  }

  /**
   * Adds a diagnosis to the consultation with ICD-10 code
   *
   * Creates a Diagnosis record linked to the patient, and updates the
   * provider's diagnosis favorites (best-effort, non-blocking).
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Appointment ID for the consultation
   * @param data - Diagnosis input with ICD-10 code, type, and severity
   * @returns Created DiagnosisResponse
   * @throws {OpdConsultationError} If consultation not found or database fails
   *
   * @example
   * ```typescript
   * const diagnosis = await ConsultationService.addDiagnosis('t1', 'apt_123', {
   *   icd10Code: 'E11.9',
   *   diagnosisName: 'Type 2 diabetes mellitus',
   *   diagnosisType: 'primary',
   *   severity: 'moderate',
   * })
   * ```
   */
  static async addDiagnosis(
    tenantId: string,
    appointmentId: string,
    data: AddDiagnosis,
  ): Promise<DiagnosisResponse> {
    const note = await findConsultationOrThrow(tenantId, appointmentId);
    const diagnosisData = buildDiagnosisData(tenantId, note, data);
    const result = await ConsultationRepository.addDiagnosis(
      tenantId,
      diagnosisData,
    );
    await upsertProviderFavorite(tenantId, note.providerId, data);
    return result;
  }

  /**
   * Searches ICD-10 codes with provider favorites prioritized at the top
   *
   * Queries the ICD-10 reference table by partial code or name match,
   * then enriches results with the provider's favorite flags and sorts
   * favorites first.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param query - Search query for partial matching on code or name
   * @param providerId - Provider ID to fetch favorites for prioritization
   * @returns Array of ICD-10 search results with isFavorite flags
   *
   * @example
   * ```typescript
   * const results = await ConsultationService.searchIcd10('t1', 'diabetes', 'doc_1')
   * // Results with isFavorite=true sorted first
   * ```
   */
  static async searchIcd10(
    tenantId: string,
    query: string,
    providerId: string,
  ): Promise<Icd10SearchResult[]> {
    const results = await ConsultationRepository.searchIcd10(tenantId, query);
    const favoriteCodes = await fetchFavoriteCodes(tenantId, providerId);
    return enrichWithFavorites(results, favoriteCodes);
  }

  /**
   * Finalizes a consultation after validating required fields
   *
   * Validates that the consultation has a chief complaint and at least one
   * diagnosis. Marks the note as finalized, updates the appointment status
   * to COMPLETED, and marks the queue token as completed.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Appointment ID for the consultation to finalize
   * @returns Finalized ConsultationResponse
   * @throws {OpdConsultationError} If not found, already finalized, missing fields, or DB fails
   *
   * @example
   * ```typescript
   * const finalized = await ConsultationService.finalizeConsultation('t1', 'apt_123')
   * ```
   */
  static async finalizeConsultation(
    tenantId: string,
    appointmentId: string,
  ): Promise<ConsultationResponse> {
    const note = await findConsultationOrThrow(tenantId, appointmentId);
    validateNotFinalized(note, appointmentId);
    validateFinalizationRequirements(note);

    const finalized = await ConsultationRepository.markFinalized(
      tenantId,
      note.id,
    );
    await finalizeAppointmentAndToken(tenantId, appointmentId);
    return finalized;
  }

  /**
   * Initiates an IPD admission from the OPD consultation
   *
   * Builds an admission request pre-populated with clinical context from
   * the active consultation. Returns structured data for the admission
   * workflow (actual AdmissionBridge integration in Task 10.3).
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Appointment ID for the consultation
   * @param data - Admission request with ward preference and bed type
   * @returns Structured AdmissionResponse with clinical context
   * @throws {OpdConsultationError} If consultation not found or database fails
   *
   * @example
   * ```typescript
   * const admission = await ConsultationService.initiateAdmission('t1', 'apt_123', {
   *   bedType: 'semi_private',
   *   admissionReason: 'Uncontrolled blood sugar',
   * })
   * ```
   */
  static async initiateAdmission(
    tenantId: string,
    appointmentId: string,
    data: InitiateAdmission,
  ): Promise<AdmissionResponse> {
    const note = await findConsultationOrThrow(tenantId, appointmentId);
    return buildAdmissionResponse(note, appointmentId, data);
  }
}

export type { AdmissionResponse } from "./consultation.helpers";
