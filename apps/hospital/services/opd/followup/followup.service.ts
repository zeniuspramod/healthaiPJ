/**
 * Follow-Up Service — Business logic for OPD follow-up management.
 * Scheduling creates Appointment with isFollowUp=true, links via previousAppointmentId,
 * and updates ConsultationNote's requiresFollowUp flag with date and reason.
 *
 * @module FollowUpService
 */

import { getHospitalTenantContext } from "@healthai/database";

import type {
  ScheduleFollowUp,
  QueryFollowUps,
  FollowUpResponse,
  FollowUpListResponse,
} from "./followup.contract";
import {
  appointmentNotFoundError,
  alreadyHasFollowUpError,
  invalidFollowUpDateError,
  OpdFollowUpError,
  followUpDatabaseError,
} from "./followup.errors";
import { FollowUpRepository } from "./followup.repository";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Default number of days to look ahead when no date range is specified */
const DEFAULT_FOLLOWUP_DAYS = 7;

/** Status assigned to missed follow-up appointments */
const MISSED_FOLLOWUP_STATUS = "NO_SHOW";

/** Milliseconds per day for date arithmetic */
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Validates that the follow-up date is in the future
 *
 * @param date - Follow-up date to validate
 * @throws {OpdFollowUpError} If the date is not in the future
 */
function validateFollowUpDate(date: Date): void {
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  if (date.getTime() < now.getTime()) {
    throw invalidFollowUpDateError("Follow-up date must be in the future");
  }
}

/**
 * Computes the default date range: today through today + DEFAULT_FOLLOWUP_DAYS
 *
 * @returns Object with fromDate (start of today) and toDate (end of today+7)
 */
function computeDefaultDateRange(): { fromDate: Date; toDate: Date } {
  const fromDate = new Date();
  fromDate.setHours(0, 0, 0, 0);

  const toDate = new Date(
    fromDate.getTime() + DEFAULT_FOLLOWUP_DAYS * MS_PER_DAY,
  );
  toDate.setHours(23, 59, 59, 999);

  return { fromDate, toDate };
}

// =============================================================================
// SERVICE
// =============================================================================

/**
 * Follow-Up Service — Manages follow-up scheduling, list queries,
 * missed follow-up flagging, and reminder marking.
 *
 * @class FollowUpService
 */
export class FollowUpService {
  /**
   * Schedules a follow-up appointment from an existing consultation.
   * Creates Appointment with isFollowUp=true, links via previousAppointmentId,
   * and updates ConsultationNote's requiresFollowUp flag.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param data - Follow-up scheduling data (appointmentId, followUpDate, followUpReason, providerId)
   * @returns Created follow-up appointment as FollowUpResponse
   * @throws {OpdFollowUpError} NF_APPOINTMENT_NOT_FOUND if originating appointment not found
   * @throws {OpdFollowUpError} CONF_ALREADY_HAS_FOLLOWUP if appointment already has a follow-up
   * @throws {OpdFollowUpError} BIZ_INVALID_FOLLOWUP_DATE if follow-up date is in the past
   *
   * @example
   * ```typescript
   * const followUp = await FollowUpService.scheduleFollowUp('tenant_1', {
   *   appointmentId: 'apt_123',
   *   followUpDate: new Date('2026-02-15'),
   *   followUpReason: 'Review blood sugar levels',
   * })
   * ```
   */
  static async scheduleFollowUp(
    tenantId: string,
    data: ScheduleFollowUp,
  ): Promise<FollowUpResponse> {
    try {
      validateFollowUpDate(data.followUpDate);

      const { db } = await getHospitalTenantContext(tenantId);

      const originating = await this.findOriginatingAppointment(
        db,
        tenantId,
        data.appointmentId,
      );
      await this.ensureNoExistingFollowUp(db, tenantId, data.appointmentId);

      const followUp = await FollowUpRepository.createFollowUpAppointment(
        tenantId,
        {
          appointmentId: data.appointmentId,
          patientId: originating.patientId,
          providerId: data.providerId ?? originating.providerId,
          departmentId: originating.departmentId,
          followUpDate: data.followUpDate,
          followUpReason: data.followUpReason,
        },
      );

      await this.updateConsultationNote(db, tenantId, data);

      return followUp;
    } catch (error) {
      if (error instanceof OpdFollowUpError) throw error;
      throw followUpDatabaseError("scheduleFollowUp");
    }
  }

  /**
   * Retrieves a paginated list of follow-up appointments.
   * Defaults to current date + upcoming 7 days when no date range is specified.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param query - Query filters: fromDate, toDate, status, providerId, page, pageSize
   * @returns Paginated FollowUpListResponse with items, total, page, pageSize
   *
   * @example
   * ```typescript
   * const list = await FollowUpService.getFollowUps('t1', { status: 'SCHEDULED', page: 1 })
   * ```
   */
  static async getFollowUps(
    tenantId: string,
    query: QueryFollowUps,
  ): Promise<FollowUpListResponse> {
    try {
      const enrichedQuery = this.enrichQueryWithDefaults(query);
      const { items, total } = await FollowUpRepository.findFollowUps(
        tenantId,
        enrichedQuery,
      );

      return {
        items,
        total,
        page: enrichedQuery.page,
        pageSize: enrichedQuery.pageSize,
      };
    } catch (error) {
      if (error instanceof OpdFollowUpError) throw error;
      throw followUpDatabaseError("getFollowUps");
    }
  }

  /**
   * Flags missed follow-ups (past due, still SCHEDULED) by updating status to NO_SHOW
   *
   * @param tenantId - Tenant identifier for isolation
   * @returns Count of follow-up appointments flagged as missed
   *
   * @example
   * ```typescript
   * const count = await FollowUpService.flagMissedFollowUps('tenant_1')
   * ```
   */
  static async flagMissedFollowUps(tenantId: string): Promise<number> {
    try {
      const missed = await FollowUpRepository.findMissedFollowUps(tenantId);
      if (missed.length === 0) return 0;

      const { db } = await getHospitalTenantContext(tenantId);
      const missedIds = missed.map((m) => m.appointmentId);

      const result = await db.appointment.updateMany({
        where: { tenantId, id: { in: missedIds }, isFollowUp: true },
        data: { status: MISSED_FOLLOWUP_STATUS },
      });

      return result.count;
    } catch (error) {
      if (error instanceof OpdFollowUpError) throw error;
      throw followUpDatabaseError("flagMissedFollowUps");
    }
  }

  /**
   * Marks reminder flags for follow-up appointments within 24 hours.
   * Delegates to FollowUpRepository.markReminders for the batch update.
   *
   * @param tenantId - Tenant identifier for isolation
   * @returns Count of follow-up appointments marked with reminders
   *
   * @example
   * ```typescript
   * const count = await FollowUpService.markReminders('tenant_1')
   * ```
   */
  static async markReminders(tenantId: string): Promise<number> {
    try {
      return await FollowUpRepository.markReminders(tenantId);
    } catch (error) {
      if (error instanceof OpdFollowUpError) throw error;
      throw followUpDatabaseError("markReminders");
    }
  }

  // ===========================================================================
  // PRIVATE HELPERS
  // ===========================================================================

  /**
   * Finds the originating appointment, validates it exists
   *
   * @param db - Prisma client from getHospitalTenantContext
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Originating appointment ID
   * @returns Appointment record with patientId, providerId, departmentId
   * @throws {OpdFollowUpError} NF_APPOINTMENT_NOT_FOUND if not found
   */
  private static async findOriginatingAppointment(
    db: { appointment: { findFirst: Function } },
    tenantId: string,
    appointmentId: string,
  ): Promise<{
    patientId: string;
    providerId: string;
    departmentId: string | null;
  }> {
    const appointment = await db.appointment.findFirst({
      where: { id: appointmentId, tenantId },
      select: {
        id: true,
        patientId: true,
        providerId: true,
        departmentId: true,
      },
    });

    if (!appointment) throw appointmentNotFoundError(appointmentId);

    return appointment;
  }

  /**
   * Ensures the originating appointment has no active (non-cancelled) follow-up
   *
   * @param db - Prisma client from getHospitalTenantContext
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Originating appointment ID to check
   * @throws {OpdFollowUpError} CONF_ALREADY_HAS_FOLLOWUP if follow-up exists
   */
  private static async ensureNoExistingFollowUp(
    db: { appointment: { findFirst: Function } },
    tenantId: string,
    appointmentId: string,
  ): Promise<void> {
    const existing = await db.appointment.findFirst({
      where: {
        tenantId,
        previousAppointmentId: appointmentId,
        isFollowUp: true,
        status: { not: "CANCELLED" },
      },
      select: { id: true },
    });

    if (existing) throw alreadyHasFollowUpError(appointmentId);
  }

  /**
   * Updates ConsultationNote with follow-up details (requiresFollowUp, date, reason).
   * Silently skips if no ConsultationNote exists yet.
   *
   * @param db - Prisma client from getHospitalTenantContext
   * @param tenantId - Tenant identifier for isolation
   * @param data - Follow-up data with appointmentId, followUpDate, followUpReason
   */
  private static async updateConsultationNote(
    db: { consultationNote: { findFirst: Function; update: Function } },
    tenantId: string,
    data: ScheduleFollowUp,
  ): Promise<void> {
    const note = await db.consultationNote.findFirst({
      where: { appointmentId: data.appointmentId, tenantId },
      select: { id: true },
    });

    if (!note) return;

    await db.consultationNote.update({
      where: { id: note.id },
      data: {
        requiresFollowUp: true,
        followUpDate: data.followUpDate,
        followUpReason: data.followUpReason ?? null,
      },
    });
  }

  /**
   * Enriches a follow-up query with default date range when not specified
   *
   * @param query - Original query parameters
   * @returns Query with fromDate/toDate defaults applied
   */
  private static enrichQueryWithDefaults(
    query: QueryFollowUps,
  ): QueryFollowUps {
    if (query.fromDate && query.toDate) return query;

    const { fromDate, toDate } = computeDefaultDateRange();

    return {
      ...query,
      fromDate: query.fromDate ?? fromDate,
      toDate: query.toDate ?? toDate,
    };
  }
}
