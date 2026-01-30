/**
 * Lab Order Query Service
 *
 * Responsibility: Order retrieval and filtering
 *
 * Business Rules:
 * - Supports filtering by status, date, and search
 * - Includes related data (patient, items, samples, results)
 * - Orders by creation date (newest first)
 */

import { getDiagnosticTenantContext } from "@healthai/database";

/**
 * LabOrderQueryService
 *
 * Purpose: Handle lab order retrieval and filtering
 *
 * Responsibilities:
 * - Get all orders with filtering
 * - Get single order by ID
 * - Get orders by patient
 * - Get most recent order for patient
 */
export class LabOrderQueryService {
  /**
   * Get all lab orders with optional filtering
   *
   * @param tenantId - Tenant identifier
   * @param filters - Optional filters for status, search, and date
   * @returns Array of lab orders with related data
   *
   * Business Logic:
   * - Retrieves all lab orders for the tenant
   * - Supports filtering by status (comma-separated list)
   * - Supports search by patient name or order number
   * - Supports filtering by date (YYYY-MM-DD format)
   * - Includes patient, items, results, and samples data
   * - Orders by creation date (newest first)
   *
   * Validations:
   * - Tenant context is required
   * - All filters are optional
   *
   * Side Effects:
   * - None (read-only operation)
   */
  static async getLabOrders(
    tenantId: string,
    filters?: {
      status?: string;
      search?: string;
      date?: string;
    },
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Build where clause
    const where: any = { tenantId };

    // Filter by status (comma-separated list)
    if (filters?.status) {
      const statuses = filters.status.split(",").map((s) => s.trim());
      where.status = { in: statuses };
    }

    // Filter by date
    if (filters?.date) {
      const date = new Date(filters.date);
      const nextDay = new Date(date);
      nextDay.setDate(nextDay.getDate() + 1);

      where.createdAt = {
        gte: date,
        lt: nextDay,
      };
    }

    // Search by patient name or order number
    if (filters?.search) {
      where.OR = [
        { orderNumber: { contains: filters.search, mode: "insensitive" } },
        {
          patient: { name: { contains: filters.search, mode: "insensitive" } },
        },
      ];
    }

    return await db.labOrder.findMany({
      where,
      include: {
        patient: true,
        items: true,
        results: true,
        samples: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  /**
   * Get a single lab order by ID
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Lab order ID
   * @returns Lab order with related data or null if not found
   *
   * Business Logic:
   * - Retrieves a single lab order by ID
   * - Verifies tenant ownership
   * - Includes patient, items, samples, and results data
   * - Includes test and package details with parameters
   *
   * Validations:
   * - Lab order must belong to tenant
   *
   * Side Effects:
   * - None (read-only operation)
   */
  static async getLabOrderById(tenantId: string, orderId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.labOrder.findFirst({
      where: { id: orderId, tenantId },
      include: {
        patient: true,
        items: {
          include: {
            test: {
              include: {
                parameters: true,
              },
            },
            package: {
              include: {
                tests: {
                  include: {
                    test: {
                      include: {
                        parameters: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
        samples: true,
        results: true,
      },
    });
  }

  /**
   * Get orders by patient
   *
   * @param tenantId - Tenant identifier
   * @param patientId - Patient ID
   * @returns Array of lab orders for the patient
   *
   * Business Logic:
   * - Retrieves all orders for a specific patient
   * - Includes items and samples
   * - Orders by creation date (newest first)
   *
   * Validations:
   * - Patient must belong to tenant
   *
   * Side Effects:
   * - None (read-only operation)
   */
  static async getOrdersByPatient(tenantId: string, patientId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.labOrder.findMany({
      where: { patientId, tenantId },
      include: {
        items: true,
        samples: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  /**
   * Get the most recent lab order for a patient
   *
   * @param tenantId - Tenant identifier
   * @param patientId - Patient ID
   * @param withinSeconds - Optional time window in seconds (default: 10)
   * @returns Most recent lab order or null if not found
   *
   * Business Logic:
   * - Retrieves the most recent lab order for a patient
   * - Optionally filters by time window (e.g., within last 5 seconds)
   * - Useful for retrieving just-created orders
   * - Includes patient, items, samples, and results data
   *
   * Validations:
   * - Patient must belong to tenant
   *
   * Side Effects:
   * - None (read-only operation)
   */
  static async getMostRecentOrderForPatient(
    tenantId: string,
    patientId: string,
    withinSeconds?: number,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Build where clause
    const where: any = {
      tenantId,
      patientId,
    };

    // If time window specified, filter by creation time
    if (withinSeconds) {
      const cutoffTime = new Date();
      cutoffTime.setSeconds(cutoffTime.getSeconds() - withinSeconds);

      where.createdAt = {
        gte: cutoffTime,
      };
    }

    return await db.labOrder.findFirst({
      where,
      include: {
        patient: true,
        items: true,
        samples: true,
        results: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }
}
