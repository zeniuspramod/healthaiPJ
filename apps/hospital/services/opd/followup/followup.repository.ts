/**
 * Follow-Up Repository
 *
 * Data access layer for the OPD Follow-Up domain.
 * Wraps the Appointment Prisma model filtered to isFollowUp=true for
 * follow-up scheduling, querying, missed flagging, and reminder marking.
 * Tenant isolation enforced on all queries.
 *
 * @module FollowUpRepository
 */

import { getHospitalTenantContext } from "@healthai/database";

import type { QueryFollowUps, FollowUpResponse } from "./followup.contract";
import { followUpDatabaseError } from "./followup.errors";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Status assigned to newly scheduled follow-up appointments */
const SCHEDULED_STATUS = "SCHEDULED";

/** Token prefix for follow-up queue tokens */
const FOLLOWUP_TOKEN_PREFIX = "FU";

/** Milliseconds in one day for date arithmetic */
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// =============================================================================
// TYPES
// =============================================================================

/** Data required to create a follow-up appointment */
export interface CreateFollowUpData {
  appointmentId: string;
  patientId: string;
  providerId: string;
  departmentId: string | null;
  followUpDate: Date;
  followUpReason?: string;
}

/** Raw appointment record shape used for mapping */
interface FollowUpRecord {
  id: string;
  patientId: string;
  providerId: string;
  providerName: string | null;
  appointmentDate: Date;
  status: string;
  previousAppointmentId: string | null;
  consultationType: string | null;
  followUpNotes: string | null;
  createdAt: Date;
}

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

/**
 * Generates a follow-up queue token in the format FU-{random}.
 *
 * @returns Formatted follow-up token string
 */
function generateFollowUpToken(): string {
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${FOLLOWUP_TOKEN_PREFIX}-${random}`;
}

/**
 * Resolves a patient display name from the patient table.
 *
 * @param db - Prisma client with patient model
 * @param tenantId - Tenant identifier for isolation
 * @param patientId - Patient ID to look up
 * @returns Patient display name or null if not found
 */
async function resolvePatientName(
  db: { patient: { findFirst: Function } },
  tenantId: string,
  patientId: string,
): Promise<string | null> {
  const patient = await db.patient.findFirst({
    where: { id: patientId, tenantId },
    select: { firstName: true, lastName: true },
  });

  if (!patient) return null;

  return (
    [patient.firstName, patient.lastName].filter(Boolean).join(" ") || null
  );
}

/**
 * Maps a raw Prisma appointment record to the FollowUpResponse contract shape.
 *
 * @param record - Raw Prisma appointment record
 * @param patientName - Resolved patient display name
 * @param reason - Optional follow-up reason override
 * @returns Mapped FollowUpResponse
 */
function toFollowUpResponse(
  record: FollowUpRecord,
  patientName: string | null,
  reason?: string | null,
): FollowUpResponse {
  return {
    id: record.id,
    appointmentId: record.id,
    patientId: record.patientId,
    patientName,
    providerId: record.providerId,
    providerName: record.providerName,
    followUpDate: record.appointmentDate,
    followUpReason: reason ?? record.followUpNotes ?? null,
    status: record.status,
    previousAppointmentId: record.previousAppointmentId,
    consultationType: record.consultationType,
    createdAt: record.createdAt,
  };
}

/**
 * Builds a Prisma where clause from follow-up query filters.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param query - Query filters (fromDate, toDate, status, providerId)
 * @returns Prisma-compatible where clause object
 */
function buildFollowUpWhereClause(
  tenantId: string,
  query: QueryFollowUps,
): Record<string, unknown> {
  const where: Record<string, unknown> = {
    tenantId,
    isFollowUp: true,
  };

  if (query.fromDate || query.toDate) {
    const dateFilter: Record<string, Date> = {};
    if (query.fromDate) dateFilter.gte = query.fromDate;
    if (query.toDate) dateFilter.lte = query.toDate;
    where.appointmentDate = dateFilter;
  }

  if (query.status) where.status = query.status;
  if (query.providerId) where.providerId = query.providerId;

  return where;
}

// =============================================================================
// REPOSITORY CLASS
// =============================================================================

/**
 * Follow-Up Repository — Data access layer for follow-up appointment operations
 *
 * Wraps the Appointment Prisma model filtered to isFollowUp=true.
 * All queries enforce tenant isolation via tenantId filtering.
 *
 * @class FollowUpRepository
 */
export class FollowUpRepository {
  /**
   * Creates a follow-up appointment linked to the originating appointment.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param data - Follow-up creation data including patient, provider, and scheduling details
   * @returns Created follow-up as FollowUpResponse
   * @throws {OpdFollowUpError} If the database operation fails
   *
   * @example
   * ```typescript
   * const followUp = await FollowUpRepository.createFollowUpAppointment('t1', {
   *   appointmentId: 'apt_123',
   *   patientId: 'pat_456',
   *   providerId: 'doc_789',
   *   departmentId: 'dept_1',
   *   followUpDate: new Date('2026-02-15'),
   *   followUpReason: 'Review blood sugar levels',
   * })
   * ```
   */
  static async createFollowUpAppointment(
    tenantId: string,
    data: CreateFollowUpData,
  ): Promise<FollowUpResponse> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      const record = await db.appointment.create({
        data: {
          tenantId,
          patientId: data.patientId,
          providerId: data.providerId,
          departmentId: data.departmentId,
          appointmentDate: data.followUpDate,
          startTime: data.followUpDate,
          endTime: data.followUpDate,
          isFollowUp: true,
          previousAppointmentId: data.appointmentId,
          status: SCHEDULED_STATUS,
          followUpNotes: data.followUpReason ?? null,
          tokenNumber: generateFollowUpToken(),
          bookingSource: "reception",
        },
      });

      const patientName = await resolvePatientName(
        db,
        tenantId,
        data.patientId,
      );

      return toFollowUpResponse(
        record as unknown as FollowUpRecord,
        patientName,
        data.followUpReason,
      );
    } catch (error) {
      if (error instanceof Error && error.name === "OpdFollowUpError")
        throw error;
      throw followUpDatabaseError("createFollowUpAppointment");
    }
  }

  /**
   * Finds follow-up appointments with optional filters and pagination.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param query - Query filters: fromDate, toDate, status, providerId, page, pageSize
   * @returns Paginated list of FollowUpResponse items with total count
   * @throws {OpdFollowUpError} If the database operation fails
   *
   * @example
   * ```typescript
   * const { items, total } = await FollowUpRepository.findFollowUps('t1', {
   *   status: 'SCHEDULED', page: 1, pageSize: 20,
   * })
   * ```
   */
  static async findFollowUps(
    tenantId: string,
    query: QueryFollowUps,
  ): Promise<{ items: FollowUpResponse[]; total: number }> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);
      const where = buildFollowUpWhereClause(tenantId, query);
      const skip = (query.page - 1) * query.pageSize;

      const [rawRecords, total] = await Promise.all([
        db.appointment.findMany({
          where,
          orderBy: { appointmentDate: "asc" },
          skip,
          take: query.pageSize,
        }),
        db.appointment.count({ where }),
      ]);

      const records = rawRecords as unknown as FollowUpRecord[];
      const items = await Promise.all(
        records.map(async (r) => {
          const name = await resolvePatientName(db, tenantId, r.patientId);
          return toFollowUpResponse(r, name);
        }),
      );

      return { items, total };
    } catch (error) {
      if (error instanceof Error && error.name === "OpdFollowUpError")
        throw error;
      throw followUpDatabaseError("findFollowUps");
    }
  }

  /**
   * Finds follow-up appointments that are past due and still SCHEDULED.
   *
   * @param tenantId - Tenant identifier for isolation
   * @returns Array of missed follow-up records with appointmentId
   * @throws {OpdFollowUpError} If the database operation fails
   *
   * @example
   * ```typescript
   * const missed = await FollowUpRepository.findMissedFollowUps('tenant_1')
   * ```
   */
  static async findMissedFollowUps(
    tenantId: string,
  ): Promise<{ appointmentId: string }[]> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);
      const now = new Date();

      const records = await db.appointment.findMany({
        where: {
          tenantId,
          isFollowUp: true,
          status: SCHEDULED_STATUS,
          appointmentDate: { lt: now },
        },
        select: { id: true },
      });

      return records.map((r: { id: string }) => ({ appointmentId: r.id }));
    } catch (error) {
      throw followUpDatabaseError("findMissedFollowUps");
    }
  }

  /**
   * Marks reminder flags for follow-up appointments within 24 hours.
   *
   * @param tenantId - Tenant identifier for isolation
   * @returns Count of follow-up appointments marked with reminders
   * @throws {OpdFollowUpError} If the database operation fails
   *
   * @example
   * ```typescript
   * const count = await FollowUpRepository.markReminders('tenant_1')
   * ```
   */
  static async markReminders(tenantId: string): Promise<number> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);
      const now = new Date();
      const tomorrow = new Date(now.getTime() + MS_PER_DAY);

      const result = await db.appointment.updateMany({
        where: {
          tenantId,
          isFollowUp: true,
          status: SCHEDULED_STATUS,
          appointmentDate: { gte: now, lte: tomorrow },
          reminderSent: false,
        },
        data: { reminderSent: true },
      });

      return result.count;
    } catch (error) {
      throw followUpDatabaseError("markReminders");
    }
  }
}
