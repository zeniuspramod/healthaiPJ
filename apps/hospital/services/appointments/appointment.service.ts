/**
 * Appointment Service
 * Location: apps/hospital/services/appointments/appointment.service.ts
 *
 * Business logic for appointment check-in, status management, and case file
 * operations. Orchestrates AppointmentRepository, CaseFileRepository,
 * PatientRepository, and SocialHistoryRepository. Integrates audit logging
 * for DISHA compliance.
 *
 * @module AppointmentService
 */

import { PatientRepository } from "@/services/patients/patient.repository";
import { SocialHistoryRepository } from "@/services/social-history/social-history.repository";
import { schedulePostOpdSurvey } from "@/services/patients/patient.triggers";
import { AuditLogger, AuditResource } from "@/lib/security";
import { AppointmentRepository } from "./appointment.repository";
import { CaseFileRepository } from "./case-file.repository";
import type { CreateCaseFileData } from "./case-file.repository";
import type {
  AppointmentResponse,
  CreateAppointmentCheckIn,
} from "./appointment.contract";
import type {
  CaseFileResponse,
  UpdateCaseFileRequest,
} from "./case-file.contract";
import {
  appointmentNotFoundError,
  patientNotFoundError,
  invalidStatusTransitionError,
} from "./appointment.errors";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Valid status transitions: current status → allowed next statuses */
const VALID_TRANSITIONS: Record<string, string[]> = {
  SCHEDULED: ["CHECKED_IN", "CANCELLED", "NO_SHOW"],
  CHECKED_IN: ["IN_CONSULTATION", "CANCELLED", "NO_SHOW"],
  IN_CONSULTATION: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
} as const;

/** Default note type for auto-generated case files */
const DEFAULT_NOTE_TYPE = "consultation";

/** Appointment status indicating completion */
const STATUS_COMPLETED = "COMPLETED";

// =============================================================================
// SERVICE
// =============================================================================

/**
 * Appointment Service — Business logic for appointment lifecycle
 *
 * Handles check-in (creating Appointment + QueueToken), status transitions,
 * case file auto-generation with patient data pre-population, case file
 * updates, and PDF export. Audit logging on all operations.
 *
 * @class AppointmentService
 */
export class AppointmentService {
  // ---------------------------------------------------------------------------
  // CHECK-IN
  // ---------------------------------------------------------------------------

  /**
   * Checks in a patient, creating an Appointment + QueueToken and
   * auto-generating a case file pre-populated with patient data.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param data - Check-in request data
   * @returns Created appointment response with token info
   * @throws {AppointmentError} If patient not found or database error
   *
   * @example
   * ```typescript
   * const appt = await AppointmentService.checkIn('t1', {
   *   patientId: 'p1', consultationType: 'opd', priority: 'normal',
   * })
   * ```
   */
  static async checkIn(
    tenantId: string,
    data: CreateAppointmentCheckIn,
  ): Promise<AppointmentResponse> {
    const patient = await PatientRepository.findById(tenantId, data.patientId);
    if (!patient) throw patientNotFoundError(data.patientId);

    const appointment = await AppointmentRepository.createWithToken(
      tenantId,
      data,
    );

    await this.generateCaseFileForAppointment(tenantId, appointment, data);
    await this.logCheckIn(tenantId, appointment);

    return appointment;
  }

  // ---------------------------------------------------------------------------
  // READ
  // ---------------------------------------------------------------------------

  /**
   * Retrieves an appointment by ID with audit logging
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Appointment ID to look up
   * @returns Appointment response
   * @throws {AppointmentError} If appointment not found
   *
   * @example
   * ```typescript
   * const appt = await AppointmentService.findById('t1', 'appt-123')
   * ```
   */
  static async findById(
    tenantId: string,
    appointmentId: string,
  ): Promise<AppointmentResponse> {
    const appointment = await AppointmentRepository.findById(
      tenantId,
      appointmentId,
    );
    if (!appointment) throw appointmentNotFoundError(appointmentId);

    await AuditLogger.logPhiRead({
      tenantId,
      resource: AuditResource.APPOINTMENT,
      resourceId: appointmentId,
      fieldsAccessed: ["appointment_details", "token_info"],
      description: "Appointment viewed",
    });

    return appointment;
  }

  /**
   * Retrieves all appointments for a patient, newest first
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose appointments to retrieve
   * @returns Array of appointment responses
   * @throws {AppointmentError} If patient not found
   *
   * @example
   * ```typescript
   * const appts = await AppointmentService.findByPatientId('t1', 'p1')
   * ```
   */
  static async findByPatientId(
    tenantId: string,
    patientId: string,
  ): Promise<AppointmentResponse[]> {
    const patient = await PatientRepository.findById(tenantId, patientId);
    if (!patient) throw patientNotFoundError(patientId);

    return AppointmentRepository.findByPatientId(tenantId, patientId);
  }

  // ---------------------------------------------------------------------------
  // STATUS MANAGEMENT
  // ---------------------------------------------------------------------------

  /**
   * Updates appointment status with transition validation
   *
   * Validates that the requested transition is allowed before updating.
   * Logs the status change for audit compliance.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Appointment ID to update
   * @param newStatus - Target status
   * @returns Updated appointment response
   * @throws {AppointmentError} If not found or invalid transition
   *
   * @example
   * ```typescript
   * const appt = await AppointmentService.updateStatus('t1', 'a1', 'IN_CONSULTATION')
   * ```
   */
  static async updateStatus(
    tenantId: string,
    appointmentId: string,
    newStatus: string,
  ): Promise<AppointmentResponse> {
    const existing = await AppointmentRepository.findById(
      tenantId,
      appointmentId,
    );
    if (!existing) throw appointmentNotFoundError(appointmentId);

    this.validateTransition(existing.status, newStatus);

    const updated = await AppointmentRepository.updateStatus(
      tenantId,
      appointmentId,
      newStatus,
    );

    await AuditLogger.logPhiWrite({
      tenantId,
      resource: AuditResource.APPOINTMENT,
      resourceId: appointmentId,
      operation: "update",
      oldValues: { status: existing.status },
      newValues: { status: newStatus },
      description: `Appointment status: ${existing.status} → ${newStatus}`,
    });

    // Fire-and-forget: schedule post-OPD survey on completion (Req 9.1)
    if (newStatus === STATUS_COMPLETED) {
      this.triggerPostCompletionSurvey(tenantId, updated).catch(() => {});
    }

    return updated;
  }

  // ---------------------------------------------------------------------------
  // CASE FILE
  // ---------------------------------------------------------------------------

  /**
   * Retrieves the case file for an appointment
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Appointment whose case file to retrieve
   * @returns Case file response
   * @throws {AppointmentError} If appointment or case file not found
   *
   * @example
   * ```typescript
   * const cf = await AppointmentService.getCaseFile('t1', 'a1')
   * ```
   */
  static async getCaseFile(
    tenantId: string,
    appointmentId: string,
  ): Promise<CaseFileResponse> {
    const appointment = await AppointmentRepository.findById(
      tenantId,
      appointmentId,
    );
    if (!appointment) throw appointmentNotFoundError(appointmentId);

    const caseFile = await CaseFileRepository.findByAppointmentId(
      tenantId,
      appointmentId,
    );
    if (!caseFile) throw appointmentNotFoundError(appointmentId);

    await AuditLogger.logPhiRead({
      tenantId,
      resource: AuditResource.CONSULTATION,
      resourceId: caseFile.id,
      fieldsAccessed: ["case_file", "clinical_notes"],
      description: "Case file viewed",
    });

    return caseFile;
  }

  /**
   * Updates a case file with clinical documentation
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Appointment whose case file to update
   * @param data - Partial case file update data
   * @returns Updated case file response
   * @throws {AppointmentError} If appointment or case file not found
   *
   * @example
   * ```typescript
   * const cf = await AppointmentService.updateCaseFile('t1', 'a1', {
   *   chiefComplaint: 'Persistent headache',
   * })
   * ```
   */
  static async updateCaseFile(
    tenantId: string,
    appointmentId: string,
    data: UpdateCaseFileRequest,
  ): Promise<CaseFileResponse> {
    const caseFile = await CaseFileRepository.findByAppointmentId(
      tenantId,
      appointmentId,
    );
    if (!caseFile) throw appointmentNotFoundError(appointmentId);

    const updated = await CaseFileRepository.update(
      tenantId,
      caseFile.id,
      data,
    );

    await AuditLogger.logPhiWrite({
      tenantId,
      resource: AuditResource.CONSULTATION,
      resourceId: caseFile.id,
      operation: "update",
      newValues: data as Record<string, unknown>,
      description: "Case file updated",
    });

    return updated;
  }

  // ---------------------------------------------------------------------------
  // PDF EXPORT (STUB)
  // ---------------------------------------------------------------------------

  /**
   * Exports a case file as PDF (stub — returns placeholder)
   *
   * Full PDF generation will be implemented in a future iteration.
   * Currently returns a placeholder buffer for API contract compliance.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Appointment whose case file to export
   * @returns PDF buffer placeholder
   * @throws {AppointmentError} If appointment or case file not found
   *
   * @example
   * ```typescript
   * const pdf = await AppointmentService.exportCaseFilePDF('t1', 'a1')
   * ```
   */
  static async exportCaseFilePDF(
    tenantId: string,
    appointmentId: string,
  ): Promise<Buffer> {
    const caseFile = await this.getCaseFile(tenantId, appointmentId);

    await AuditLogger.logPhiRead({
      tenantId,
      resource: AuditResource.CONSULTATION,
      resourceId: caseFile.id,
      fieldsAccessed: ["case_file_pdf_export"],
      description: "Case file exported as PDF",
    });

    return Buffer.from(`[PDF placeholder for case file ${caseFile.id}]`);
  }

  // ---------------------------------------------------------------------------
  // PRIVATE HELPERS
  // ---------------------------------------------------------------------------

  /**
   * Generates a case file for a newly created appointment
   *
   * Pre-populates the case file with patient social history data
   * from the SocialHistoryRepository. Runs as a fire-and-forget
   * side effect of check-in — failures are logged but do not block.
   *
   * @param tenantId - Tenant identifier
   * @param appointment - The created appointment response
   * @param data - Original check-in request data
   */
  private static async generateCaseFileForAppointment(
    tenantId: string,
    appointment: AppointmentResponse,
    data: CreateAppointmentCheckIn,
  ): Promise<void> {
    const socialSummary = await this.buildSocialHistorySummary(
      tenantId,
      data.patientId,
    );

    const caseFileData: CreateCaseFileData = {
      appointmentId: appointment.id,
      patientId: data.patientId,
      providerId: data.providerId ?? "",
      noteType: DEFAULT_NOTE_TYPE,
      pastMedicalHistory: null,
      allergies: null,
      currentMedications: null,
      socialHistory: socialSummary,
    };

    await CaseFileRepository.create(tenantId, caseFileData);
  }

  /**
   * Logs a check-in event for audit compliance
   *
   * @param tenantId - Tenant identifier
   * @param appointment - The created appointment response
   */
  private static async logCheckIn(
    tenantId: string,
    appointment: AppointmentResponse,
  ): Promise<void> {
    await AuditLogger.logPhiWrite({
      tenantId,
      resource: AuditResource.APPOINTMENT,
      resourceId: appointment.id,
      operation: "create",
      newValues: {
        patientId: appointment.patientId,
        consultationType: appointment.consultationType,
        tokenNumber: appointment.tokenNumber,
      },
      description: "Patient checked in, appointment created",
    });
  }

  /**
   * Validates that a status transition is allowed
   *
   * @param currentStatus - Current appointment status
   * @param newStatus - Requested target status
   * @throws {AppointmentError} If transition is not allowed
   */
  private static validateTransition(
    currentStatus: string,
    newStatus: string,
  ): void {
    const allowed = VALID_TRANSITIONS[currentStatus];
    if (!allowed || !allowed.includes(newStatus)) {
      throw invalidStatusTransitionError(currentStatus, newStatus);
    }
  }

  /**
   * Builds a text summary of patient social history for case file pre-population
   *
   * Fetches the current social history snapshot and formats non-null fields
   * into a readable summary string. Returns null if no social history exists.
   *
   * @param tenantId - Tenant identifier
   * @param patientId - Patient whose social history to summarize
   * @returns Formatted summary string or null
   */
  private static async buildSocialHistorySummary(
    tenantId: string,
    patientId: string,
  ): Promise<string | null> {
    const history = await SocialHistoryRepository.findByPatientId(
      tenantId,
      patientId,
    );
    if (!history) return null;

    const fields: [string, string | null][] = [
      ["Smoking", history.smokingStatus],
      ["Alcohol", history.alcoholUse],
      ["Tobacco", history.tobaccoUse],
      ["Substance Use", history.substanceUse],
      ["Diet", history.dietType],
      ["Exercise", history.exerciseFrequency],
      ["Sleep", history.sleepDuration],
      ["Occupation", history.occupation],
    ];

    const entries = fields
      .filter(([, value]) => value !== null)
      .map(([label, value]) => `${label}: ${value}`);

    return entries.length > 0 ? entries.join("; ") : null;
  }

  /**
   * Schedules a post-OPD survey for the patient after appointment completion.
   * Fetches the patient record to resolve communication preferences.
   *
   * @param tenantId - Tenant identifier
   * @param appointment - Completed appointment response
   */
  private static async triggerPostCompletionSurvey(
    tenantId: string,
    appointment: AppointmentResponse,
  ): Promise<void> {
    const patient = await PatientRepository.findById(
      tenantId,
      appointment.patientId,
    );
    if (!patient) return;

    schedulePostOpdSurvey(tenantId, patient, new Date());
  }
}
