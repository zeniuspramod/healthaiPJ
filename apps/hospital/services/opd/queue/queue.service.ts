/**
 * Queue Service
 * Location: apps/hospital/services/opd/queue/queue.service.ts
 *
 * Business logic for OPD queue management including today's queue retrieval
 * with wait time estimates, call-next selection, status transitions,
 * delay detection, and near-turn notification flagging.
 *
 * Priority ordering: emergency > urgent > normal, FIFO within each level.
 * Delay detection: isDelayed = (now - issueTime) > (estimatedWait + 15min).
 *
 * @module QueueService
 */

import { getHospitalTenantContext } from "@healthai/database";

import type {
  QueryQueue,
  CallNextRequest,
  UpdateTokenStatus,
  QueueTokenResponse,
  QueueDashboardResponse,
} from "./queue.contract";
import { DELAY_THRESHOLD_MINUTES, NEAR_TURN_THRESHOLD } from "./queue.contract";
import {
  tokenNotFoundError,
  invalidTransitionError,
  noWaitingTokensError,
  patientNotFoundError,
  walkInRegistrationFailedError,
} from "./queue.errors";
import { QueueRepository } from "./queue.repository";
import type { RegisterWalkIn } from "./walkin.contract";
import {
  determineWalkInPriority,
  generateWalkInToken,
  buildWalkInAppointmentData,
  buildWalkInTokenData,
} from "./queue.walkin-helpers";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Default average consultation duration in minutes when no data is available */
const DEFAULT_AVG_DURATION_MINUTES = 15;

/** Milliseconds per minute for time calculations */
const MS_PER_MINUTE = 60_000;

/** Valid token status transitions: current → allowed next statuses */
const VALID_TOKEN_TRANSITIONS: Record<string, string[]> = {
  waiting: ["called", "cancelled", "no_show"],
  called: ["in_consultation", "waiting", "cancelled", "no_show"],
  in_consultation: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
  no_show: [],
} as const;

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Computes estimated wait minutes for a token based on queue position and avg duration
 *
 * @param position - Zero-based position in the priority-sorted waiting queue
 * @param avgDuration - Average consultation duration in minutes
 * @returns Estimated wait time in minutes
 */
function computeEstimatedWait(position: number, avgDuration: number): number {
  return position * avgDuration;
}

/**
 * Determines if a waiting token is delayed beyond the threshold
 *
 * A token is delayed when: (now - issueTime) > (estimatedWait + DELAY_THRESHOLD_MINUTES)
 *
 * @param issueTime - When the token was issued
 * @param estimatedWaitMinutes - Estimated wait time in minutes
 * @param now - Current timestamp
 * @returns True if the token is delayed
 */
function isTokenDelayed(
  issueTime: Date,
  estimatedWaitMinutes: number,
  now: Date,
): boolean {
  const elapsedMinutes = (now.getTime() - issueTime.getTime()) / MS_PER_MINUTE;
  return elapsedMinutes > estimatedWaitMinutes + DELAY_THRESHOLD_MINUTES;
}

/**
 * Enriches waiting tokens with estimated wait times and delay flags
 *
 * @param tokens - Array of waiting tokens (already priority-sorted)
 * @param avgDuration - Average consultation duration in minutes
 * @returns Enriched tokens with estimatedWaitMinutes and isDelayed computed
 */
function enrichWaitingTokens(
  tokens: QueueTokenResponse[],
  avgDuration: number,
): QueueTokenResponse[] {
  const now = new Date();

  return tokens.map((token, index) => {
    const estimatedWaitMinutes = computeEstimatedWait(index, avgDuration);
    return {
      ...token,
      estimatedWaitMinutes,
      isDelayed: isTokenDelayed(token.issueTime, estimatedWaitMinutes, now),
    };
  });
}

/**
 * Computes dashboard summary metrics from grouped tokens
 *
 * @param grouped - Tokens grouped by status
 * @returns Summary object with totalToday, waitingCount, avgWaitMinutes, longestWaitMinutes
 */
function computeSummary(
  grouped: Record<string, QueueTokenResponse[]>,
): QueueDashboardResponse["summary"] {
  const allTokens = Object.values(grouped).flat();
  const waitingTokens = grouped.waiting ?? [];
  const completedTokens = grouped.completed ?? [];

  const avgWaitMinutes = computeAvgActualWait(completedTokens);
  const longestWaitMinutes = computeLongestWait(waitingTokens);

  return {
    totalToday: allTokens.length,
    waitingCount: waitingTokens.length,
    avgWaitMinutes,
    longestWaitMinutes,
  };
}

/**
 * Computes average actual wait time from completed tokens
 *
 * @param completedTokens - Array of completed queue tokens
 * @returns Average wait in minutes or null if no data
 */
function computeAvgActualWait(
  completedTokens: QueueTokenResponse[],
): number | null {
  const withCalledAt = completedTokens.filter((t) => t.calledAt !== null);
  if (withCalledAt.length === 0) return null;

  const totalMinutes = withCalledAt.reduce((sum, t) => {
    const waitMs = t.calledAt!.getTime() - t.issueTime.getTime();
    return sum + waitMs / MS_PER_MINUTE;
  }, 0);

  return Math.round(totalMinutes / withCalledAt.length);
}

/**
 * Computes the longest current wait time among waiting tokens
 *
 * @param waitingTokens - Array of waiting queue tokens
 * @returns Longest wait in minutes or null if no waiting tokens
 */
function computeLongestWait(
  waitingTokens: QueueTokenResponse[],
): number | null {
  if (waitingTokens.length === 0) return null;

  const now = new Date();
  const waits = waitingTokens.map(
    (t) => (now.getTime() - t.issueTime.getTime()) / MS_PER_MINUTE,
  );

  return Math.round(Math.max(...waits));
}

/**
 * Validates that a token status transition is allowed
 *
 * @param currentStatus - Current token status
 * @param targetStatus - Desired target status
 * @throws {OpdQueueError} If the transition is not allowed
 */
function validateTransition(currentStatus: string, targetStatus: string): void {
  const allowed = VALID_TOKEN_TRANSITIONS[currentStatus];
  if (!allowed || !allowed.includes(targetStatus)) {
    throw invalidTransitionError(currentStatus, targetStatus);
  }
}

/** Raw QueueToken record shape returned from Prisma create */
interface RawQueueTokenRecord {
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

/**
 * Maps a raw Prisma QueueToken record to the contract QueueTokenResponse shape
 *
 * @param record - Raw Prisma QueueToken record from create/update
 * @returns Mapped QueueTokenResponse with computed defaults
 */
function mapTokenToResponse(record: RawQueueTokenRecord): QueueTokenResponse {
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

// =============================================================================
// SERVICE
// =============================================================================

/**
 * Queue Service — Business logic for OPD queue management
 *
 * Manages the real-time OPD queue including token retrieval with wait time
 * estimates, call-next selection by priority, status transitions with
 * validation, and near-turn notification flagging.
 *
 * @class QueueService
 */
export class QueueService {
  /**
   * Fetches today's queue grouped by status with wait time estimates and delay flags
   *
   * @param tenantId - Tenant identifier for isolation
   * @param filters - Optional filter criteria (date, queueType, departmentId, providerId, status)
   * @returns Dashboard response with grouped tokens and summary metrics
   *
   * @example
   * ```typescript
   * const dashboard = await QueueService.getTodayQueue('t1', { queueType: 'opd' })
   * console.log(dashboard.summary.waitingCount)
   * ```
   */
  static async getTodayQueue(
    tenantId: string,
    filters: QueryQueue,
  ): Promise<QueueDashboardResponse> {
    const grouped = await QueueRepository.findTodayTokens(
      tenantId,
      filters.date,
      filters,
    );

    const avgDuration = await this.resolveAvgDuration(tenantId, filters);

    grouped.waiting = enrichWaitingTokens(grouped.waiting ?? [], avgDuration);

    return {
      waiting: grouped.waiting ?? [],
      called: grouped.called ?? [],
      inConsultation: grouped.in_consultation ?? [],
      completed: grouped.completed ?? [],
      summary: computeSummary(grouped),
    };
  }

  /**
   * Calls the next highest-priority waiting token for a provider
   *
   * Selects the token that would be first in priority ordering
   * (emergency > urgent > normal, FIFO within each level) and
   * transitions it to "called" status.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param data - Call-next request with providerId and optional counterNumber
   * @returns Updated token response with "called" status
   * @throws {OpdQueueError} If no waiting tokens exist for the provider
   *
   * @example
   * ```typescript
   * const called = await QueueService.callNext('t1', { providerId: 'doc1', counterNumber: 'R-3' })
   * ```
   */
  static async callNext(
    tenantId: string,
    data: CallNextRequest,
  ): Promise<QueueTokenResponse> {
    const nextToken = await QueueRepository.findNextWaiting(
      tenantId,
      data.providerId,
    );

    if (!nextToken) throw noWaitingTokensError(data.providerId);

    const updated = await QueueRepository.updateStatus(
      tenantId,
      nextToken.id,
      "called",
      { counterNumber: data.counterNumber ?? null },
    );

    await this.flagNearTurnTokens(tenantId, data.providerId);

    return updated;
  }

  /**
   * Updates a token's status with transition validation
   *
   * Validates the transition is allowed before applying the update.
   * Records timestamps automatically (calledAt, consultationStart, completedAt).
   *
   * @param tenantId - Tenant identifier for isolation
   * @param tokenId - Queue token ID to update
   * @param data - Status update request with target status and optional counterNumber
   * @returns Updated token response
   * @throws {OpdQueueError} If token not found or transition is invalid
   *
   * @example
   * ```typescript
   * const updated = await QueueService.updateTokenStatus('t1', 'tok1', { status: 'in_consultation' })
   * ```
   */
  static async updateTokenStatus(
    tenantId: string,
    tokenId: string,
    data: UpdateTokenStatus,
  ): Promise<QueueTokenResponse> {
    const token = await QueueRepository.findById(tenantId, tokenId);
    if (!token) throw tokenNotFoundError(tokenId);

    validateTransition(token.status, data.status);

    return QueueRepository.updateStatus(tenantId, tokenId, data.status, {
      counterNumber: data.counterNumber ?? token.counterNumber,
    });
  }

  /**
   * Calculates estimated wait time for a specific token
   *
   * Determines the token's position in the priority-sorted waiting queue
   * and multiplies by the provider's average consultation duration.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param tokenId - Queue token ID to calculate wait for
   * @returns Estimated wait time in minutes
   * @throws {OpdQueueError} If token not found
   *
   * @example
   * ```typescript
   * const waitMinutes = await QueueService.calculateWaitTime('t1', 'tok1')
   * ```
   */
  static async calculateWaitTime(
    tenantId: string,
    tokenId: string,
  ): Promise<number> {
    const token = await QueueRepository.findById(tenantId, tokenId);
    if (!token) throw tokenNotFoundError(tokenId);
    if (token.status !== "waiting") return 0;

    const grouped = await QueueRepository.findTodayTokens(tenantId);
    const waitingTokens = grouped.waiting ?? [];

    const position = waitingTokens.findIndex((t) => t.id === tokenId);
    if (position === -1) return 0;

    const avgDuration = await this.resolveAvgDurationForProvider(
      tenantId,
      token.providerId,
    );

    return computeEstimatedWait(position, avgDuration);
  }

  /**
   * Flags tokens within NEAR_TURN_THRESHOLD positions of being called
   * for near-turn notification dispatch
   *
   * Updates the smsNotificationSent flag and timestamp on tokens that
   * haven't been notified yet and are within 3 positions of being called.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param providerId - Provider ID whose queue to check
   *
   * @example
   * ```typescript
   * await QueueService.flagNearTurnTokens('t1', 'doc1')
   * ```
   */
  static async flagNearTurnTokens(
    tenantId: string,
    providerId: string,
  ): Promise<void> {
    const { db } = await getHospitalTenantContext(tenantId);
    const grouped = await QueueRepository.findTodayTokens(tenantId, undefined, {
      providerId,
    });

    const waitingTokens = grouped.waiting ?? [];
    const nearTurnTokens = waitingTokens.slice(0, NEAR_TURN_THRESHOLD);
    const now = new Date();

    for (const token of nearTurnTokens) {
      await db.queueToken.update({
        where: { id: token.id },
        data: {
          smsNotificationSent: true,
          smsNotificationSentAt: now,
        },
      });
    }
  }

  /**
   * Registers a walk-in patient by creating an Appointment and QueueToken atomically
   *
   * Creates an Appointment with bookingSource="walk_in" and status=CHECKED_IN,
   * generates a QueueToken with priority based on patient criteria, and links
   * them via queueTokenId. Uses a database transaction for atomicity.
   *
   * Priority logic (Requirements 6.2, 6.3):
   * - Emergency complaint → priority "emergency"
   * - Senior citizen / pregnant / disabled → priority "urgent", isPriority=true
   * - Otherwise → priority "normal"
   *
   * @param tenantId - Tenant identifier for isolation
   * @param data - Walk-in registration data with patient criteria flags
   * @returns Created QueueToken mapped to QueueTokenResponse
   * @throws {OpdQueueError} NF_PATIENT_NOT_FOUND if patient does not exist
   * @throws {OpdQueueError} BIZ_WALKIN_REGISTRATION_FAILED on transaction failure
   *
   * @example
   * ```typescript
   * const token = await QueueService.registerWalkIn('t1', {
   *   patientId: 'pat_123',
   *   providerId: 'doc_456',
   *   consultationType: 'opd',
   *   isEmergency: false,
   *   isSeniorCitizen: true,
   * })
   * ```
   */
  static async registerWalkIn(
    tenantId: string,
    data: RegisterWalkIn,
  ): Promise<QueueTokenResponse> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      const patient = await db.patient.findFirst({
        where: { id: data.patientId, tenantId },
        select: { id: true, firstName: true, lastName: true },
      });
      if (!patient) throw patientNotFoundError(data.patientId);

      const priority = determineWalkInPriority(data);
      const patientName = [patient.firstName, patient.lastName]
        .filter(Boolean)
        .join(" ");

      const providerName = await this.resolveProviderName(
        db,
        tenantId,
        data.providerId,
      );

      return this.executeWalkInTransaction(
        db,
        tenantId,
        data,
        priority,
        patientName,
        providerName,
      );
    } catch (error) {
      if (error instanceof Error && error.name === "OpdQueueError") throw error;
      throw walkInRegistrationFailedError("Transaction failed");
    }
  }

  // ===========================================================================
  // PRIVATE HELPERS
  // ===========================================================================

  /**
   * Resolves a provider's display name from the StaffMember table
   *
   * @param db - Prisma client instance
   * @param tenantId - Tenant identifier for isolation
   * @param providerId - Provider ID to look up
   * @returns Provider display name or null if not found
   */
  private static async resolveProviderName(
    db: { staffMember: { findFirst: Function } },
    tenantId: string,
    providerId: string,
  ): Promise<string | null> {
    const provider = await db.staffMember.findFirst({
      where: { id: providerId, tenantId },
      select: { firstName: true, lastName: true },
    });
    if (!provider) return null;
    return [provider.firstName, provider.lastName].filter(Boolean).join(" ");
  }

  /**
   * Executes the walk-in registration transaction (Appointment + QueueToken creation)
   *
   * @param db - Prisma client instance
   * @param tenantId - Tenant identifier for isolation
   * @param data - Walk-in registration data
   * @param priority - Resolved priority from patient criteria
   * @param patientName - Patient display name
   * @param providerName - Provider display name (nullable)
   * @returns Created QueueToken mapped to QueueTokenResponse
   */
  private static async executeWalkInTransaction(
    db: { $transaction: Function },
    tenantId: string,
    data: RegisterWalkIn,
    priority: { priority: string; isEmergency: boolean; isPriority: boolean },
    patientName: string,
    providerName: string | null,
  ): Promise<QueueTokenResponse> {
    const now = new Date();
    const queueDate = new Date(now);
    queueDate.setUTCHours(0, 0, 0, 0);

    const result = await (db.$transaction as Function)(
      async (
        tx: Record<
          string,
          { create: Function; update: Function; count: Function }
        >,
      ) => {
        const sequence = await this.getNextWalkInSequence(
          tx,
          tenantId,
          queueDate,
          priority.isEmergency,
        );

        const token = generateWalkInToken(priority.isEmergency, sequence);

        const appointment = await tx.appointment.create({
          data: buildWalkInAppointmentData(tenantId, data, now),
        });

        const queueToken = await tx.queueToken.create({
          data: buildWalkInTokenData(
            tenantId,
            data,
            token,
            priority,
            appointment.id,
            sequence,
            queueDate,
            now,
            patientName,
            providerName,
          ),
        });

        await tx.appointment.update({
          where: { id: appointment.id },
          data: { queueTokenId: queueToken.id, tokenNumber: token.tokenNumber },
        });

        return queueToken;
      },
    );

    return mapTokenToResponse(result);
  }

  /**
   * Gets the next token sequence number within a transaction
   *
   * @param tx - Prisma transaction client
   * @param tenantId - Tenant identifier for isolation
   * @param queueDate - Start of today (midnight UTC)
   * @param isEmergency - Whether to query emergency or OPD queue type
   * @returns Next sequence number for the queue type
   */
  private static async getNextWalkInSequence(
    tx: Record<string, { count: Function }>,
    tenantId: string,
    queueDate: Date,
    isEmergency: boolean,
  ): Promise<number> {
    const queueType = isEmergency ? "emergency" : "opd";
    const endOfDay = new Date(queueDate);
    endOfDay.setUTCHours(23, 59, 59, 999);

    const count = await tx.queueToken.count({
      where: {
        tenantId,
        queueType,
        queueDate: { gte: queueDate, lte: endOfDay },
      },
    });

    return count + 1;
  }

  /**
   * Resolves average consultation duration for the filtered provider or globally
   *
   * @param tenantId - Tenant identifier
   * @param filters - Query filters that may contain a providerId
   * @returns Average duration in minutes or default fallback
   */
  private static async resolveAvgDuration(
    tenantId: string,
    filters: QueryQueue,
  ): Promise<number> {
    return this.resolveAvgDurationForProvider(tenantId, filters.providerId);
  }

  /**
   * Resolves average consultation duration for a specific provider
   *
   * Falls back to DEFAULT_AVG_DURATION_MINUTES when no completed consultations exist.
   *
   * @param tenantId - Tenant identifier
   * @param providerId - Optional provider ID
   * @returns Average duration in minutes
   */
  private static async resolveAvgDurationForProvider(
    tenantId: string,
    providerId?: string | null,
  ): Promise<number> {
    if (!providerId) return DEFAULT_AVG_DURATION_MINUTES;

    const avg = await QueueRepository.computeAverageConsultationDuration(
      tenantId,
      providerId,
    );

    return avg ?? DEFAULT_AVG_DURATION_MINUTES;
  }
}
