/**
 * Queue Repository
 * Location: apps/hospital/services/opd/queue/queue.repository.ts
 *
 * Data access layer for the OPD Queue domain.
 * Wraps QueueToken Prisma model for queue management operations.
 * CRUD only — no business logic. Tenant isolation enforced on all queries.
 *
 * @module QueueRepository
 */

import { getHospitalTenantContext } from "@healthai/database";

import type { QueueTokenResponse } from "./queue.contract";
import { queueDatabaseError } from "./queue.errors";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Priority ordering for queue sorting: emergency first, then urgent, then normal */
const PRIORITY_ORDER: Record<string, number> = {
  emergency: 0,
  urgent: 1,
  normal: 2,
} as const;

// =============================================================================
// TYPES
// =============================================================================

/** Raw QueueToken record shape from Prisma */
interface QueueTokenRecord {
  id: string;
  tokenNumber: string;
  displayToken: string;
  patientId: string;
  patientName: string | null;
  providerId: string | null;
  providerName: string | null;
  departmentId: string | null;
  queueType: string;
  status: string;
  priority: string;
  isEmergency: boolean;
  isPriority: boolean;
  counterNumber: string | null;
  estimatedWaitTime: number | null;
  issueTime: Date;
  calledAt: Date | null;
  completedAt: Date | null;
}

/** Filter criteria for querying queue tokens */
interface QueueTokenFilters {
  queueType?: string;
  departmentId?: string;
  providerId?: string;
  status?: string;
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Maps a raw QueueToken Prisma record to the contract response shape
 *
 * @param record - Raw Prisma QueueToken record
 * @returns Mapped QueueTokenResponse (without computed fields)
 */
function toQueueTokenResponse(record: QueueTokenRecord): QueueTokenResponse {
  return {
    id: record.id,
    tokenNumber: record.tokenNumber,
    displayToken: record.displayToken,
    patientId: record.patientId,
    patientName: record.patientName,
    providerId: record.providerId,
    providerName: record.providerName,
    departmentId: record.departmentId,
    queueType: record.queueType,
    status: record.status,
    priority: record.priority,
    isEmergency: record.isEmergency,
    isPriority: record.isPriority,
    counterNumber: record.counterNumber,
    estimatedWaitMinutes: record.estimatedWaitTime,
    isDelayed: false,
    issueTime: record.issueTime,
    calledAt: record.calledAt,
    completedAt: record.completedAt,
  };
}

/**
 * Builds the Prisma where clause from filter criteria
 *
 * @param tenantId - Tenant identifier for isolation
 * @param queueDate - Date to filter tokens for
 * @param filters - Optional filter criteria
 * @returns Prisma where clause object
 */
function buildWhereClause(
  tenantId: string,
  queueDate: Date,
  filters?: QueueTokenFilters,
): Record<string, unknown> {
  const where: Record<string, unknown> = { tenantId, queueDate };

  if (filters?.queueType) where.queueType = filters.queueType;
  if (filters?.departmentId) where.departmentId = filters.departmentId;
  if (filters?.providerId) where.providerId = filters.providerId;
  if (filters?.status) where.status = filters.status;

  return where;
}

/**
 * Returns the start of the given day (midnight UTC)
 *
 * @param date - Date to normalize
 * @returns Date set to 00:00:00.000 UTC
 */
function getStartOfDay(date: Date = new Date()): Date {
  const start = new Date(date);
  start.setUTCHours(0, 0, 0, 0);
  return start;
}

/**
 * Sorts tokens by priority (emergency > urgent > normal), then by issueTime (FIFO)
 *
 * @param tokens - Array of queue token responses to sort
 * @returns Sorted array (mutates in place for performance)
 */
function sortByPriorityAndTime(
  tokens: QueueTokenResponse[],
): QueueTokenResponse[] {
  return tokens.sort((a, b) => {
    const priorityDiff =
      (PRIORITY_ORDER[a.priority] ?? 2) - (PRIORITY_ORDER[b.priority] ?? 2);
    if (priorityDiff !== 0) return priorityDiff;
    return a.issueTime.getTime() - b.issueTime.getTime();
  });
}

// =============================================================================
// REPOSITORY
// =============================================================================

/**
 * Queue Repository — Data access layer for OPD queue token operations
 *
 * Wraps the QueueToken Prisma model. All queries enforce tenant isolation
 * via tenantId filtering and scope to the current date.
 *
 * @class QueueRepository
 */
export class QueueRepository {
  /**
   * Finds all tokens for a given date, grouped by status
   *
   * @param tenantId - Tenant identifier for isolation
   * @param date - Date to query (defaults to today)
   * @param filters - Optional filter criteria (queueType, departmentId, providerId)
   * @returns Object with tokens grouped by status, each sorted by priority + FIFO
   *
   * @example
   * ```typescript
   * const grouped = await QueueRepository.findTodayTokens('tenant1')
   * console.log(grouped.waiting.length)
   * ```
   */
  static async findTodayTokens(
    tenantId: string,
    date?: Date,
    filters?: QueueTokenFilters,
  ): Promise<Record<string, QueueTokenResponse[]>> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);
      const queueDate = getStartOfDay(date);
      const where = buildWhereClause(tenantId, queueDate, filters);

      const tokens = (await db.queueToken.findMany({
        where,
        orderBy: [{ issueTime: "asc" }],
      })) as unknown as QueueTokenRecord[];

      const mapped = tokens.map(toQueueTokenResponse);
      const grouped: Record<string, QueueTokenResponse[]> = {
        waiting: [],
        called: [],
        in_consultation: [],
        completed: [],
        cancelled: [],
        no_show: [],
      };

      for (const token of mapped) {
        const group = grouped[token.status];
        if (group) group.push(token);
      }

      // Sort waiting tokens by priority ordering
      sortByPriorityAndTime(grouped.waiting);

      return grouped;
    } catch (error) {
      if (error instanceof Error && error.name === "OpdQueueError") throw error;
      throw queueDatabaseError("findTodayTokens");
    }
  }

  /**
   * Finds a single queue token by ID with tenant isolation
   *
   * @param tenantId - Tenant identifier for isolation
   * @param tokenId - Queue token ID to find
   * @returns Queue token response or null if not found
   *
   * @example
   * ```typescript
   * const token = await QueueRepository.findById('tenant1', 'token123')
   * ```
   */
  static async findById(
    tenantId: string,
    tokenId: string,
  ): Promise<QueueTokenResponse | null> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      const token = (await db.queueToken.findFirst({
        where: { id: tokenId, tenantId },
      })) as unknown as QueueTokenRecord | null;

      if (!token) return null;
      return toQueueTokenResponse(token);
    } catch (error) {
      if (error instanceof Error && error.name === "OpdQueueError") throw error;
      throw queueDatabaseError("findById");
    }
  }

  /**
   * Updates a queue token's status and related timestamp fields
   *
   * @param tenantId - Tenant identifier for isolation
   * @param tokenId - Queue token ID to update
   * @param status - New status value
   * @param extras - Additional fields to update (counterNumber, calledBy, etc.)
   * @returns Updated queue token response
   *
   * @example
   * ```typescript
   * const updated = await QueueRepository.updateStatus('t1', 'tok1', 'called', { calledBy: 'user1' })
   * ```
   */
  static async updateStatus(
    tenantId: string,
    tokenId: string,
    status: string,
    extras?: Record<string, unknown>,
  ): Promise<QueueTokenResponse> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);
      const now = new Date();
      const data: Record<string, unknown> = { status, ...extras };

      if (status === "called") data.calledAt = now;
      if (status === "in_consultation") data.consultationStart = now;
      if (status === "completed") {
        data.completedAt = now;
        data.consultationEnd = now;
      }

      const updated = (await db.queueToken.update({
        where: { id: tokenId },
        data,
      })) as unknown as QueueTokenRecord;

      return toQueueTokenResponse(updated);
    } catch (error) {
      if (error instanceof Error && error.name === "OpdQueueError") throw error;
      throw queueDatabaseError("updateStatus");
    }
  }

  /**
   * Finds the next waiting token for a provider, ordered by priority then FIFO
   *
   * @param tenantId - Tenant identifier for isolation
   * @param providerId - Provider ID to find next token for
   * @param date - Date to query (defaults to today)
   * @returns Highest-priority waiting token or null if none
   *
   * @example
   * ```typescript
   * const next = await QueueRepository.findNextWaiting('t1', 'doc1')
   * ```
   */
  static async findNextWaiting(
    tenantId: string,
    providerId: string,
    date?: Date,
  ): Promise<QueueTokenResponse | null> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);
      const queueDate = getStartOfDay(date);

      const tokens = (await db.queueToken.findMany({
        where: { tenantId, queueDate, providerId, status: "waiting" },
        orderBy: [{ issueTime: "asc" }],
      })) as unknown as QueueTokenRecord[];

      if (tokens.length === 0) return null;

      const mapped = tokens.map(toQueueTokenResponse);
      sortByPriorityAndTime(mapped);

      return mapped[0] ?? null;
    } catch (error) {
      if (error instanceof Error && error.name === "OpdQueueError") throw error;
      throw queueDatabaseError("findNextWaiting");
    }
  }

  /**
   * Computes the average consultation duration for a provider on a given date
   *
   * Uses completed tokens with both consultationStart and consultationEnd timestamps
   * to calculate the mean duration in minutes.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param providerId - Provider ID to compute average for
   * @param date - Date to query (defaults to today)
   * @returns Average consultation duration in minutes, or null if no data
   *
   * @example
   * ```typescript
   * const avgMinutes = await QueueRepository.computeAverageConsultationDuration('t1', 'doc1')
   * ```
   */
  static async computeAverageConsultationDuration(
    tenantId: string,
    providerId: string,
    date?: Date,
  ): Promise<number | null> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);
      const queueDate = getStartOfDay(date);

      const completed = (await db.queueToken.findMany({
        where: {
          tenantId,
          queueDate,
          providerId,
          status: "completed",
          consultationStart: { not: null },
          consultationEnd: { not: null },
        },
        select: { consultationStart: true, consultationEnd: true },
      })) as { consultationStart: Date | null; consultationEnd: Date | null }[];

      if (completed.length === 0) return null;

      const totalMinutes = completed.reduce((sum, record) => {
        const start = record.consultationStart!.getTime();
        const end = record.consultationEnd!.getTime();
        return sum + (end - start) / 60_000;
      }, 0);

      return Math.round(totalMinutes / completed.length);
    } catch (error) {
      if (error instanceof Error && error.name === "OpdQueueError") throw error;
      throw queueDatabaseError("computeAverageConsultationDuration");
    }
  }
}
