/**
 * Diagnostic Analytics Service
 *
 * Purpose: Provides analytics and reporting operations for diagnostic centers
 *
 * Responsibilities:
 * - Revenue analytics (today, week, month)
 * - Test statistics and trends
 * - Patient analytics and growth
 * - Appointment statistics
 *
 * Business Rules:
 * - Only PAID payments count towards revenue
 * - Analytics are tenant-isolated
 * - Date ranges are inclusive
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import { subDays } from "date-fns";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

export interface AnalyticsFilters {
  startDate?: Date;
  endDate?: Date;
}

export interface RevenueChartData {
  date: string;
  revenue: number;
}

export interface TestsByCategoryData {
  category: string;
  count: number;
}

export interface PaymentMethodData {
  name: string;
  value: number;
}

export interface AnalyticsResponse {
  revenue: {
    today: number;
    week: number;
    month: number;
    growth: number;
  };
  tests: {
    total: number;
    today: number;
    growth: number;
  };
  patients: {
    total: number;
    new: number;
    growth: number;
  };
  appointments: {
    total: number;
    completed: number;
    pending: number;
  };
  charts: {
    revenue: RevenueChartData[];
    testsByCategory: TestsByCategoryData[];
    paymentMethods: PaymentMethodData[];
  };
}

// ============================================================================
// SECTION 2: SERVICE CLASS
// ============================================================================

/**
 * DiagnosticAnalyticsService
 *
 * Handles all analytics and reporting operations for diagnostic centers
 */
export class DiagnosticAnalyticsService {
  /**
   * Get analytics data for a date range
   *
   * @param tenantId - Tenant identifier
   * @param startDate - Start date for analytics (defaults to 30 days ago)
   * @param endDate - End date for analytics (defaults to today)
   * @returns Analytics data including revenue, tests, patients, appointments, and chart data
   *
   * Business Logic:
   * - Revenue includes only PAID payments
   * - Test counts based on lab orders
   * - Patient counts include total and new patients in date range
   * - Appointment counts include total, completed, and pending
   * - Chart data includes daily revenue trend, tests by category, and payment methods breakdown
   */
  static async getAnalytics(
    tenantId: string,
    startDate?: Date,
    endDate?: Date,
  ): Promise<AnalyticsResponse> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Default date range: last 30 days
    const effectiveStartDate = startDate || subDays(new Date(), 30);
    const effectiveEndDate = endDate || new Date();

    // Revenue stats - only PAID payments
    const payments = await db.payment.aggregate({
      where: {
        tenantId,
        createdAt: {
          gte: effectiveStartDate,
          lte: effectiveEndDate,
        },
        paymentStatus: "PAID",
      },
      _sum: {
        paidAmount: true,
      },
    });

    const todayPayments = await db.payment.aggregate({
      where: {
        tenantId,
        createdAt: {
          gte: new Date(new Date().setHours(0, 0, 0, 0)),
        },
        paymentStatus: "PAID",
      },
      _sum: {
        paidAmount: true,
      },
    });

    const weekPayments = await db.payment.aggregate({
      where: {
        tenantId,
        createdAt: {
          gte: subDays(new Date(), 7),
        },
        paymentStatus: "PAID",
      },
      _sum: {
        paidAmount: true,
      },
    });

    // Test stats
    const totalTests = await db.labOrder.count({
      where: {
        tenantId,
        createdAt: {
          gte: effectiveStartDate,
          lte: effectiveEndDate,
        },
      },
    });

    const todayTests = await db.labOrder.count({
      where: {
        tenantId,
        createdAt: {
          gte: new Date(new Date().setHours(0, 0, 0, 0)),
        },
      },
    });

    // Patient stats
    const totalPatients = await db.patient.count({
      where: {
        tenantId,
      },
    });

    const newPatients = await db.patient.count({
      where: {
        tenantId,
        createdAt: {
          gte: effectiveStartDate,
          lte: effectiveEndDate,
        },
      },
    });

    // Appointment stats
    const totalAppointments = await db.appointment.count({
      where: {
        tenantId,
        appointmentDate: {
          gte: effectiveStartDate,
          lte: effectiveEndDate,
        },
      },
    });

    const completedAppointments = await db.appointment.count({
      where: {
        tenantId,
        appointmentDate: {
          gte: effectiveStartDate,
          lte: effectiveEndDate,
        },
        status: "completed",
      },
    });

    const pendingAppointments = await db.appointment.count({
      where: {
        tenantId,
        appointmentDate: {
          gte: new Date(),
        },
        status: {
          in: ["scheduled", "confirmed"],
        },
      },
    });

    // ========================================================================
    // CHART DATA
    // ========================================================================

    // Revenue Trend Chart - Daily revenue aggregation
    const dailyRevenue = await db.payment.groupBy({
      by: ["createdAt"],
      where: {
        tenantId,
        createdAt: {
          gte: effectiveStartDate,
          lte: effectiveEndDate,
        },
        paymentStatus: "PAID",
      },
      _sum: {
        paidAmount: true,
      },
    });

    // Transform to chart format with date grouping
    const revenueByDate = new Map<string, number>();
    dailyRevenue.forEach((item) => {
      const dateKey = item.createdAt.toISOString().split("T")[0];
      const currentAmount = revenueByDate.get(dateKey) || 0;
      revenueByDate.set(dateKey, currentAmount + (item._sum.paidAmount || 0));
    });

    const revenueChartData: RevenueChartData[] = Array.from(
      revenueByDate.entries(),
    )
      .map(([date, revenue]) => ({ date, revenue }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // Tests by Category Chart
    const testsByCategory = await db.labOrderItem.groupBy({
      by: ["testId"],
      where: {
        order: {
          tenantId,
          createdAt: {
            gte: effectiveStartDate,
            lte: effectiveEndDate,
          },
        },
        testId: {
          not: null,
        },
      },
      _count: {
        id: true,
      },
    });

    // Get test details to get categories
    const testIds = testsByCategory
      .map((item) => item.testId)
      .filter((id): id is string => id !== null);

    const tests = await db.labTest.findMany({
      where: {
        id: {
          in: testIds,
        },
      },
      select: {
        id: true,
        category: true,
      },
    });

    // Map test IDs to categories
    const testCategoryMap = new Map(tests.map((t) => [t.id, t.category]));

    // Aggregate by category
    const categoryCount = new Map<string, number>();
    testsByCategory.forEach((item) => {
      if (item.testId) {
        const category = testCategoryMap.get(item.testId) || "Other";
        const currentCount = categoryCount.get(category) || 0;
        categoryCount.set(category, currentCount + item._count.id);
      }
    });

    const testsByCategoryData: TestsByCategoryData[] = Array.from(
      categoryCount.entries(),
    )
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);

    // Payment Methods Chart
    const paymentMethods = await db.payment.groupBy({
      by: ["paymentMethod"],
      where: {
        tenantId,
        createdAt: {
          gte: effectiveStartDate,
          lte: effectiveEndDate,
        },
        paymentStatus: "PAID",
      },
      _sum: {
        paidAmount: true,
      },
      _count: {
        id: true,
      },
    });

    const paymentMethodsData: PaymentMethodData[] = paymentMethods.map(
      (item) => ({
        name: item.paymentMethod,
        value: item._sum.paidAmount || 0,
      }),
    );

    return {
      revenue: {
        today: todayPayments._sum.paidAmount || 0,
        week: weekPayments._sum.paidAmount || 0,
        month: payments._sum.paidAmount || 0,
        growth: 15.5, // TODO: Calculate actual growth
      },
      tests: {
        total: totalTests,
        today: todayTests,
        growth: 8.2, // TODO: Calculate actual growth
      },
      patients: {
        total: totalPatients,
        new: newPatients,
        growth: 12.3, // TODO: Calculate actual growth
      },
      appointments: {
        total: totalAppointments,
        completed: completedAppointments,
        pending: pendingAppointments,
      },
      charts: {
        revenue: revenueChartData,
        testsByCategory: testsByCategoryData,
        paymentMethods: paymentMethodsData,
      },
    };
  }
}
