/**
 * Analytics Repository
 *
 * Data access layer for the OPD Analytics domain.
 * Provides aggregation queries for patient volume, wait times,
 * consultation durations, department distribution, provider stats,
 * and daily volume trends. Revenue queries are delegated to
 * analytics.revenue-queries.ts for file size compliance.
 * All queries enforce tenant isolation via tenantId filtering.
 *
 * @module AnalyticsRepository
 */

import { getHospitalTenantContext } from "@healthai/database";

import type {
  QueryAnalytics,
  DepartmentDistributionItem,
  ProviderUtilizationItem,
  DailyVolumeItem,
  RevenueByDepartmentItem,
  RevenueByConsultationTypeItem,
} from "./analytics.contract";
import {
  revenueByDepartment as queryRevenueByDepartment,
  revenueByType as queryRevenueByType,
} from "./analytics.revenue-queries";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Appointment status indicating a completed visit */
const STATUS_COMPLETED = "COMPLETED";

/** QueueToken status indicating a completed consultation */
const TOKEN_STATUS_COMPLETED = "completed";

/** Milliseconds per minute for time calculations */
const MS_PER_MINUTE = 60_000;

// =============================================================================
// TYPES
// =============================================================================

/** Base date-range filter applied to all analytics queries */
interface DateRangeFilter {
  tenantId: string;
  appointmentDate: { gte: Date; lte: Date };
  departmentId?: string;
  providerId?: string;
}

/** Raw QueueToken record for wait time calculations */
interface WaitTimeRecord {
  issueTime: Date;
  calledAt: Date | null;
}

/** Raw QueueToken record for consultation duration calculations */
interface ConsultationDurationRecord {
  consultationStart: Date | null;
  consultationEnd: Date | null;
}

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

/**
 * Builds a Prisma where clause for appointment queries within a date range.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param query - Analytics query with date range and optional filters
 * @returns Prisma-compatible where clause object
 */
function buildAppointmentWhere(
  tenantId: string,
  query: QueryAnalytics,
): DateRangeFilter {
  const where: DateRangeFilter = {
    tenantId,
    appointmentDate: { gte: query.fromDate, lte: query.toDate },
  };
  if (query.departmentId) where.departmentId = query.departmentId;
  if (query.providerId) where.providerId = query.providerId;
  return where;
}

/**
 * Computes the difference in minutes between two timestamps.
 *
 * @param start - Start timestamp
 * @param end - End timestamp
 * @returns Duration in minutes
 */
function diffMinutes(start: Date, end: Date): number {
  return (end.getTime() - start.getTime()) / MS_PER_MINUTE;
}

/**
 * Builds a QueueToken where clause for date range with optional filters.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param query - Analytics query with date range and optional filters
 * @returns Prisma-compatible where clause for QueueToken
 */
function buildTokenWhere(
  tenantId: string,
  query: QueryAnalytics,
): Record<string, unknown> {
  return {
    tenantId,
    queueDate: { gte: query.fromDate, lte: query.toDate },
    ...(query.departmentId && { departmentId: query.departmentId }),
    ...(query.providerId && { providerId: query.providerId }),
  };
}

// =============================================================================
// REPOSITORY CLASS
// =============================================================================

/**
 * Analytics Repository — Aggregation queries for OPD performance metrics
 *
 * Provides read-only data access methods for computing analytics summaries,
 * department distributions, provider statistics, daily volume trends,
 * and revenue breakdowns. All queries enforce tenant isolation.
 *
 * @class AnalyticsRepository
 */
export class AnalyticsRepository {
  /**
   * Counts completed appointments within the specified date range.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param query - Date range and optional department/provider filters
   * @returns Total count of completed appointments
   *
   * @example
   * ```typescript
   * const count = await AnalyticsRepository.countAppointments('t1', {
   *   fromDate: new Date('2026-01-01'),
   *   toDate: new Date('2026-01-31'),
   * })
   * ```
   */
  static async countAppointments(
    tenantId: string,
    query: QueryAnalytics,
  ): Promise<number> {
    const { db } = await getHospitalTenantContext(tenantId);
    const where = buildAppointmentWhere(tenantId, query);

    return db.appointment.count({
      where: { ...where, status: STATUS_COMPLETED },
    });
  }

  /**
   * Computes the average wait time in minutes from QueueToken records.
   * Wait time = calledAt - issueTime for tokens with both timestamps.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param query - Date range and optional department/provider filters
   * @returns Average wait time in minutes, or null if no data
   *
   * @example
   * ```typescript
   * const avg = await AnalyticsRepository.avgWaitTime('t1', {
   *   fromDate: new Date('2026-01-01'),
   *   toDate: new Date('2026-01-31'),
   * })
   * ```
   */
  static async avgWaitTime(
    tenantId: string,
    query: QueryAnalytics,
  ): Promise<number | null> {
    const { db } = await getHospitalTenantContext(tenantId);
    const tokenWhere = {
      ...buildTokenWhere(tenantId, query),
      calledAt: { not: null },
    };

    const tokens = (await db.queueToken.findMany({
      where: tokenWhere,
      select: { issueTime: true, calledAt: true },
    })) as WaitTimeRecord[];

    if (tokens.length === 0) return null;

    const total = tokens.reduce(
      (sum, t) => sum + diffMinutes(t.issueTime, t.calledAt!),
      0,
    );

    return Math.round((total / tokens.length) * 10) / 10;
  }

  /**
   * Computes the average consultation duration in minutes from QueueToken records.
   * Duration = consultationEnd - consultationStart for completed tokens.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param query - Date range and optional department/provider filters
   * @returns Average consultation duration in minutes, or null if no data
   *
   * @example
   * ```typescript
   * const avg = await AnalyticsRepository.avgConsultationDuration('t1', {
   *   fromDate: new Date('2026-01-01'),
   *   toDate: new Date('2026-01-31'),
   * })
   * ```
   */
  static async avgConsultationDuration(
    tenantId: string,
    query: QueryAnalytics,
  ): Promise<number | null> {
    const { db } = await getHospitalTenantContext(tenantId);
    const tokenWhere = {
      ...buildTokenWhere(tenantId, query),
      status: TOKEN_STATUS_COMPLETED,
      consultationStart: { not: null },
      consultationEnd: { not: null },
    };

    const tokens = (await db.queueToken.findMany({
      where: tokenWhere,
      select: { consultationStart: true, consultationEnd: true },
    })) as ConsultationDurationRecord[];

    if (tokens.length === 0) return null;

    const total = tokens.reduce(
      (sum, t) => sum + diffMinutes(t.consultationStart!, t.consultationEnd!),
      0,
    );

    return Math.round((total / tokens.length) * 10) / 10;
  }

  /**
   * Returns patient count grouped by department for the date range.
   * Joins the Department model to resolve department names.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param query - Date range and optional filters
   * @returns Array of department distribution items with patient counts
   *
   * @example
   * ```typescript
   * const dist = await AnalyticsRepository.departmentDistribution('t1', {
   *   fromDate: new Date('2026-01-01'),
   *   toDate: new Date('2026-01-31'),
   * })
   * ```
   */
  static async departmentDistribution(
    tenantId: string,
    query: QueryAnalytics,
  ): Promise<DepartmentDistributionItem[]> {
    const { db } = await getHospitalTenantContext(tenantId);
    const where = buildAppointmentWhere(tenantId, query);

    const groups = await db.appointment.groupBy({
      by: ["departmentId"],
      where: {
        ...where,
        status: STATUS_COMPLETED,
        departmentId: { not: null },
      },
      _count: { id: true },
    });

    const deptIds = groups
      .map((g: { departmentId: string | null }) => g.departmentId)
      .filter(Boolean) as string[];

    if (deptIds.length === 0) return [];

    const departments = await db.department.findMany({
      where: { tenantId, id: { in: deptIds } },
      select: { id: true, name: true },
    });

    const deptMap = new Map(
      departments.map((d: { id: string; name: string }) => [d.id, d.name]),
    );

    return groups
      .filter((g: { departmentId: string | null }) => g.departmentId)
      .map((g: { departmentId: string | null; _count: { id: number } }) => ({
        departmentId: g.departmentId!,
        departmentName: deptMap.get(g.departmentId!) ?? "Unknown",
        patientCount: g._count.id,
      }));
  }

  /**
   * Returns patient count and average consultation duration per provider.
   * Joins StaffMember to resolve provider names (firstName + lastName).
   *
   * @param tenantId - Tenant identifier for isolation
   * @param query - Date range and optional filters
   * @returns Array of provider stats with patient count and avg duration
   *
   * @example
   * ```typescript
   * const stats = await AnalyticsRepository.providerStats('t1', {
   *   fromDate: new Date('2026-01-01'),
   *   toDate: new Date('2026-01-31'),
   * })
   * ```
   */
  static async providerStats(
    tenantId: string,
    query: QueryAnalytics,
  ): Promise<ProviderUtilizationItem[]> {
    const { db } = await getHospitalTenantContext(tenantId);
    const where = buildAppointmentWhere(tenantId, query);

    const groups = await db.appointment.groupBy({
      by: ["providerId"],
      where: { ...where, status: STATUS_COMPLETED },
      _count: { id: true },
    });

    if (groups.length === 0) return [];

    const providerIds = groups.map((g: { providerId: string }) => g.providerId);

    const [staff, durations] = await Promise.all([
      db.staffMember.findMany({
        where: { tenantId, id: { in: providerIds } },
        select: { id: true, firstName: true, lastName: true },
      }),
      fetchProviderDurations(db, tenantId, query, providerIds),
    ]);

    const nameMap = new Map(
      staff.map((s: { id: string; firstName: string; lastName: string }) => [
        s.id,
        `${s.firstName} ${s.lastName}`.trim(),
      ]),
    );

    return groups.map((g: { providerId: string; _count: { id: number } }) => ({
      providerId: g.providerId,
      providerName: nameMap.get(g.providerId) ?? "Unknown",
      patientCount: g._count.id,
      avgConsultationMinutes: durations.get(g.providerId) ?? null,
      utilizationPercent: null,
    }));
  }

  /**
   * Returns daily patient counts for the specified date range.
   * Groups completed appointments by appointmentDate.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param query - Date range and optional filters
   * @returns Array of daily volume items sorted by date ascending
   *
   * @example
   * ```typescript
   * const volume = await AnalyticsRepository.dailyVolumeCounts('t1', {
   *   fromDate: new Date('2026-01-01'),
   *   toDate: new Date('2026-01-07'),
   * })
   * ```
   */
  static async dailyVolumeCounts(
    tenantId: string,
    query: QueryAnalytics,
  ): Promise<DailyVolumeItem[]> {
    const { db } = await getHospitalTenantContext(tenantId);
    const where = buildAppointmentWhere(tenantId, query);

    const groups = await db.appointment.groupBy({
      by: ["appointmentDate"],
      where: { ...where, status: STATUS_COMPLETED },
      _count: { id: true },
      orderBy: { appointmentDate: "asc" },
    });

    return groups.map(
      (g: { appointmentDate: Date; _count: { id: number } }) => ({
        date: g.appointmentDate,
        count: g._count.id,
      }),
    );
  }

  /**
   * Delegates to revenue-queries module for department revenue aggregation.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param query - Date range and optional filters
   * @returns Array of revenue items per department
   *
   * @example
   * ```typescript
   * const rev = await AnalyticsRepository.revenueByDepartment('t1', {
   *   fromDate: new Date('2026-01-01'),
   *   toDate: new Date('2026-01-31'),
   * })
   * ```
   */
  static async revenueByDepartment(
    tenantId: string,
    query: QueryAnalytics,
  ): Promise<RevenueByDepartmentItem[]> {
    return queryRevenueByDepartment(tenantId, query);
  }

  /**
   * Delegates to revenue-queries module for consultation type revenue aggregation.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param query - Date range and optional filters
   * @returns Array of revenue items per consultation type
   *
   * @example
   * ```typescript
   * const rev = await AnalyticsRepository.revenueByType('t1', {
   *   fromDate: new Date('2026-01-01'),
   *   toDate: new Date('2026-01-31'),
   * })
   * ```
   */
  static async revenueByType(
    tenantId: string,
    query: QueryAnalytics,
  ): Promise<RevenueByConsultationTypeItem[]> {
    return queryRevenueByType(tenantId, query);
  }
}

// =============================================================================
// PRIVATE HELPER FUNCTIONS
// =============================================================================

/**
 * Fetches average consultation duration per provider from QueueToken records.
 *
 * @param db - Prisma client instance
 * @param tenantId - Tenant identifier for isolation
 * @param query - Date range filters
 * @param providerIds - Provider IDs to compute durations for
 * @returns Map of providerId to average consultation minutes
 */
async function fetchProviderDurations(
  db: Awaited<ReturnType<typeof getHospitalTenantContext>>["db"],
  tenantId: string,
  query: QueryAnalytics,
  providerIds: string[],
): Promise<Map<string, number>> {
  const tokens = (await db.queueToken.findMany({
    where: {
      tenantId,
      queueDate: { gte: query.fromDate, lte: query.toDate },
      status: TOKEN_STATUS_COMPLETED,
      providerId: { in: providerIds },
      consultationStart: { not: null },
      consultationEnd: { not: null },
    },
    select: {
      providerId: true,
      consultationStart: true,
      consultationEnd: true,
    },
  })) as {
    providerId: string | null;
    consultationStart: Date | null;
    consultationEnd: Date | null;
  }[];

  const providerTotals = new Map<string, { sum: number; count: number }>();

  tokens.forEach((t) => {
    if (!t.providerId || !t.consultationStart || !t.consultationEnd) return;
    const mins = diffMinutes(t.consultationStart, t.consultationEnd);
    const existing = providerTotals.get(t.providerId) ?? { sum: 0, count: 0 };
    existing.sum += mins;
    existing.count += 1;
    providerTotals.set(t.providerId, existing);
  });

  const result = new Map<string, number>();
  Array.from(providerTotals.entries()).forEach(([id, { sum, count }]) => {
    result.set(id, Math.round((sum / count) * 10) / 10);
  });

  return result;
}
