/**
 * Analytics Service — Business logic for OPD analytics and performance metrics.
 *
 * Assembles aggregate metrics by orchestrating repository queries in parallel,
 * then computes derived statistics (wait time percentiles, provider utilization).
 * All methods enforce tenant isolation via tenantId.
 *
 * @module AnalyticsService
 */

import { getHospitalTenantContext } from "@healthai/database";
import type {
  QueryAnalytics,
  AnalyticsResponse,
  AnalyticsSummary,
  WaitTimeStats,
  Revenue,
  ProviderUtilizationItem,
} from "./analytics.contract";
import {
  MS_PER_MINUTE,
  PERCENT_MULTIPLIER,
  P95_PERCENTILE,
  computeAverage,
  computeMedian,
  computePercentile,
  sumRevenue,
  roundToOneDecimal,
  computeAssignmentRosterMinutes,
} from "./analytics.helpers";
import type { StaffShiftRecord } from "./analytics.helpers";
import { AnalyticsRepository } from "./analytics.repository";

/** Raw QueueToken record used for wait time percentile computation */
interface WaitTimeRecord {
  issueTime: Date;
  calledAt: Date | null;
}

/**
 * Analytics Service — Assembles OPD performance metrics and derived statistics.
 *
 * Orchestrates parallel repository queries for summary, distribution, volume,
 * and revenue data, then computes wait time percentiles and provider utilization
 * ratios from raw QueueToken and Shift records.
 *
 * @class AnalyticsService
 */
export class AnalyticsService {
  /**
   * Assembles all OPD analytics metrics for a given date range.
   * Runs independent repository queries in parallel via Promise.all,
   * then computes derived metrics (wait time stats, utilization).
   *
   * @param tenantId - Tenant identifier for isolation
   * @param query - Date range and optional department/provider filters
   * @returns Complete analytics response with all metric sections
   *
   * @example
   * ```typescript
   * const analytics = await AnalyticsService.getAnalytics('t1', {
   *   fromDate: new Date('2026-01-01'), toDate: new Date('2026-01-31'),
   * })
   * ```
   */
  static async getAnalytics(
    tenantId: string,
    query: QueryAnalytics,
  ): Promise<AnalyticsResponse> {
    const [
      summary,
      departmentDistribution,
      providerStats,
      dailyVolume,
      waitTimeStats,
      revenue,
    ] = await Promise.all([
      this.buildSummary(tenantId, query),
      AnalyticsRepository.departmentDistribution(tenantId, query),
      AnalyticsRepository.providerStats(tenantId, query),
      AnalyticsRepository.dailyVolumeCounts(tenantId, query),
      this.computeWaitTimeStats(tenantId, query),
      this.buildRevenue(tenantId, query),
    ]);

    const providerUtilization = await this.computeUtilization(
      providerStats,
      tenantId,
      query,
    );

    return {
      summary,
      departmentDistribution,
      providerUtilization,
      dailyVolume,
      waitTimeStats,
      revenue,
    };
  }

  /**
   * Computes wait time statistics (average, median, p95) from QueueToken records.
   * Fetches all tokens with a calledAt timestamp in the date range, computes
   * individual wait times, then derives percentile statistics.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param query - Date range and optional department/provider filters
   * @returns Wait time stats with average, median, and p95 in minutes
   *
   * @example
   * ```typescript
   * const stats = await AnalyticsService.computeWaitTimeStats('t1', {
   *   fromDate: new Date('2026-01-01'), toDate: new Date('2026-01-31'),
   * })
   * ```
   */
  static async computeWaitTimeStats(
    tenantId: string,
    query: QueryAnalytics,
  ): Promise<WaitTimeStats> {
    const { db } = await getHospitalTenantContext(tenantId);

    const tokens = (await db.queueToken.findMany({
      where: {
        tenantId,
        queueDate: { gte: query.fromDate, lte: query.toDate },
        calledAt: { not: null },
        ...(query.departmentId && { departmentId: query.departmentId }),
        ...(query.providerId && { providerId: query.providerId }),
      },
      select: { issueTime: true, calledAt: true },
    })) as WaitTimeRecord[];

    const waitMinutes = tokens
      .filter((t) => t.calledAt !== null)
      .map(
        (t) => (t.calledAt!.getTime() - t.issueTime.getTime()) / MS_PER_MINUTE,
      )
      .sort((a, b) => a - b);

    return {
      average: computeAverage(waitMinutes),
      median: computeMedian(waitMinutes),
      p95: computePercentile(waitMinutes, P95_PERCENTILE),
    };
  }

  /**
   * Computes utilization percentage for each provider.
   * Utilization = (actual consultation minutes / available roster minutes) × 100.
   * Queries StaffShift + Shift models for roster hours, and uses provider stats
   * for actual consultation time.
   *
   * @param providerStats - Provider stats from repository (patientCount, avgConsultationMinutes)
   * @param tenantId - Tenant identifier for isolation
   * @param query - Date range for roster overlap calculation
   * @returns Provider utilization items with computed utilizationPercent
   *
   * @example
   * ```typescript
   * const util = await AnalyticsService.computeUtilization(stats, 't1', query)
   * ```
   */
  static async computeUtilization(
    providerStats: ProviderUtilizationItem[],
    tenantId: string,
    query: QueryAnalytics,
  ): Promise<ProviderUtilizationItem[]> {
    if (providerStats.length === 0) return [];

    const rosterMap = await this.fetchRosterMinutes(
      tenantId,
      query,
      providerStats,
    );

    return providerStats.map((provider) => ({
      ...provider,
      utilizationPercent: this.calculateUtilizationPercent(provider, rosterMap),
    }));
  }

  /**
   * Builds the summary section by running count, avgWait, and avgDuration
   * queries in parallel.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param query - Date range and optional filters
   * @returns Analytics summary with totals and averages
   */
  private static async buildSummary(
    tenantId: string,
    query: QueryAnalytics,
  ): Promise<AnalyticsSummary> {
    const [totalPatients, avgWaitMinutes, avgConsultationMinutes] =
      await Promise.all([
        AnalyticsRepository.countAppointments(tenantId, query),
        AnalyticsRepository.avgWaitTime(tenantId, query),
        AnalyticsRepository.avgConsultationDuration(tenantId, query),
      ]);

    return { totalPatients, avgWaitMinutes, avgConsultationMinutes };
  }

  /**
   * Builds the revenue section by fetching department and type breakdowns
   * in parallel, then computing the total from department amounts.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param query - Date range and optional filters
   * @returns Revenue breakdown with total, byDepartment, and byConsultationType
   */
  private static async buildRevenue(
    tenantId: string,
    query: QueryAnalytics,
  ): Promise<Revenue> {
    const [byDepartment, byConsultationType] = await Promise.all([
      AnalyticsRepository.revenueByDepartment(tenantId, query),
      AnalyticsRepository.revenueByType(tenantId, query),
    ]);

    return {
      total: sumRevenue(byDepartment),
      byDepartment,
      byConsultationType,
    };
  }

  /**
   * Fetches available roster minutes per provider from StaffShift + Shift models.
   * Returns a map of providerId → total available minutes in the query range.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param query - Date range for roster overlap
   * @param providerStats - Provider list to fetch roster data for
   * @returns Map of providerId to total roster minutes
   */
  private static async fetchRosterMinutes(
    tenantId: string,
    query: QueryAnalytics,
    providerStats: ProviderUtilizationItem[],
  ): Promise<Map<string, number>> {
    const { db } = await getHospitalTenantContext(tenantId);
    const providerIds = providerStats.map((p) => p.providerId);

    const assignments = (await db.staffShift.findMany({
      where: {
        tenantId,
        staffMemberId: { in: providerIds },
        isActive: true,
        effectiveFrom: { lte: query.toDate },
        OR: [{ effectiveTo: null }, { effectiveTo: { gte: query.fromDate } }],
      },
      select: {
        staffMemberId: true,
        effectiveFrom: true,
        effectiveTo: true,
        shift: {
          select: {
            startTime: true,
            endTime: true,
            duration: true,
            breakStartTime: true,
            breakEndTime: true,
          },
        },
      },
    })) as StaffShiftRecord[];

    const rosterMap = new Map<string, number>();

    assignments.forEach((assignment) => {
      const minutes = computeAssignmentRosterMinutes(assignment, query);
      const current = rosterMap.get(assignment.staffMemberId) ?? 0;
      rosterMap.set(assignment.staffMemberId, current + minutes);
    });

    return rosterMap;
  }

  /**
   * Calculates utilization percentage for a single provider.
   * Returns null if roster minutes are zero or consultation data is missing.
   *
   * @param provider - Provider stats with patientCount and avgConsultationMinutes
   * @param rosterMap - Map of providerId to total roster minutes
   * @returns Utilization percentage (0–100), or null if not computable
   */
  private static calculateUtilizationPercent(
    provider: ProviderUtilizationItem,
    rosterMap: Map<string, number>,
  ): number | null {
    const rosterMinutes = rosterMap.get(provider.providerId) ?? 0;

    if (rosterMinutes === 0 || provider.avgConsultationMinutes === null) {
      return null;
    }

    const actualMinutes =
      provider.avgConsultationMinutes * provider.patientCount;
    const utilization = (actualMinutes / rosterMinutes) * PERCENT_MULTIPLIER;

    return roundToOneDecimal(Math.min(utilization, PERCENT_MULTIPLIER));
  }
}
