/**
 * Referral Repository
 *
 * Data access layer for the OPD Referral domain.
 * Wraps the Referral Prisma model (referrals-triage.prisma) for outgoing
 * referral operations. CRUD only — no business logic.
 * Tenant isolation enforced on all queries.
 *
 * @module ReferralRepository
 */

import { getHospitalTenantContext } from "@healthai/database";

import type { QueryReferrals, ReferralResponse } from "./referral.contract";
import { referralDatabaseError } from "./referral.errors";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Referral direction for OPD-originated referrals */
const OUTGOING_DIRECTION = "outgoing";

/** Default status for newly created referrals */
const PENDING_STATUS = "pending";

/** Default specialty when none is specified */
const DEFAULT_SPECIALTY = "General";

/** Year multiplier for referral number generation */
const REFERRAL_NUMBER_PREFIX = "REF";

// =============================================================================
// TYPES
// =============================================================================

/** Raw Prisma Referral record shape used for mapping */
interface ReferralRecord {
  id: string;
  tenantId: string;
  referralNumber: string;
  referralDirection: string;
  patientId: string;
  patientName: string;
  referredToSpecialty: string | null;
  referredToFacility: string | null;
  referredToDoctor: string | null;
  referredByDoctorId: string | null;
  referralReason: string;
  urgency: string;
  clinicalSummary: string | null;
  status: string;
  referralDate: Date;
  specialtyRequired: string;
  isEmergency: boolean;
  createdAt: Date;
}

/** Data required to create an outgoing referral */
export interface CreateReferralData {
  patientId: string;
  patientName: string;
  providerId: string;
  referralType: string;
  referredToSpecialty?: string;
  targetDepartmentId?: string;
  referredToFacility?: string;
  referredToDoctor?: string;
  reason: string;
  urgency: string;
  clinicalSummary?: string;
}

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

/**
 * Maps a raw Prisma Referral record to the ReferralResponse contract shape.
 *
 * @param record - Raw Prisma Referral record
 * @returns Mapped ReferralResponse
 */
function toReferralResponse(record: ReferralRecord): ReferralResponse {
  return {
    id: record.id,
    referralNumber: record.referralNumber,
    appointmentId: null,
    patientId: record.patientId,
    patientName: record.patientName,
    referralType: record.referredToFacility ? "external" : "internal",
    referredToSpecialty: record.referredToSpecialty,
    referredToFacility: record.referredToFacility,
    referredToDoctor: record.referredToDoctor,
    referredByDoctorId: record.referredByDoctorId,
    referralReason: record.referralReason,
    urgency: record.urgency,
    clinicalSummary: record.clinicalSummary,
    status: record.status,
    referralDate: record.referralDate,
    createdAt: record.createdAt,
  };
}

/**
 * Generates a unique referral number in the format REF-{YYYY}-{random}.
 *
 * @returns Formatted referral number string
 *
 * @example
 * ```typescript
 * const num = generateReferralNumber()
 * // "REF-2026-a3f7b2"
 * ```
 */
function generateReferralNumber(): string {
  const year = new Date().getFullYear();
  const random = Math.random().toString(36).substring(2, 8);
  return `${REFERRAL_NUMBER_PREFIX}-${year}-${random}`;
}

/**
 * Builds a Prisma where clause from referral query filters.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param filters - Optional query filters (status, providerId)
 * @returns Prisma-compatible where clause object
 */
function buildReferralWhereClause(
  tenantId: string,
  filters?: Partial<QueryReferrals>,
): Record<string, unknown> {
  const where: Record<string, unknown> = {
    tenantId,
    referralDirection: OUTGOING_DIRECTION,
  };

  if (filters?.status) {
    where.status = filters.status;
  } else {
    where.status = PENDING_STATUS;
  }

  if (filters?.providerId) {
    where.referredByDoctorId = filters.providerId;
  }

  return where;
}

// =============================================================================
// REPOSITORY CLASS
// =============================================================================

/**
 * Referral Repository — Data access layer for outgoing referral operations
 *
 * Wraps the Referral Prisma model filtered to referralDirection="outgoing".
 * All queries enforce tenant isolation via tenantId filtering.
 *
 * @class ReferralRepository
 */
export class ReferralRepository {
  /**
   * Creates a new outgoing referral record.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param data - Referral creation data including patient and target details
   * @returns Created referral as ReferralResponse
   * @throws {OpdReferralError} If the database operation fails
   */
  static async createReferral(
    tenantId: string,
    data: CreateReferralData,
  ): Promise<ReferralResponse> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);
      const specialty = data.referredToSpecialty ?? DEFAULT_SPECIALTY;

      const record = (await db.referral.create({
        data: {
          tenantId,
          referralDirection: OUTGOING_DIRECTION,
          patientId: data.patientId,
          patientName: data.patientName,
          referredByDoctorId: data.providerId,
          referredToSpecialty: data.referredToSpecialty ?? null,
          referredToFacility: data.referredToFacility ?? null,
          referredToDoctor: data.referredToDoctor ?? null,
          referralNumber: generateReferralNumber(),
          referralReason: data.reason,
          clinicalSummary: data.clinicalSummary ?? null,
          specialtyRequired: specialty,
          urgency: data.urgency,
          isEmergency: data.urgency === "emergency",
          status: PENDING_STATUS,
        },
      })) as unknown as ReferralRecord;

      return toReferralResponse(record);
    } catch (error) {
      if (error instanceof Error && error.name === "OpdReferralError")
        throw error;
      throw referralDatabaseError("createReferral");
    }
  }

  /**
   * Finds pending outgoing referrals with optional filters and pagination.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param query - Query filters: status, providerId, pagination
   * @returns Paginated list of ReferralResponse items with total count
   * @throws {OpdReferralError} If the database operation fails
   */
  static async findPendingReferrals(
    tenantId: string,
    query: QueryReferrals,
  ): Promise<{ items: ReferralResponse[]; total: number }> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);
      const where = buildReferralWhereClause(tenantId, query);
      const skip = (query.page - 1) * query.pageSize;

      const [rawRecords, total] = await Promise.all([
        db.referral.findMany({
          where,
          orderBy: { referralDate: "desc" },
          skip,
          take: query.pageSize,
        }),
        db.referral.count({ where }),
      ]);

      const records = rawRecords as unknown as ReferralRecord[];
      const items = records.map(toReferralResponse);

      return { items, total };
    } catch (error) {
      if (error instanceof Error && error.name === "OpdReferralError")
        throw error;
      throw referralDatabaseError("findPendingReferrals");
    }
  }
}
