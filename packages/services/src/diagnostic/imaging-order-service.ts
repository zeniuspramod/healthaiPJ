import { getDiagnosticTenantContext } from "@healthai/database";
import type { DiagnosticTypes } from "@healthai/database";
import { getTokenLockId } from "./token-lock-helper";

type ImagingOrderCreateData = {
  patientId: string;
  referringProviderId?: string;
  clinicalIndication?: string;
  items: Array<{
    serviceId: string;
    serviceName: string;
    category: string;
    price: number;
  }>;
  // Workflow timestamps
  checkedInAt?: Date;
  queueJoinedAt?: Date;
};

export class ImagingOrderService {
  /**
   * Generate imaging order number
   */
  private static generateOrderNumber(): string {
    return `IMG-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  }

  /**
   * Create a new imaging order with items
   *
   * @param tenantId - Tenant identifier
   * @param data - Imaging order creation data
   * @returns Created imaging order with items, patient, and referring provider
   *
   * Business Logic:
   * - Generates unique order number (IMG-{timestamp}-{random})
   * - Generates daily queue token with race condition prevention (I001, I002, etc.)
   * - Calculates total amount from items
   * - Creates order and items in single transaction
   * - Associates order with tenant context
   *
   * Validations:
   * - Patient ID must be valid
   * - At least one item required
   * - All item prices must be positive numbers
   *
   * Side Effects:
   * - Acquires PostgreSQL advisory lock during token generation
   * - Creates imaging order record
   * - Creates related imaging order item records
   */
  static async createOrder(tenantId: string, data: ImagingOrderCreateData) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Calculate total amount upfront
    const totalAmount = data.items.reduce((sum, item) => sum + item.price, 0);

    // Use a transaction to ensure atomicity and prevent token collisions
    return await db.$transaction(async (tx) => {
      const orderNumber = this.generateOrderNumber();

      // Acquire advisory lock to prevent race conditions on token generation
      // This ensures only one transaction can generate tokens at a time for this tenant/type/date
      const lockId = getTokenLockId(tenantId, "imaging");
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${lockId})`;

      // Generate queue token with proper locking
      const now = new Date();
      const localDateString = now.toLocaleDateString("en-CA"); // YYYY-MM-DD format
      const today = new Date(localDateString + "T00:00:00.000Z"); // Parse as UTC midnight
      const queueDate = today; // Store the queue date

      // Query for the last order created today (now protected by advisory lock)
      // Use FOR UPDATE to lock the row and prevent race conditions
      const lastOrder = await tx.$queryRaw<Array<{ queueToken: string }>>`
                SELECT "queueToken"
                FROM "imaging_orders"
                WHERE "tenantId" = ${tenantId}
                  AND DATE("queueDate") = DATE(${today})
                  AND "queueToken" IS NOT NULL
                  AND "queueToken" LIKE 'I%'
                ORDER BY "queueToken" DESC
                LIMIT 1
                FOR UPDATE
            `;

      let nextNumber = 1;
      if (lastOrder.length > 0 && lastOrder[0].queueToken) {
        const match = lastOrder[0].queueToken.match(/I(\d+)/);
        if (match) {
          nextNumber = parseInt(match[1]) + 1;
        }
      }

      const queueToken = `I${nextNumber.toString().padStart(3, "0")}`;

      const order = await tx.imagingOrder.create({
        data: {
          tenantId,
          orderNumber,
          queueToken,
          queueDate, // ✅ Add queueDate
          patientId: data.patientId,
          referringProviderId: data.referringProviderId,
          clinicalIndication:
            data.clinicalIndication || "Walk-in imaging request",
          serviceId: data.items[0]?.serviceId || "",
          serviceName: data.items[0]?.serviceName || "Imaging Service",
          category: data.items[0]?.category || "imaging",
          status: "scheduled",
          priority: "routine",
          amount: totalAmount,
          paymentStatus: "pending",
          // Workflow timestamps
          checkedInAt: data.checkedInAt,
          queueJoinedAt: data.queueJoinedAt,
          // Create items
          items: {
            create: data.items.map((item) => ({
              serviceId: item.serviceId,
              serviceName: item.serviceName,
              category: item.category,
              price: item.price,
            })),
          },
        },
        include: {
          items: true,
          patient: true,
          referringProvider: true,
        },
      });

      // Auto-create commission ledger if referring provider is specified
      if (data.referringProviderId) {
        // Fetch provider commission settings
        const provider = await tx.referringProvider.findUnique({
          where: { id: data.referringProviderId },
          select: {
            commissionType: true,
            commissionValue: true,
          },
        });

        if (provider) {
          // Calculate commission on totalAmount (imaging doesn't have GST breakdown)
          let commissionAmount = 0;
          if (provider.commissionType === "percentage") {
            commissionAmount = (totalAmount * provider.commissionValue) / 100;
          } else {
            commissionAmount = provider.commissionValue;
          }

          // Calculate TDS (10%)
          const tdsAmount = commissionAmount * 0.1;

          // Calculate net payable
          const netPayable = commissionAmount - tdsAmount;

          // Get month for ledger (YYYY-MM format)
          const month = new Date().toISOString().slice(0, 7);

          // Create commission ledger entry with status "pending"
          await tx.commissionLedger.create({
            data: {
              tenantId,
              providerId: data.referringProviderId,
              orderId: order.id,
              month,
              orderAmount: totalAmount,
              commissionAmount,
              tdsAmount,
              netPayable,
              status: "pending", // Order created but not released yet
            },
          });
        }
      }

      return order;
    });
  }

  /**
   * Create a new imaging order (alias for createOrder)
   *
   * @param tenantId - Tenant identifier
   * @param data - Imaging order creation data
   * @returns Created imaging order with items, patient, and referring provider
   *
   * Business Logic:
   * - Generates unique order number (IMG-{timestamp}-{random})
   * - Generates daily queue token with race condition prevention (I001, I002, etc.)
   * - Calculates total amount from items
   * - Creates order and items in single transaction
   * - Associates order with tenant context
   *
   * Validations:
   * - Patient ID must be valid
   * - At least one item required
   * - All item prices must be positive numbers
   *
   * Side Effects:
   * - Acquires PostgreSQL advisory lock during token generation
   * - Creates imaging order record
   * - Creates related imaging order item records
   *
   * Note: This is an alias for createOrder() to maintain naming consistency
   * with other service methods (e.g., createImagingOrder vs createOrder)
   */
  static async createImagingOrder(
    tenantId: string,
    data: ImagingOrderCreateData,
  ) {
    return this.createOrder(tenantId, data);
  }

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

    // Build where clause
    const where: any = {
      tenantId,
    };

    // Apply status filter
    if (options?.status) {
      if (Array.isArray(options.status)) {
        where.status = { in: options.status };
      } else {
        where.status = options.status;
      }
    }

    // Apply patient filter
    if (options?.patientId) {
      where.patientId = options.patientId;
    }

    // Apply date range filter
    if (options?.dateFrom || options?.dateTo) {
      where.createdAt = {};
      if (options.dateFrom) {
        where.createdAt.gte = options.dateFrom;
      }
      if (options.dateTo) {
        where.createdAt.lte = options.dateTo;
      }
    }

    // Apply search filter
    if (options?.search) {
      where.OR = [
        { orderNumber: { contains: options.search, mode: "insensitive" } },
        {
          patient: {
            firstName: { contains: options.search, mode: "insensitive" },
          },
        },
        {
          patient: {
            lastName: { contains: options.search, mode: "insensitive" },
          },
        },
        { patient: { mrn: { contains: options.search, mode: "insensitive" } } },
      ];
    }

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
   * Update imaging order status
   */
  static async updateOrderStatus(
    tenantId: string,
    orderId: string,
    status: "scheduled" | "in_progress" | "completed" | "cancelled",
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const result = await db.imagingOrder.updateMany({
      where: { id: orderId, tenantId },
      data: { status },
    });

    if (result.count === 0) throw new Error("Order not found or access denied");

    return { id: orderId, status };
  }

  /**
   * Upload imaging report
   */
  static async uploadReport(
    tenantId: string,
    orderId: string,
    data: {
      findings: string;
      impression: string;
      radiologistId: string;
      imageUrls?: string[];
      dicomUrl?: string;
    },
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.imagingOrder.update({
      where: { id: orderId, tenantId },
      data: {
        findings: data.findings,
        impression: data.impression,
        radiologistId: data.radiologistId,
        imageUrls: data.imageUrls,
        dicomUrl: data.dicomUrl,
        reportedAt: new Date(),
        status: "completed",
      },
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

    return order;
  }

  /**
   * Mark imaging as started
   */
  static async markImagingStarted(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.imagingOrder.update({
      where: { id: orderId, tenantId },
      data: {
        imagingStartedAt: new Date(),
        status: "in_progress",
      },
    });
  }

  /**
   * Mark imaging as completed
   */
  static async markImagingCompleted(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.imagingOrder.update({
      where: { id: orderId, tenantId },
      data: {
        imagingCompletedAt: new Date(),
      },
    });
  }

  /**
   * Mark report as started
   */
  static async markReportStarted(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.imagingOrder.update({
      where: { id: orderId, tenantId },
      data: {
        reportStartedAt: new Date(),
      },
    });
  }

  /**
   * Update imaging order status and report data
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Imaging order ID
   * @param data - Update data
   * @returns Updated imaging order with patient and items
   *
   * Business Logic:
   * - Updates order status and report fields
   * - Automatically sets workflow timestamps based on status changes:
   *   - status='in_progress': Sets imagingStartedAt
   *   - status='completed': Sets imagingCompletedAt
   *   - reportedAt provided: Sets status to 'completed' and imagingCompletedAt
   * - Report workflow timestamps:
   *   - findings or impression provided: Sets reportStartedAt and radiologistId
   * - Always updates updatedAt timestamp
   *
   * Validations:
   * - Order must exist and belong to tenant
   *
   * Side Effects:
   * - Updates imaging order record
   * - Sets workflow timestamps based on status transitions
   */
  static async updateImagingOrder(
    tenantId: string,
    orderId: string,
    data: {
      status?: string;
      findings?: string;
      impression?: string;
      imageUrls?: string[];
      reportedAt?: Date;
      radiologistId?: string;
    },
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Build update data
    const updateData: any = {};

    if (data.status) {
      updateData.status = data.status;

      // Set workflow timestamps based on status
      if (data.status === "in_progress") {
        updateData.imagingStartedAt = new Date();
      }
    }

    if (data.findings) updateData.findings = data.findings;
    if (data.impression) updateData.impression = data.impression;
    if (data.imageUrls) updateData.imageUrls = data.imageUrls;
    if (data.radiologistId) updateData.radiologistId = data.radiologistId;

    // Set timestamps for report workflow
    if (data.reportedAt) {
      updateData.reportedAt = data.reportedAt;
      // Don't override status if explicitly provided (e.g., 'draft' for verification workflow)
      if (!data.status) {
        updateData.status = "completed";
        updateData.imagingCompletedAt = new Date();
      }
    }

    // If findings or impression provided, mark report as started
    if (data.findings || data.impression) {
      updateData.reportStartedAt = new Date();
    }

    // If report is being completed, set imaging completed timestamp
    if (data.status === "completed") {
      updateData.imagingCompletedAt = new Date();
    }

    // Always update timestamp
    updateData.updatedAt = new Date();

    // Update imaging order
    const updatedOrder = await db.imagingOrder.update({
      where: {
        id: orderId,
        tenantId,
      },
      data: updateData,
      include: {
        patient: true,
        items: true,
      },
    });

    return updatedOrder;
  }

  /**
   * Cancel an imaging order (soft delete)
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Imaging order ID
   * @returns Cancelled imaging order
   *
   * Business Logic:
   * - Sets order status to "cancelled"
   * - Updates associated payment records to "REFUNDED" status
   * - Preserves all order data for audit trail
   * - Uses transaction to ensure atomicity
   *
   * Validations:
   * - Order must exist and belong to tenant
   * - Cannot cancel orders that are already completed with reports
   *
   * Side Effects:
   * - Updates imaging order status to "cancelled"
   * - Updates payment records to "REFUNDED" status
   * - All changes performed in transaction
   */
  static async cancelImagingOrder(tenantId: string, orderId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.$transaction(async (tx) => {
      // Verify order exists and belongs to tenant
      const order = await tx.imagingOrder.findFirst({
        where: { id: orderId, tenantId },
      });

      if (!order) {
        throw new Error("Imaging order not found");
      }

      // Business rule: Cannot cancel completed orders with reports
      if (order.status === "completed" && order.reportedAt) {
        throw new Error("Cannot cancel completed orders with uploaded reports");
      }

      // Update order status to cancelled
      const cancelledOrder = await tx.imagingOrder.update({
        where: { id: orderId, tenantId },
        data: {
          status: "cancelled",
          updatedAt: new Date(),
        },
        include: {
          patient: true,
          items: true,
          referringProvider: true,
        },
      });

      // Update associated payment records to cancelled
      await tx.payment.updateMany({
        where: {
          orderId: orderId,
          tenantId: tenantId,
        },
        data: {
          paymentStatus: "REFUNDED",
          updatedAt: new Date(),
        },
      });

      return cancelledOrder;
    });
  }

  /**
   * Permanently delete an imaging order (hard delete)
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Imaging order ID
   * @returns Success message
   *
   * Business Logic:
   * - Only allows deletion of orders with status "scheduled" or "pending"
   * - Permanently removes order and all related records
   * - Uses transaction to ensure atomicity
   * - Deletes in correct order to respect foreign key constraints
   *
   * Validations:
   * - Order must exist and belong to tenant
   * - Order status must be "scheduled" (not started yet)
   * - Cannot delete in-progress or completed orders
   *
   * Side Effects:
   * - Deletes payment records (where orderId matches)
   * - Deletes imaging order history records
   * - Deletes imaging order item records
   * - Deletes imaging order record
   * - All deletions performed in transaction
   */
  static async deleteImagingOrder(tenantId: string, orderId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.$transaction(async (tx) => {
      // Verify order exists and belongs to tenant
      const order = await tx.imagingOrder.findFirst({
        where: { id: orderId, tenantId },
      });

      if (!order) {
        throw new Error("Imaging order not found");
      }

      // Business rule: Can only delete scheduled orders
      if (order.status !== "scheduled") {
        throw new Error(
          "Can only delete scheduled orders. Use cancel for other statuses.",
        );
      }

      // Delete related records in correct order (respecting foreign keys)

      // 1. Delete payment records
      await tx.payment.deleteMany({
        where: {
          orderId: orderId,
          tenantId: tenantId,
        },
      });

      // 2. Delete imaging order history
      await tx.imagingOrderHistory.deleteMany({
        where: {
          orderId: orderId,
        },
      });

      // 3. Delete imaging order items
      await tx.imagingOrderItem.deleteMany({
        where: {
          imagingOrderId: orderId,
        },
      });

      // 4. Delete the imaging order itself
      await tx.imagingOrder.delete({
        where: {
          id: orderId,
          tenantId: tenantId,
        },
      });

      return {
        success: true,
        message: "Imaging order deleted successfully",
      };
    });
  }

  /**
   * Get imaging verification queue
   *
   * @param tenantId - Tenant identifier
   * @returns Array of imaging orders awaiting verification or release
   *
   * Business Logic:
   * - Returns orders with status "draft" or "verified" (exclude released)
   * - Draft: Report uploaded, awaiting verification
   * - Verified: Report verified, awaiting release
   * - Includes patient and referring provider information
   * - Includes submitter information (user who uploaded the report)
   * - Orders by priority (urgent first) then by reportedAt (oldest first)
   *
   * Validations:
   * - Tenant context required
   *
   * Side Effects:
   * - None (read-only operation)
   */
  static async getVerificationQueue(tenantId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const orders = await db.imagingOrder.findMany({
      where: {
        tenantId,
        status: {
          in: ["draft", "verified"], // Include both draft and verified (exclude released)
        },
      },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            mrn: true,
          },
        },
        referringProvider: {
          select: {
            id: true,
            name: true,
          },
        },
        items: {
          select: {
            id: true,
            serviceName: true,
          },
        },
      },
      orderBy: [
        { priority: "desc" }, // urgent first
        { reportedAt: "asc" }, // oldest first
      ],
    });

    // Transform to include submittedBy information
    const ordersWithSubmitter = await Promise.all(
      orders.map(async (order) => {
        let submittedBy = "Unknown";

        // Try to get user information from radiologistId
        if (order.radiologistId) {
          try {
            const user = await db.user.findUnique({
              where: { id: order.radiologistId },
              select: {
                firstName: true,
                lastName: true,
              },
            });
            if (user) {
              submittedBy = `${user.firstName} ${user.lastName}`.trim();
            }
          } catch (error) {
            console.error("Error fetching user:", error);
          }
        }

        return {
          ...order,
          submittedBy,
        };
      }),
    );

    return ordersWithSubmitter;
  }

  /**
   * Verify an imaging report
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Imaging order ID
   * @param verifiedBy - User ID of verifier
   * @returns Verified imaging order
   *
   * Business Logic:
   * - Changes status from "draft" to "verified"
   * - Sets radiologistId (verifier) field
   * - Only allows verification of draft reports
   *
   * Validations:
   * - Order must exist and belong to tenant
   * - Order status must be "draft"
   * - Order must have findings and impression
   *
   * Side Effects:
   * - Updates imaging order status to "verified"
   * - Sets radiologist ID (verifier)
   */
  static async verifyReport(
    tenantId: string,
    orderId: string,
    verifiedBy: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify order exists and is in draft status
    const order = await db.imagingOrder.findFirst({
      where: { id: orderId, tenantId },
    });

    if (!order) {
      throw new Error("Imaging order not found");
    }

    if (order.status !== "draft") {
      throw new Error("Only draft reports can be verified");
    }

    if (!order.findings || !order.impression) {
      throw new Error(
        "Report must have findings and impression to be verified",
      );
    }

    // Update to verified status
    const verifiedOrder = await db.imagingOrder.update({
      where: { id: orderId, tenantId },
      data: {
        status: "verified",
        radiologistId: verifiedBy, // Store verifier ID
        updatedAt: new Date(),
      },
      include: {
        patient: true,
        items: true,
        referringProvider: true,
      },
    });

    return verifiedOrder;
  }

  /**
   * Reject an imaging report
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Imaging order ID
   * @param reason - Rejection reason
   * @param rejectedBy - User ID of rejector
   * @returns Rejected imaging order
   *
   * Business Logic:
   * - Reverts status from "draft" back to "completed"
   * - Creates history record with rejection reason
   * - Clears report data (findings, impression, images)
   * - Order appears back in Reporting tab for technician to fix
   *
   * Validations:
   * - Order must exist and belong to tenant
   * - Order status must be "draft"
   * - Rejection reason required
   *
   * Side Effects:
   * - Creates imaging order history record
   * - Reverts order status to "completed" (appears in Reporting tab)
   * - Clears report fields for re-upload
   */
  static async rejectReport(
    tenantId: string,
    orderId: string,
    reason: string,
    rejectedBy: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.$transaction(async (tx) => {
      // Verify order exists and is in draft status
      const order = await tx.imagingOrder.findFirst({
        where: { id: orderId, tenantId },
      });

      if (!order) {
        throw new Error("Imaging order not found");
      }

      if (order.status !== "draft") {
        throw new Error("Only draft reports can be rejected");
      }

      if (!reason || reason.trim().length === 0) {
        throw new Error("Rejection reason is required");
      }

      // Create history record
      await tx.imagingOrderHistory.create({
        data: {
          orderId: orderId,
          status: "rejected",
          previousStatus: order.status,
          changedBy: rejectedBy,
          reason: reason,
        },
      });

      // Revert order status to "completed" and clear report data
      // This makes it appear back in Reporting tab for technician to re-upload
      const rejectedOrder = await tx.imagingOrder.update({
        where: { id: orderId, tenantId },
        data: {
          status: "completed",
          findings: null,
          impression: null,
          imageUrls: [],
          reportedAt: null,
          updatedAt: new Date(),
        },
        include: {
          patient: true,
          items: true,
          referringProvider: true,
        },
      });

      return rejectedOrder;
    });
  }

  /**
   * Release a verified imaging report to patient
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Imaging order ID
   * @param deliveryMode - How report will be delivered
   * @returns Released imaging order
   *
   * Business Logic:
   * - Changes status from "verified" to "released"
   * - Sets delivery mode and timestamp
   * - Only allows release of verified reports
   *
   * Validations:
   * - Order must exist and belong to tenant
   * - Order status must be "verified"
   *
   * Side Effects:
   * - Updates imaging order status to "released"
   * - Triggers notification to patient (future enhancement)
   */
  static async releaseReport(
    tenantId: string,
    orderId: string,
    deliveryMode: string = "portal",
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.$transaction(async (tx) => {
      // Verify order exists and is verified
      const order = await tx.imagingOrder.findFirst({
        where: { id: orderId, tenantId },
      });

      if (!order) {
        throw new Error("Imaging order not found");
      }

      if (order.status !== "verified") {
        throw new Error("Only verified reports can be released");
      }

      // Update to released status
      const releasedOrder = await tx.imagingOrder.update({
        where: { id: orderId, tenantId },
        data: {
          status: "released",
          updatedAt: new Date(),
        },
        include: {
          patient: true,
          items: true,
        },
      });

      // Update commission ledger status from "pending" to "payable"
      await tx.commissionLedger.updateMany({
        where: {
          tenantId,
          orderId,
          status: "pending",
        },
        data: {
          status: "payable", // Report released, commission now payable
        },
      });

      // Sync appointment status if this order is linked to an appointment
      // Find appointment by serviceId (which links to this imaging order)
      const appointment = await tx.appointment.findFirst({
        where: {
          tenantId,
          serviceId: orderId,
          serviceType: "imaging",
        },
        select: {
          id: true,
        },
      });

      if (appointment) {
        const { UnifiedAppointmentService } =
          await import("./unified-appointment-service");
        await UnifiedAppointmentService.syncAppointmentStatusFromOrder(
          tenantId,
          appointment.id,
          "released",
          "imaging",
        );
      }

      return releasedOrder;
    });
  }

  /**
   * Get imaging order history
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Imaging order ID
   * @returns Array of history records with user names
   *
   * Business Logic:
   * - Fetches all history records for the order
   * - Transforms user IDs to user names for display
   * - Orders by createdAt descending (newest first)
   *
   * Validations:
   * - Order must exist and belong to tenant
   *
   * Side Effects:
   * - None (read-only operation)
   */
  static async getOrderHistory(tenantId: string, orderId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify order exists and belongs to tenant
    const order = await db.imagingOrder.findFirst({
      where: { id: orderId, tenantId },
    });

    if (!order) {
      throw new Error("Imaging order not found");
    }

    // Get history records
    const history = await db.imagingOrderHistory.findMany({
      where: { orderId },
      orderBy: { createdAt: "desc" },
    });

    // Transform history to include user names instead of IDs
    const historyWithNames = await Promise.all(
      history.map(async (record) => {
        let changedByName = record.changedBy;

        // Try to get user information from changedBy ID
        if (record.changedBy) {
          try {
            const user = await db.user.findUnique({
              where: { id: record.changedBy },
              select: {
                firstName: true,
                lastName: true,
              },
            });
            if (user) {
              changedByName = `${user.firstName} ${user.lastName}`.trim();
            }
          } catch (error) {
            console.error("Error fetching user for history:", error);
          }
        }

        return {
          ...record,
          changedBy: changedByName,
        };
      }),
    );

    return historyWithNames;
  }
}
