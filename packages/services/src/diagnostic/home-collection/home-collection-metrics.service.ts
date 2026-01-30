import {
  getDiagnosticTenantContext,
  DiagnosticTypes,
} from "@healthai/database";
import {
  normalizeToStartOfDay,
  normalizeToEndOfDay,
} from "./home-collection-utils";

/**
 * Filters for metrics calculation
 */
export interface MetricsFilters {
  dateRange: { start: Date; end: Date };
  areaCode?: string;
  phlebotomistId?: string;
}

/**
 * Collection efficiency metrics
 */
export interface CollectionMetrics {
  totalCollections: number;
  completedCollections: number;
  cancelledCollections: number;
  cancellationRate: number;
  averageCollectionsPerRoute: number;
  averageTimePerCollection: number;
  phlebotomistPerformance: Array<{
    phlebotomistId: string;
    name: string;
    collectionsCompleted: number;
    averageTime: number;
  }>;
  statusBreakdown: {
    scheduled: number;
    en_route: number;
    collected: number;
    completed: number;
    cancelled: number;
  };
  areaBreakdown: Array<{
    areaCode: string;
    areaName: string;
    totalCollections: number;
    completedCollections: number;
  }>;
}

/**
 * HomeCollectionMetricsService
 *
 * Purpose: Calculate analytics and metrics for home collection operations
 *
 * Responsibilities:
 * - Calculate collection efficiency metrics
 * - Analyze phlebotomist performance
 * - Generate status and area breakdowns
 * - Track cancellation rates and route efficiency
 *
 * Business Rules:
 * - Date range is required for all metrics
 * - Metrics can be filtered by area code and phlebotomist
 * - Completed collections include "collected" and "completed" statuses
 * - Average time calculated from sample collection to reception
 *
 * Follows ADR-001: Service Layer Pattern
 */
export class HomeCollectionMetricsService {
  // ==========================================================================
  // ANALYTICS OPERATIONS
  // ==========================================================================

  /**
   * Get collection efficiency metrics
   * Calculates total, completed, cancelled collections
   * Calculates cancellation rate, average collections per route, average time per collection
   * Groups by status, phlebotomist, and area
   * Applies date range and filter criteria
   *
   * @param tenantId - Tenant identifier
   * @param filters - Metrics filters (date range required, area code and phlebotomist optional)
   * @returns Collection metrics with breakdowns
   * @throws Error if date range not provided
   *
   * Business Logic:
   * - Validates date range is provided
   * - Normalizes dates to start/end of day
   * - Queries appointments with filters
   * - Calculates total/completed/cancelled counts
   * - Calculates cancellation rate
   * - Calculates average collections per route
   * - Calculates average time per collection (from collected to received)
   * - Groups by phlebotomist with performance metrics
   * - Groups by status for breakdown
   * - Groups by area for breakdown
   *
   * Validations:
   * - dateRange must be provided
   * - dateRange.start must be provided
   * - dateRange.end must be provided
   */
  static async getMetrics(
    tenantId: string,
    filters: MetricsFilters,
  ): Promise<CollectionMetrics> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Validate inputs
    if (
      !filters.dateRange ||
      !filters.dateRange.start ||
      !filters.dateRange.end
    ) {
      throw new Error("Date range is required for metrics calculation");
    }

    // Normalize date range to start/end of day
    const startOfDay = normalizeToStartOfDay(filters.dateRange.start);
    const endOfDay = normalizeToEndOfDay(filters.dateRange.end);

    // Build where clause for appointments
    const where: any = {
      tenantId,
      bookingType: "home_collection",
      appointmentDate: {
        gte: startOfDay,
        lte: endOfDay,
      },
    };

    // Apply area code filter
    if (filters.areaCode) {
      where.collectionPincode = filters.areaCode;
    }

    // Apply phlebotomist filter (via homeCollectionSlot)
    if (filters.phlebotomistId) {
      where.homeCollectionSlot = {
        phlebotomistId: filters.phlebotomistId,
      };
    }

    // Fetch all appointments in the date range with filters
    const appointments = await db.appointment.findMany({
      where,
      include: {
        homeCollectionSlot: {
          select: {
            id: true,
            areaCode: true,
            areaName: true,
            routeId: true,
            phlebotomistId: true,
          },
        },
      },
    });

    // Fetch lab orders for these appointments to get timing data
    const patientIds = appointments.map((apt) => apt.patientId);
    const labOrders = await db.labOrder.findMany({
      where: {
        tenantId,
        patientId: { in: patientIds },
        sourceType: "home_collection",
      },
      select: {
        id: true,
        patientId: true,
        phlebotomistId: true,
        sampleCollectedAt: true,
        sampleReceivedAt: true,
        status: true,
      },
    });

    // Create a map of patientId -> labOrder for quick lookup
    const labOrderMap = new Map(
      labOrders.map((order) => [order.patientId, order]),
    );

    // Calculate total collections
    const totalCollections = appointments.length;

    // Calculate status breakdown
    const statusBreakdown = {
      scheduled: 0,
      en_route: 0,
      collected: 0,
      completed: 0,
      cancelled: 0,
    };

    appointments.forEach((apt) => {
      const status = apt.status as keyof typeof statusBreakdown;
      if (status in statusBreakdown) {
        statusBreakdown[status]++;
      }
    });

    // Calculate completed and cancelled collections
    const completedCollections =
      statusBreakdown.collected + statusBreakdown.completed;
    const cancelledCollections = statusBreakdown.cancelled;

    // Calculate cancellation rate
    const cancellationRate =
      totalCollections > 0
        ? (cancelledCollections / totalCollections) * 100
        : 0;

    // Calculate average collections per route
    const uniqueRoutes = new Set(
      appointments
        .map((apt) => apt.homeCollectionSlot?.routeId)
        .filter(
          (routeId): routeId is string =>
            routeId !== null && routeId !== undefined,
        ),
    );
    const routeCount = uniqueRoutes.size;
    const averageCollectionsPerRoute =
      routeCount > 0 ? totalCollections / routeCount : 0;

    // Calculate average time per collection
    // Time = sampleReceivedAt - sampleCollectedAt (in minutes)
    let totalCollectionTime = 0;
    let collectionsWithTime = 0;

    labOrders.forEach((order) => {
      if (order.sampleCollectedAt && order.sampleReceivedAt) {
        const collectedTime = new Date(order.sampleCollectedAt).getTime();
        const receivedTime = new Date(order.sampleReceivedAt).getTime();
        const timeDiff = receivedTime - collectedTime;
        if (timeDiff > 0) {
          totalCollectionTime += timeDiff;
          collectionsWithTime++;
        }
      }
    });

    const averageTimePerCollection =
      collectionsWithTime > 0
        ? totalCollectionTime / collectionsWithTime / (1000 * 60) // Convert to minutes
        : 0;

    // Calculate phlebotomist performance
    const phlebotomistMap = new Map<
      string,
      {
        collectionsCompleted: number;
        totalTime: number;
        collectionsWithTime: number;
      }
    >();

    appointments.forEach((apt) => {
      const phlebotomistId = apt.homeCollectionSlot?.phlebotomistId;
      if (
        phlebotomistId &&
        (apt.status === "collected" || apt.status === "completed")
      ) {
        if (!phlebotomistMap.has(phlebotomistId)) {
          phlebotomistMap.set(phlebotomistId, {
            collectionsCompleted: 0,
            totalTime: 0,
            collectionsWithTime: 0,
          });
        }
        const stats = phlebotomistMap.get(phlebotomistId)!;
        stats.collectionsCompleted++;

        // Add timing data if available
        const labOrder = labOrderMap.get(apt.patientId);
        if (labOrder?.sampleCollectedAt && labOrder?.sampleReceivedAt) {
          const collectedTime = new Date(labOrder.sampleCollectedAt).getTime();
          const receivedTime = new Date(labOrder.sampleReceivedAt).getTime();
          const timeDiff = receivedTime - collectedTime;
          if (timeDiff > 0) {
            stats.totalTime += timeDiff;
            stats.collectionsWithTime++;
          }
        }
      }
    });

    // Fetch phlebotomist names
    const phlebotomistIds = Array.from(phlebotomistMap.keys());
    const phlebotomists = await db.user.findMany({
      where: {
        id: { in: phlebotomistIds },
        tenantId,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
      },
    });

    const phlebotomistNameMap = new Map(
      phlebotomists.map((p) => [p.id, `${p.firstName} ${p.lastName}`]),
    );

    const phlebotomistPerformance = Array.from(phlebotomistMap.entries()).map(
      ([phlebotomistId, stats]) => ({
        phlebotomistId,
        name: phlebotomistNameMap.get(phlebotomistId) || "Unknown",
        collectionsCompleted: stats.collectionsCompleted,
        averageTime:
          stats.collectionsWithTime > 0
            ? stats.totalTime / stats.collectionsWithTime / (1000 * 60) // Convert to minutes
            : 0,
      }),
    );

    // Calculate area breakdown
    const areaMap = new Map<
      string,
      {
        areaName: string;
        totalCollections: number;
        completedCollections: number;
      }
    >();

    appointments.forEach((apt) => {
      const areaCode = apt.homeCollectionSlot?.areaCode;
      const areaName = apt.homeCollectionSlot?.areaName;
      if (areaCode && areaName) {
        if (!areaMap.has(areaCode)) {
          areaMap.set(areaCode, {
            areaName,
            totalCollections: 0,
            completedCollections: 0,
          });
        }
        const stats = areaMap.get(areaCode)!;
        stats.totalCollections++;
        if (apt.status === "collected" || apt.status === "completed") {
          stats.completedCollections++;
        }
      }
    });

    const areaBreakdown = Array.from(areaMap.entries()).map(
      ([areaCode, stats]) => ({
        areaCode,
        areaName: stats.areaName,
        totalCollections: stats.totalCollections,
        completedCollections: stats.completedCollections,
      }),
    );

    return {
      totalCollections,
      completedCollections,
      cancelledCollections,
      cancellationRate: Math.round(cancellationRate * 100) / 100, // Round to 2 decimal places
      averageCollectionsPerRoute:
        Math.round(averageCollectionsPerRoute * 100) / 100,
      averageTimePerCollection:
        Math.round(averageTimePerCollection * 100) / 100,
      phlebotomistPerformance,
      statusBreakdown,
      areaBreakdown,
    };
  }
}
