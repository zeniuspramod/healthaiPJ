import { getDiagnosticTenantContext } from "@healthai/database";

/**
 * Dashboard statistics output type
 */
export interface DashboardStats {
  todayAppointments: number;
  completedToday: number;
  pendingResults: number;
  sampleCollection: number;
  totalPatients: number;
  revenue: {
    today: number;
    week: number;
    month: number;
  };
  analytics: AnalyticsMetrics;
}

/**
 * Analytics metrics output type
 */
export interface AnalyticsMetrics {
  avgWaitingTime: number; // minutes
  avgTAT: number; // hours
  avgSampleCollectionTime: number; // minutes
  avgProcessingTime: number; // hours
  avgImagingTime: number; // minutes
  pendingCommission: number; // currency
}

/**
 * Appointment statistics output type
 */
export interface AppointmentStats {
  todayAppointments: number;
  completedToday: number;
}

/**
 * Lab order statistics output type
 */
export interface LabOrderStats {
  pendingResults: number;
  sampleCollection: number;
}

/**
 * Revenue statistics output type
 */
export interface RevenueStats {
  today: number;
  week: number;
  month: number;
}

/**
 * Commission statistics output type
 */
export interface CommissionStats {
  pendingCommission: number;
}

/**
 * DashboardService
 *
 * Orchestrates dashboard statistics by calling existing services and providing
 * dashboard-specific aggregations. This service acts as a facade that coordinates
 * multiple service calls to provide a unified dashboard API.
 *
 * @example
 * ```typescript
 * const stats = await DashboardService.getDashboardStats(tenantId)
 * console.log(stats.todayAppointments, stats.revenue.today)
 * ```
 */
export class DashboardService {
  /**
   * Get all dashboard statistics
   *
   * Orchestrates calls to multiple services and returns a unified dashboard
   * statistics object. Uses parallel execution for optimal performance.
   *
   * @param tenantId - The tenant ID to fetch statistics for
   * @returns Promise resolving to complete dashboard statistics
   *
   * @example
   * ```typescript
   * const stats = await DashboardService.getDashboardStats('tenant-123')
   * console.log(`Today's appointments: ${stats.todayAppointments}`)
   * console.log(`Today's revenue: ${stats.revenue.today}`)
   * ```
   */
  static async getDashboardStats(tenantId: string): Promise<DashboardStats> {
    // Parallel execution for performance
    const [appointmentStats, labOrderStats, totalPatients, revenue, analytics] =
      await Promise.all([
        this.getAppointmentStats(tenantId, new Date()),
        this.getLabOrderStats(tenantId),
        this.getTotalPatients(tenantId),
        this.getRevenue(tenantId),
        this.getAnalyticsMetrics(tenantId),
      ]);

    return {
      ...appointmentStats,
      ...labOrderStats,
      totalPatients,
      revenue,
      analytics,
    };
  }

  /**
   * Get appointment statistics for a specific date
   *
   * Returns the count of appointments for the given date, excluding cancelled
   * appointments, and the count of completed appointments.
   *
   * @param tenantId - The tenant ID to fetch statistics for
   * @param date - The date to fetch statistics for
   * @returns Promise resolving to appointment statistics
   *
   * @example
   * ```typescript
   * const stats = await DashboardService.getAppointmentStats('tenant-123', new Date())
   * console.log(`Today: ${stats.todayAppointments}, Completed: ${stats.completedToday}`)
   * ```
   */
  static async getAppointmentStats(
    tenantId: string,
    date: Date,
  ): Promise<AppointmentStats> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const { start, end } = this.getDayRange(date);

    const [todayAppointments, completedToday] = await Promise.all([
      db.appointment.count({
        where: {
          tenantId,
          appointmentDate: { gte: start, lte: end },
          status: { not: "cancelled" },
        },
      }),
      db.appointment.count({
        where: {
          tenantId,
          appointmentDate: { gte: start, lte: end },
          status: "completed",
        },
      }),
    ]);

    return { todayAppointments, completedToday };
  }

  /**
   * Get lab order statistics
   *
   * Returns the count of lab orders pending results (pending or processing status)
   * and the count of lab orders awaiting sample collection (pending status).
   *
   * @param tenantId - The tenant ID to fetch statistics for
   * @returns Promise resolving to lab order statistics
   *
   * @example
   * ```typescript
   * const stats = await DashboardService.getLabOrderStats('tenant-123')
   * console.log(`Pending results: ${stats.pendingResults}`)
   * ```
   */
  static async getLabOrderStats(tenantId: string): Promise<LabOrderStats> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const [pendingResults, sampleCollection] = await Promise.all([
      db.labOrder.count({
        where: {
          tenantId,
          status: { in: ["pending", "processing"] },
        },
      }),
      db.labOrder.count({
        where: {
          tenantId,
          status: "pending",
        },
      }),
    ]);

    return { pendingResults, sampleCollection };
  }

  /**
   * Get total patient count
   *
   * Returns the total number of patients for the tenant.
   *
   * @param tenantId - The tenant ID to fetch statistics for
   * @returns Promise resolving to total patient count
   *
   * @example
   * ```typescript
   * const count = await DashboardService.getTotalPatients('tenant-123')
   * console.log(`Total patients: ${count}`)
   * ```
   */
  static async getTotalPatients(tenantId: string): Promise<number> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return db.patient.count({
      where: { tenantId },
    });
  }

  /**
   * Get revenue statistics for today, week, and month
   *
   * Returns revenue totals for three time periods:
   * - Today: Revenue from start to end of current day
   * - Week: Revenue from 7 days ago to now
   * - Month: Revenue from 30 days ago to now
   *
   * @param tenantId - The tenant ID to fetch statistics for
   * @returns Promise resolving to revenue statistics
   *
   * @example
   * ```typescript
   * const revenue = await DashboardService.getRevenue('tenant-123')
   * console.log(`Today: ${revenue.today}, Week: ${revenue.week}`)
   * ```
   */
  static async getRevenue(tenantId: string): Promise<RevenueStats> {
    const today = new Date();
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const monthAgo = new Date();
    monthAgo.setMonth(monthAgo.getMonth() - 1);

    const { start: todayStart, end: todayEnd } = this.getDayRange(today);

    const [todayRevenue, weekRevenue, monthRevenue] = await Promise.all([
      this.getRevenueByDateRange(tenantId, todayStart, todayEnd),
      this.getRevenueByDateRange(tenantId, weekAgo, todayEnd),
      this.getRevenueByDateRange(tenantId, monthAgo, todayEnd),
    ]);

    return {
      today: todayRevenue,
      week: weekRevenue,
      month: monthRevenue,
    };
  }

  /**
   * Get revenue for a specific date range
   *
   * Calculates the sum of all paid amounts for payments created within
   * the specified date range.
   *
   * @param tenantId - The tenant ID to fetch statistics for
   * @param start - Start date of the range (inclusive)
   * @param end - End date of the range (inclusive)
   * @returns Promise resolving to total revenue amount
   *
   * @example
   * ```typescript
   * const start = new Date('2024-01-01')
   * const end = new Date('2024-01-31')
   * const revenue = await DashboardService.getRevenueByDateRange('tenant-123', start, end)
   * console.log(`January revenue: ${revenue}`)
   * ```
   */
  static async getRevenueByDateRange(
    tenantId: string,
    start: Date,
    end: Date,
  ): Promise<number> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const result = await db.payment.aggregate({
      where: {
        tenantId,
        createdAt: { gte: start, lte: end },
      },
      _sum: { paidAmount: true },
    });

    return Number(result._sum.paidAmount) || 0;
  }

  /**
   * Get analytics metrics (TAT, waiting time, processing time, etc.)
   *
   * Calculates various performance metrics for the past week:
   * - Average waiting time (queue join to processing start)
   * - Average TAT (check-in to results released)
   * - Average sample collection time
   * - Average processing time
   * - Average imaging time
   * - Pending commission amount
   *
   * @param tenantId - The tenant ID to fetch statistics for
   * @returns Promise resolving to analytics metrics
   *
   * @example
   * ```typescript
   * const metrics = await DashboardService.getAnalyticsMetrics('tenant-123')
   * console.log(`Avg TAT: ${metrics.avgTAT} hours`)
   * console.log(`Avg waiting time: ${metrics.avgWaitingTime} minutes`)
   * ```
   */
  static async getAnalyticsMetrics(
    tenantId: string,
  ): Promise<AnalyticsMetrics> {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);

    const [
      avgWaitingTime,
      avgTAT,
      avgSampleCollectionTime,
      avgProcessingTime,
      avgImagingTime,
      pendingCommission,
    ] = await Promise.all([
      this.calculateAvgWaitingTime(tenantId, weekAgo),
      this.calculateAvgTAT(tenantId, weekAgo),
      this.calculateAvgSampleCollectionTime(tenantId, weekAgo),
      this.calculateAvgProcessingTime(tenantId, weekAgo),
      this.calculateAvgImagingTime(tenantId, weekAgo),
      this.getPendingCommission(tenantId),
    ]);

    return {
      avgWaitingTime: Math.round(avgWaitingTime),
      avgTAT: Math.round(avgTAT * 10) / 10,
      avgSampleCollectionTime: Math.round(avgSampleCollectionTime),
      avgProcessingTime: Math.round(avgProcessingTime * 10) / 10,
      avgImagingTime: Math.round(avgImagingTime),
      pendingCommission,
    };
  }

  /**
   * Calculate average waiting time (queue join to processing start)
   *
   * Calculates the average time patients wait in queue before processing starts.
   * Only includes lab orders created since the specified date that have both
   * queueJoinedAt and processingStartedAt timestamps.
   *
   * @param tenantId - The tenant ID to calculate for
   * @param since - Only include orders created after this date
   * @returns Promise resolving to average waiting time in minutes
   *
   * @private
   */
  private static async calculateAvgWaitingTime(
    tenantId: string,
    since: Date,
  ): Promise<number> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const orders = await db.labOrder.findMany({
      where: {
        tenantId,
        queueJoinedAt: { not: null },
        processingStartedAt: { not: null },
        createdAt: { gte: since },
      },
      select: {
        queueJoinedAt: true,
        processingStartedAt: true,
      },
    });

    if (orders.length === 0) return 0;

    const totalWaitTime = orders.reduce((sum, order) => {
      const wait =
        order.processingStartedAt!.getTime() - order.queueJoinedAt!.getTime();
      return sum + wait;
    }, 0);

    return totalWaitTime / orders.length / 60000; // Convert to minutes
  }

  /**
   * Calculate average TAT (check-in to results released)
   *
   * Calculates the average turnaround time from patient check-in to results release.
   * Only includes lab orders created since the specified date that have both
   * checkedInAt and resultsReleasedAt timestamps.
   *
   * @param tenantId - The tenant ID to calculate for
   * @param since - Only include orders created after this date
   * @returns Promise resolving to average TAT in hours
   *
   * @private
   */
  private static async calculateAvgTAT(
    tenantId: string,
    since: Date,
  ): Promise<number> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const orders = await db.labOrder.findMany({
      where: {
        tenantId,
        checkedInAt: { not: null },
        resultsReleasedAt: { not: null },
        createdAt: { gte: since },
      },
      select: {
        checkedInAt: true,
        resultsReleasedAt: true,
      },
    });

    if (orders.length === 0) return 0;

    const totalTAT = orders.reduce((sum, order) => {
      const tat =
        order.resultsReleasedAt!.getTime() - order.checkedInAt!.getTime();
      return sum + tat;
    }, 0);

    return totalTAT / orders.length / 3600000; // Convert to hours
  }

  /**
   * Calculate average sample collection time
   *
   * Calculates the average time to collect a sample from start to completion.
   * Only includes lab orders created since the specified date that have both
   * sampleCollectionStartedAt and sampleCollectedAt timestamps.
   *
   * @param tenantId - The tenant ID to calculate for
   * @param since - Only include orders created after this date
   * @returns Promise resolving to average collection time in minutes
   *
   * @private
   */
  private static async calculateAvgSampleCollectionTime(
    tenantId: string,
    since: Date,
  ): Promise<number> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const orders = await db.labOrder.findMany({
      where: {
        tenantId,
        sampleCollectionStartedAt: { not: null },
        sampleCollectedAt: { not: null },
        createdAt: { gte: since },
      },
      select: {
        sampleCollectionStartedAt: true,
        sampleCollectedAt: true,
      },
    });

    if (orders.length === 0) return 0;

    const totalTime = orders.reduce((sum, order) => {
      const time =
        order.sampleCollectedAt!.getTime() -
        order.sampleCollectionStartedAt!.getTime();
      return sum + time;
    }, 0);

    return totalTime / orders.length / 60000; // Convert to minutes
  }

  /**
   * Calculate average processing time
   *
   * Calculates the average time to process a lab order from start to completion.
   * Only includes lab orders created since the specified date that have both
   * processingStartedAt and processingCompletedAt timestamps.
   *
   * @param tenantId - The tenant ID to calculate for
   * @param since - Only include orders created after this date
   * @returns Promise resolving to average processing time in hours
   *
   * @private
   */
  private static async calculateAvgProcessingTime(
    tenantId: string,
    since: Date,
  ): Promise<number> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const orders = await db.labOrder.findMany({
      where: {
        tenantId,
        processingStartedAt: { not: null },
        processingCompletedAt: { not: null },
        createdAt: { gte: since },
      },
      select: {
        processingStartedAt: true,
        processingCompletedAt: true,
      },
    });

    if (orders.length === 0) return 0;

    const totalTime = orders.reduce((sum, order) => {
      const time =
        order.processingCompletedAt!.getTime() -
        order.processingStartedAt!.getTime();
      return sum + time;
    }, 0);

    return totalTime / orders.length / 3600000; // Convert to hours
  }

  /**
   * Calculate average imaging time
   *
   * Calculates the average time to complete an imaging order from start to completion.
   * Only includes imaging orders created since the specified date that have both
   * imagingStartedAt and imagingCompletedAt timestamps.
   *
   * @param tenantId - The tenant ID to calculate for
   * @param since - Only include orders created after this date
   * @returns Promise resolving to average imaging time in minutes
   *
   * @private
   */
  private static async calculateAvgImagingTime(
    tenantId: string,
    since: Date,
  ): Promise<number> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const orders = await db.imagingOrder.findMany({
      where: {
        tenantId,
        imagingStartedAt: { not: null },
        imagingCompletedAt: { not: null },
        createdAt: { gte: since },
      },
      select: {
        imagingStartedAt: true,
        imagingCompletedAt: true,
      },
    });

    if (orders.length === 0) return 0;

    const totalTime = orders.reduce((sum, order) => {
      const time =
        order.imagingCompletedAt!.getTime() - order.imagingStartedAt!.getTime();
      return sum + time;
    }, 0);

    return totalTime / orders.length / 60000; // Convert to minutes
  }

  /**
   * Get pending commission amount
   *
   * Calculates the total amount of pending commissions that have not yet been paid.
   *
   * @param tenantId - The tenant ID to calculate for
   * @returns Promise resolving to total pending commission amount
   *
   * @private
   */
  private static async getPendingCommission(tenantId: string): Promise<number> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const result = await db.commissionLedger.aggregate({
      where: {
        tenantId,
        status: "pending",
      },
      _sum: { commissionAmount: true },
    });

    return Number(result._sum.commissionAmount) || 0;
  }

  /**
   * Helper: Get start and end of day
   *
   * Returns the start (00:00:00.000) and end (23:59:59.999) timestamps
   * for the given date.
   *
   * @param date - The date to get the range for
   * @returns Object with start and end Date objects
   *
   * @private
   */
  private static getDayRange(date: Date): { start: Date; end: Date } {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);

    const end = new Date(date);
    end.setHours(23, 59, 59, 999);

    return { start, end };
  }
}
