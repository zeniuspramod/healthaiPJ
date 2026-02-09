/**
 * Referral Service — Business logic for OPD referral management.
 * Creates outgoing referrals (internal/external) using the existing Referral
 * Prisma model, updates ConsultationNote's referrals field with a summary,
 * and retrieves pending referrals with pagination.
 *
 * @module ReferralService
 */

import { getHospitalTenantContext } from "@healthai/database";

import type {
  CreateReferral,
  QueryReferrals,
  ReferralResponse,
  ReferralListResponse,
} from "./referral.contract";
import {
  appointmentNotFoundError,
  missingTargetError,
  referralDatabaseError,
  OpdReferralError,
} from "./referral.errors";
import { ReferralRepository } from "./referral.repository";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Fallback patient name when patient record is not found */
const UNKNOWN_PATIENT_NAME = "Unknown Patient";

// =============================================================================
// TYPES
// =============================================================================

/** Minimal DB shape for appointment lookups */
interface DbWithAppointment {
  appointment: { findFirst: Function };
}

/** Minimal DB shape for patient lookups */
interface DbWithPatient {
  patient: { findFirst: Function };
}

/** Minimal DB shape for consultation note updates */
interface DbWithConsultationNote {
  consultationNote: { findFirst: Function; update: Function };
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Validates that the referral has an appropriate target based on its type.
 * Internal referrals require a specialty or department; external referrals
 * require a facility name.
 *
 * @param data - Create referral request data
 * @throws {OpdReferralError} VAL_MISSING_TARGET if target is missing
 *
 * @example
 * ```typescript
 * validateReferralTarget({ referralType: 'internal', referredToSpecialty: 'Cardiology', ... })
 * ```
 */
function validateReferralTarget(data: CreateReferral): void {
  if (data.referralType === "internal") {
    if (!data.referredToSpecialty && !data.targetDepartmentId) {
      throw missingTargetError("internal");
    }
    return;
  }

  if (!data.referredToFacility) {
    throw missingTargetError("external");
  }
}

// =============================================================================
// SERVICE
// =============================================================================

/**
 * Referral Service — Manages referral creation and pending referral queries.
 * Uses the existing Referral model (referrals-triage.prisma) with
 * referralDirection="outgoing" for all OPD-originated referrals.
 *
 * @class ReferralService
 */
export class ReferralService {
  /**
   * Creates an outgoing referral from an OPD consultation.
   * Validates the referral target, resolves patient context from the
   * originating appointment, creates the Referral record, and updates
   * the ConsultationNote's referrals field with a summary reference.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param providerId - ID of the referring doctor
   * @param data - Referral creation data (appointmentId, type, target, reason, urgency)
   * @returns Created referral as ReferralResponse
   * @throws {OpdReferralError} NF_APPOINTMENT_NOT_FOUND if appointment not found
   * @throws {OpdReferralError} VAL_MISSING_TARGET if referral target is missing
   *
   * @example
   * ```typescript
   * const referral = await ReferralService.createReferral('tenant_1', 'doc_1', {
   *   appointmentId: 'apt_123',
   *   referralType: 'internal',
   *   referredToSpecialty: 'Cardiology',
   *   reason: 'Suspected arrhythmia',
   *   urgency: 'urgent',
   * })
   * ```
   */
  static async createReferral(
    tenantId: string,
    providerId: string,
    data: CreateReferral,
  ): Promise<ReferralResponse> {
    try {
      validateReferralTarget(data);

      const { db } = await getHospitalTenantContext(tenantId);

      const appointment = await this.findAppointment(
        db,
        tenantId,
        data.appointmentId,
      );
      const patientName = await this.resolvePatientName(
        db,
        tenantId,
        appointment.patientId,
      );

      const referral = await ReferralRepository.createReferral(tenantId, {
        patientId: appointment.patientId,
        patientName,
        providerId,
        referralType: data.referralType,
        referredToSpecialty: data.referredToSpecialty,
        targetDepartmentId: data.targetDepartmentId,
        referredToFacility: data.referredToFacility,
        referredToDoctor: data.referredToDoctor,
        reason: data.reason,
        urgency: data.urgency,
        clinicalSummary: data.clinicalSummary,
      });

      await this.updateConsultationReferralFlag(
        db,
        tenantId,
        data.appointmentId,
        referral.id,
      );

      return referral;
    } catch (error) {
      if (error instanceof OpdReferralError) throw error;
      throw referralDatabaseError("createReferral");
    }
  }

  /**
   * Retrieves a paginated list of pending outgoing referrals.
   * Delegates to ReferralRepository for data access and returns
   * a standardised paginated response.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param query - Query filters: status, providerId, page, pageSize
   * @returns Paginated ReferralListResponse with items, total, page, pageSize
   *
   * @example
   * ```typescript
   * const list = await ReferralService.getPendingReferrals('t1', { page: 1, pageSize: 20 })
   * ```
   */
  static async getPendingReferrals(
    tenantId: string,
    query: QueryReferrals,
  ): Promise<ReferralListResponse> {
    try {
      const { items, total } = await ReferralRepository.findPendingReferrals(
        tenantId,
        query,
      );

      return { items, total, page: query.page, pageSize: query.pageSize };
    } catch (error) {
      if (error instanceof OpdReferralError) throw error;
      throw referralDatabaseError("getPendingReferrals");
    }
  }

  // ===========================================================================
  // PRIVATE HELPERS
  // ===========================================================================

  /**
   * Finds the originating appointment and validates it exists.
   *
   * @param db - Prisma client from getHospitalTenantContext
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Originating appointment ID
   * @returns Appointment record with patientId
   * @throws {OpdReferralError} NF_APPOINTMENT_NOT_FOUND if not found
   */
  private static async findAppointment(
    db: DbWithAppointment,
    tenantId: string,
    appointmentId: string,
  ): Promise<{ patientId: string }> {
    const appointment = await db.appointment.findFirst({
      where: { id: appointmentId, tenantId },
      select: { id: true, patientId: true },
    });

    if (!appointment) throw appointmentNotFoundError(appointmentId);

    return appointment;
  }

  /**
   * Resolves a patient's display name from their record.
   * Returns a fallback name when the patient record is not found.
   *
   * @param db - Prisma client from getHospitalTenantContext
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient ID to look up
   * @returns Patient display name (firstName + lastName)
   */
  private static async resolvePatientName(
    db: DbWithPatient,
    tenantId: string,
    patientId: string,
  ): Promise<string> {
    const patient = await db.patient.findFirst({
      where: { id: patientId, tenantId },
      select: { firstName: true, lastName: true },
    });

    if (!patient) return UNKNOWN_PATIENT_NAME;

    return (
      [patient.firstName, patient.lastName].filter(Boolean).join(" ") ||
      UNKNOWN_PATIENT_NAME
    );
  }

  /**
   * Updates the ConsultationNote's referrals field with a referral summary.
   * Silently skips if no ConsultationNote exists for the appointment.
   *
   * @param db - Prisma client from getHospitalTenantContext
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Appointment whose consultation note to update
   * @param referralId - ID of the created referral for the summary reference
   */
  private static async updateConsultationReferralFlag(
    db: DbWithConsultationNote,
    tenantId: string,
    appointmentId: string,
    referralId: string,
  ): Promise<void> {
    const note = await db.consultationNote.findFirst({
      where: { appointmentId, tenantId },
      select: { id: true, referrals: true },
    });

    if (!note) return;

    const existingSummary = note.referrals ?? "";
    const separator = existingSummary ? "; " : "";
    const updatedReferrals = `${existingSummary}${separator}Referral: ${referralId}`;

    await db.consultationNote.update({
      where: { id: note.id },
      data: { referrals: updatedReferrals },
    });
  }
}
