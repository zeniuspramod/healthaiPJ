/**
 * Imaging Order Query Service
 *
 * Responsibility: Order retrieval and filtering
 *
 * Business Rules:
 * - Supports status, patient, date range, and search filters
 * - Default pagination: 50 results
 * - Orders by createdAt ascending (FIFO) or priority descending
 * - Verifies tenant ownership on all queries
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import { buildOrderWhereClause } from "./imaging-order-utils";

/**
 * ImagingOrderQueryService
 *
 * Handles retrieval and filtering of imaging orders
 */
export class ImagingOrderQueryService {
  /**
   * Get imaging orders with filtering and pagination
   *
   * @param tenantId - Tenant identifier
   * @param options - Filter and pagination options
   * @returns Object with orders array, total count, and pagination metadata
   *
   * Business Logic:
   * - Supports status filter (single or multiple)
   * - Supports patient filter
   * - Supports date range filter
   * - Supports search (order number, patient name, MRN)
   * - Default pagination: 50 results
   * - Orders by createdAt ascending (FIFO) by default
   *
   * Validations:
   * - Tenant context required
   * - All filters are optional
   */
  static async getImagingOrders(
    tenantId: string,
    options?: {
      status?: string | string[];
      patientId?: string;
      dateFrom?: Date;
      dateTo?: Date;
      search?: string;
      skip?: number;
      take?: number;
      orderBy?: "createdAt" | "priority";
    },
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Build where clause using utility
    const where = buildOrderWhereClause(tenantId, options);

    // Get total count for pagination
    const total = await db.imagingOrder.count({ where });

    // Build orderBy clause
    const orderByClause =
      options?.orderBy === "priority"
        ? [{ priority: "desc" as const }, { createdAt: "asc" as const }]
        : { createdAt: "asc" as const };

    // Execute query with pagination
    const orders = await db.imagingOrder.findMany({
      where,
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            mrn: true,
          },
        },
        service: {
          select: {
            id: true,
            name: true,
            category: true,
          },
        },
        items: true,
      },
      orderBy: orderByClause,
      skip: options?.skip || 0,
      take: options?.take || 50,
    });

    return {
      orders,
      total,
      pageSize: options?.take || 50,
      currentPage: Math.floor((options?.skip || 0) / (options?.take || 50)) + 1,
    };
  }

  /**
   * Get imaging order by ID
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Order ID
   * @returns Imaging order with related data or null if not found
   *
   * Business Logic:
   * - Verifies tenant ownership
   * - Includes items, patient, and referring provider
   *
   * Validations:
   * - Order must belong to tenant
   *
   * Side Effects:
   * - None (read-only operation)
   */
  static async getImagingOrderById(tenantId: string, orderId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.imagingOrder.findFirst({
      where: { id: orderId, tenantId },
      include: {
        items: true,
        patient: true,
        referringProvider: true,
      },
    });
  }

  /**
   * Get order by ID (legacy method - use getImagingOrderById instead)
   * @deprecated Use getImagingOrderById for consistency
   */
  static async getOrderById(tenantId: string, orderId: string) {
    return this.getImagingOrderById(tenantId, orderId);
  }

  /**
   * Get imaging orders by patient
   */
  static async getOrdersByPatient(tenantId: string, patientId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.imagingOrder.findMany({
      where: { patientId, tenantId },
      include: {
        items: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  /**
   * Get imaging orders by status
   */
  static async getOrdersByStatus(
    tenantId: string,
    status: "scheduled" | "in_progress" | "completed" | "cancelled",
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.imagingOrder.findMany({
      where: { status, tenantId },
      include: {
        items: true,
        patient: true,
      },
      orderBy: { createdAt: "asc" },
    });
  }

  /**
   * Get active imaging queue (scheduled and in-progress orders)
   */
  static async getActiveQueue(tenantId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.imagingOrder.findMany({
      where: {
        tenantId,
        status: {
          in: ["scheduled", "in_progress"],
        },
      },
      include: {
        items: true,
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            mrn: true,
            dateOfBirth: true,
            gender: true,
            phone: true,
          },
        },
        referringProvider: {
          select: {
            id: true,
            name: true,
            type: true,
          },
        },
      },
      orderBy: [
        { priority: "desc" }, // urgent first
        { createdAt: "asc" }, // then FIFO
      ],
    });
  }

  /**
   * Get order with full details
   */
  static async getOrderWithDetails(tenantId: string, orderId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const order = await db.imagingOrder.findFirst({
      where: { id: orderId, tenantId },
      include: {
        items: {
          include: {
            service: true,
          },
        },
        patient: true,
        referringProvider: true,
      },
    });

    if (!order) {
      return null;
    }

    // Get tenant config with branding from diagnostic database
    const tenantConfig = await db.tenantConfig.findUnique({
      where: { tenantId },
      select: {
        tenantName: true,
        legalName: true,
        addressLine1: true,
        addressLine2: true,
        city: true,
        state: true,
        postalCode: true,
        gstin: true,
        phone: true,
        email: true,
        logoUrl: true,
      },
    });

    // Build address string from branding configuration
    const addressParts = [
      tenantConfig?.addressLine1,
      tenantConfig?.addressLine2,
      tenantConfig?.city,
      tenantConfig?.state,
      tenantConfig?.postalCode,
    ].filter(Boolean);

    // Return order with tenant branding
    return {
      ...order,
      tenant: {
        name:
          tenantConfig?.legalName ||
          tenantConfig?.tenantName ||
          "Diagnostic Center",
        address: addressParts.length > 0 ? addressParts.join(", ") : "",
        phone: tenantConfig?.phone || "",
        email: tenantConfig?.email || "",
        gstin: tenantConfig?.gstin || "",
        logoUrl: tenantConfig?.logoUrl || null,
      },
    };
  }

  /**
   * Get released imaging reports with filtering and pagination
   *
   * @param tenantId - Tenant identifier
   * @param filters - Filter options
   * @returns Object with reports array and total count
   *
   * Business Logic:
   * - Only returns orders with status='released'
   * - Supports date range filtering on releasedAt
   * - Supports patient search (name or MRN)
   * - Returns paginated results
   * - Sorted by releasedAt DESC (newest first)
   *
   * Validations:
   * - Tenant context required
   *
   * Side Effects:
   * - None (read-only operation)
   */
  static async getReleasedImagingReports(
    tenantId: string,
    filters: {
      startDate?: Date;
      endDate?: Date;
      search?: string;
      page: number;
      pageSize: number;
    },
  ): Promise<{ reports: any[]; total: number }> {
    try {
      const { db } = await getDiagnosticTenantContext(tenantId);

      // Build where clause
      const where: any = {
        tenantId,
        status: "released",
      };

      // Date range filter on updatedAt (when status changed to released)
      // Note: ImagingOrder doesn't have releasedAt field, using updatedAt instead
      if (filters.startDate || filters.endDate) {
        where.updatedAt = {};
        if (filters.startDate) {
          where.updatedAt.gte = filters.startDate;
        }
        if (filters.endDate) {
          where.updatedAt.lte = filters.endDate;
        }
      }

      // Patient search filter
      if (filters.search) {
        where.patient = {
          OR: [
            { firstName: { contains: filters.search, mode: "insensitive" } },
            { lastName: { contains: filters.search, mode: "insensitive" } },
            { mrn: { contains: filters.search, mode: "insensitive" } },
          ],
        };
      }

      // Get total count
      const total = await db.imagingOrder.count({ where });

      // Get paginated results
      const reports = await db.imagingOrder.findMany({
        where,
        include: {
          patient: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              mrn: true,
              dateOfBirth: true,
              phone: true,
              email: true,
            },
          },
          items: {
            select: {
              serviceName: true,
            },
          },
        },
        orderBy: {
          updatedAt: "desc", // Newest first
        },
        skip: (filters.page - 1) * filters.pageSize,
        take: filters.pageSize,
      });

      return { reports, total };
    } catch (error) {
      console.error(
        "[ImagingOrderQueryService] Error in getReleasedImagingReports:",
        error,
      );
      throw error;
    }
  }
}
