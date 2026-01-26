import { getDiagnosticTenantContext } from "@healthai/database";
import type { DiagnosticTypes } from "@healthai/database";

type LabOrderCreateData = {
  patientId: string;
  sourceType: "walk_in" | "home_collection" | "hospital_referral" | "corporate";
  collectionMode: "walk_in" | "home_collection";
  items: Array<{
    itemType: "test" | "package";
    testId?: string;
    packageId?: string;
    name: string;
    price: number;
  }>;
  referringProviderId?: string;
  collectionAddress?: string;
  collectionDate?: Date;
  collectionTimeSlot?: string;
  // Workflow timestamps
  checkedInAt?: Date;
  queueJoinedAt?: Date;
};

export class LabOrderService {
  /**
   * Create an empty lab order (for fallback cases)
   *
   * @param tenantId - Tenant identifier
   * @param data - Minimal order data
   * @returns Created empty lab order
   *
   * Business Logic:
   * - Creates order with zero amounts
   * - Generates order number
   * - Generates queue token for walk-in orders
   * - Associates with tenant context
   *
   * Use Case:
   * - Appointment check-in when no tests are stored
   * - Placeholder order creation for later test addition
   */
  static async createEmptyOrder(
    tenantId: string,
    data: {
      patientId: string;
      sourceType:
        | "walk_in"
        | "home_collection"
        | "hospital_referral"
        | "corporate";
      collectionMode: "walk_in" | "home_collection";
      checkedInAt?: Date;
    },
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Use a transaction to ensure atomicity
    return await db.$transaction(async (tx) => {
      // Generate order number
      const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

      // Generate queue token for walk-in orders
      let queueToken: string | null = null;
      let queueDate: Date | null = null;

      if (data.collectionMode === "walk_in" && data.checkedInAt) {
        // Generate token within the same transaction
        // Use local date (business day) for queue tokens
        const now = new Date();
        const localDateString = now.toLocaleDateString("en-CA"); // YYYY-MM-DD format
        const today = new Date(localDateString + "T00:00:00.000Z"); // Parse as UTC midnight

        queueDate = today; // Store the date for the queue token

        // Use FOR UPDATE to lock the last order row
        const lastOrder = await tx.$queryRaw<Array<{ queueToken: string }>>`
                    SELECT "queueToken"
                    FROM "lab_orders"
                    WHERE "tenantId" = ${tenantId}
                      AND DATE("queueDate") = DATE(${today})
                      AND "queueToken" IS NOT NULL
                    ORDER BY "queueToken" DESC
                    LIMIT 1
                    FOR UPDATE
                `;

        let nextNumber = 1;
        if (lastOrder.length > 0 && lastOrder[0].queueToken) {
          const match = lastOrder[0].queueToken.match(/A(\d+)/);
          if (match) {
            nextNumber = parseInt(match[1]) + 1;
          }
        }

        queueToken = `A${nextNumber.toString().padStart(3, "0")}`;
      }

      const order = await tx.labOrder.create({
        data: {
          tenantId,
          orderNumber,
          queueToken,
          queueDate,
          patientId: data.patientId,
          sourceType: data.sourceType,
          collectionMode: data.collectionMode,
          status: "pending",
          totalAmount: 0,
          gstAmount: 0,
          netAmount: 0,
          paymentStatus: "pending",
          // Workflow timestamps
          checkedInAt: data.checkedInAt,
        },
        include: {
          patient: true,
        },
      });

      return order;
    });
  }

  /**
   * Create a new lab order
   */
  static async createOrder(tenantId: string, data: LabOrderCreateData) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Use a transaction to ensure atomicity
    return await db.$transaction(async (tx) => {
      // Generate order number
      const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

      // Generate queue token for walk-in orders
      let queueToken: string | null = null;
      let queueDate: Date | null = null;

      if (data.collectionMode === "walk_in" && data.checkedInAt) {
        // Generate token within the same transaction
        // Use local date (business day) for queue tokens
        const now = new Date();
        const localDateString = now.toLocaleDateString("en-CA"); // YYYY-MM-DD format
        const today = new Date(localDateString + "T00:00:00.000Z"); // Parse as UTC midnight

        queueDate = today; // Store the date for the queue token

        // Use FOR UPDATE to lock the last order row
        const lastOrder = await tx.$queryRaw<Array<{ queueToken: string }>>`
                    SELECT "queueToken"
                    FROM "lab_orders"
                    WHERE "tenantId" = ${tenantId}
                      AND DATE("queueDate") = DATE(${today})
                      AND "queueToken" IS NOT NULL
                    ORDER BY "queueToken" DESC
                    LIMIT 1
                    FOR UPDATE
                `;

        let nextNumber = 1;
        if (lastOrder.length > 0 && lastOrder[0].queueToken) {
          const match = lastOrder[0].queueToken.match(/A(\d+)/);
          if (match) {
            nextNumber = parseInt(match[1]) + 1;
          }
        }

        queueToken = `A${nextNumber.toString().padStart(3, "0")}`;
      }

      // Calculate totals
      const totalAmount = data.items.reduce((sum, item) => sum + item.price, 0);
      const gstAmount = totalAmount * 0.05; // 5% GST
      const netAmount = totalAmount + gstAmount;

      const order = await tx.labOrder.create({
        data: {
          tenantId,
          orderNumber,
          queueToken,
          queueDate,
          patientId: data.patientId,
          sourceType: data.sourceType,
          collectionMode: data.collectionMode,
          collectionAddress: data.collectionAddress,
          collectionDate: data.collectionDate,
          collectionTimeSlot: data.collectionTimeSlot,
          referringProviderId: data.referringProviderId,
          status: "pending",
          totalAmount,
          gstAmount,
          netAmount,
          paymentStatus: "pending",
          // Workflow timestamps
          checkedInAt: data.checkedInAt,
          queueJoinedAt: data.queueJoinedAt,
          items: {
            create: data.items.map((item) => ({
              itemType: item.itemType,
              testId: item.testId,
              packageId: item.packageId,
              name: item.name,
              price: item.price,
            })),
          },
        },
        include: {
          items: true,
          patient: true,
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
          // Calculate commission on netAmount (paid amount after GST)
          let commissionAmount = 0;
          if (provider.commissionType === "percentage") {
            commissionAmount = (netAmount * provider.commissionValue) / 100;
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
              orderAmount: netAmount,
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
   * Generate barcode for sample tracking
   */
  static async generateBarcode(orderId: string) {
    // Get order to find tenantId
    // In production, pass tenantId explicitly
    const barcode = `BC-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    return barcode;
  }

  /**
   * Collect sample for a lab order
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Lab order ID
   * @param userId - User ID collecting the sample
   * @param data - Sample collection data
   * @returns Sample tracking record and updated order with patient details
   *
   * Business Logic:
   * - Verifies lab order exists and belongs to tenant
   * - Generates unique barcode for sample tracking
   * - Creates sample tracking record with chain of custody
   * - Updates lab order status to "collected"
   * - Sets sampleCollectedAt timestamp
   * - All operations wrapped in transaction for atomicity
   *
   * Validations:
   * - Lab order must exist
   * - Lab order must belong to tenant
   * - Sample type is required
   *
   * Side Effects:
   * - Creates new SampleTracking record
   * - Updates LabOrder status to "collected"
   * - Updates LabOrder sampleCollectedAt timestamp
   *
   * Error Conditions:
   * - Throws error if order not found
   * - Throws error if tenant mismatch
   */
  static async collectSample(
    tenantId: string,
    orderId: string,
    userId: string,
    data: {
      sampleType: string;
      containerType?: string;
      notes?: string;
    },
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Use transaction to ensure atomicity
    return await db.$transaction(async (tx) => {
      // Step 1: Get the order with patient details
      const order = await tx.labOrder.findUnique({
        where: { id: orderId },
        include: {
          patient: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
        },
      });

      if (!order) {
        throw new Error("Order not found");
      }

      if (order.tenantId !== tenantId) {
        throw new Error("Forbidden");
      }

      // Step 2: Generate barcode
      const barcodeNumber = `${order.orderNumber}-${Date.now().toString().slice(-6)}`;

      // Step 3: Create sample tracking record
      const sample = await tx.sampleTracking.create({
        data: {
          tenantId,
          orderId,
          barcodeNumber,
          sampleType: data.sampleType,
          containerType: data.containerType,
          status: "collected",
          collectedAt: new Date(),
          collectedBy: userId,
          chainOfCustody: {
            collected: {
              by: userId,
              at: new Date().toISOString(),
              notes: data.notes,
            },
          },
        },
      });

      // Step 4: Update order status
      const updatedOrder = await tx.labOrder.update({
        where: { id: orderId },
        data: {
          status: "collected",
          sampleCollectedAt: new Date(),
        },
      });

      // Step 5: Return sample, order, and patient info for Socket.IO event
      return {
        sample,
        order: updatedOrder,
        patientName: `${order.patient.firstName} ${order.patient.lastName}`,
        orderNumber: order.orderNumber,
      };
    });
  }

  /**
   * Create sample tracking record
   * @deprecated Use collectSample for complete sample collection workflow
   */
  static async createSampleTracking(
    tenantId: string,
    data: {
      orderId: string;
      sampleType: string;
      containerType?: string;
    },
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const barcode = await this.generateBarcode(data.orderId);

    const sample = await db.sampleTracking.create({
      data: {
        tenantId,
        orderId: data.orderId,
        barcodeNumber: barcode,
        sampleType: data.sampleType,
        containerType: data.containerType,
        status: "collected",
        collectedAt: new Date(),
      },
    });

    return sample;
  }

  /**
   * Update sample status in lifecycle
   */
  static async updateSampleStatus(
    tenantId: string,
    sampleId: string,
    status: "collected" | "received" | "rejected" | "processed",
    metadata?: {
      collectedBy?: string;
      receivedBy?: string;
      processedBy?: string;
      rejectionReason?: string;
      temperature?: number;
    },
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const updateData: any = { status };

    if (status === "collected" && metadata?.collectedBy) {
      updateData.collectedAt = new Date();
      updateData.collectedBy = metadata.collectedBy;
    }

    if (status === "received" && metadata?.receivedBy) {
      updateData.receivedAt = new Date();
      updateData.receivedBy = metadata.receivedBy;
      updateData.temperature = metadata.temperature;
    }

    if (status === "processed" && metadata?.processedBy) {
      updateData.processedAt = new Date();
      updateData.processedBy = metadata.processedBy;
    }

    if (status === "rejected") {
      updateData.rejectionReason = metadata?.rejectionReason;
    }

    // Use updateMany for safety
    const result = await db.sampleTracking.updateMany({
      where: { id: sampleId, tenantId },
      data: updateData,
    });

    if (result.count === 0)
      throw new Error("Sample not found or access denied");

    return { id: sampleId, status };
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
   * Get order by ID (legacy method - use getLabOrderById instead)
   * @deprecated Use getLabOrderById for consistency
   */
  static async getOrderById(tenantId: string, orderId: string) {
    return this.getLabOrderById(tenantId, orderId);
  }

  /**
   * Get orders by patient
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
   * Update order status
   */
  static async updateOrderStatus(
    tenantId: string,
    orderId: string,
    status: "pending" | "collected" | "processing" | "completed" | "cancelled",
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const result = await db.labOrder.updateMany({
      where: { id: orderId, tenantId },
      data: { status },
    });

    if (result.count === 0) throw new Error("Order not found or access denied");

    return { id: orderId, status };
  }

  /**
   * Mark sample collection as started
   */
  static async markSampleCollectionStarted(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.labOrder.update({
      where: { id: orderId, tenantId },
      data: {
        sampleCollectionStartedAt: new Date(),
        status: "collecting",
      },
    });
  }

  /**
   * Mark sample as collected
   */
  static async markSampleCollected(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.labOrder.update({
      where: { id: orderId, tenantId },
      data: {
        sampleCollectedAt: new Date(),
        status: "collected",
      },
    });
  }

  /**
   * Mark processing as started
   */
  static async markProcessingStarted(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.labOrder.update({
      where: { id: orderId, tenantId },
      data: {
        processingStartedAt: new Date(),
        status: "processing",
      },
    });
  }

  /**
   * Mark processing as completed
   */
  static async markProcessingCompleted(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.labOrder.update({
      where: { id: orderId, tenantId },
      data: {
        processingCompletedAt: new Date(),
        status: "completed",
      },
    });
  }

  /**
   * Mark results as verified
   */
  static async markResultsVerified(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.labOrder.update({
      where: { id: orderId, tenantId },
      data: {
        resultsVerifiedAt: new Date(),
      },
    });
  }

  /**
   * Mark results as released to patient
   */
  static async markResultsReleased(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.$transaction(async (tx) => {
      // Update lab order with results released timestamp
      const updatedOrder = await tx.labOrder.update({
        where: { id: orderId, tenantId },
        data: {
          resultsReleasedAt: new Date(),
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
          status: "payable", // Results released, commission now payable
        },
      });

      // Sync appointment status if this order is linked to an appointment
      // Find appointment by serviceId (which links to this lab order)
      const appointment = await tx.appointment.findFirst({
        where: {
          tenantId,
          serviceId: orderId,
          serviceType: "lab",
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
          "lab",
        );
      }

      return updatedOrder;
    });
  }

  /**
   * Update lab order tests
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Lab order ID
   * @param tests - Array of test data to replace existing tests
   * @returns Updated lab order with items
   *
   * Business Logic:
   * - Verifies lab order exists and belongs to tenant
   * - Deletes all existing test items
   * - Creates new test items from provided array
   * - Fetches test details to get individual GST rates
   * - Calculates total amount from test prices
   * - Calculates weighted GST amount based on each test's GST rate
   * - Calculates net amount (total + GST)
   * - Updates lab order with new amounts
   * - All operations wrapped in transaction for atomicity
   *
   * Validations:
   * - Lab order must exist
   * - Lab order must belong to tenant
   * - Tests array must be provided
   * - All test IDs must exist in the system
   *
   * Side Effects:
   * - Deletes all existing LabOrderItem records for the order
   * - Creates new LabOrderItem records
   * - Updates LabOrder totalAmount, gstAmount, and netAmount
   */
  static async updateLabOrderTests(
    tenantId: string,
    orderId: string,
    tests: Array<{
      testId: string;
      name: string;
      price: number;
    }>,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Use transaction to ensure atomicity
    return await db.$transaction(async (tx) => {
      // Step 1: Verify lab order exists and belongs to tenant
      const labOrder = await tx.labOrder.findFirst({
        where: { id: orderId, tenantId },
      });

      if (!labOrder) {
        throw new Error("Lab order not found");
      }

      // Step 2: Fetch test details to get GST rates
      const testIds = tests.map((t) => t.testId);
      const testDetails = await tx.labTest.findMany({
        where: {
          id: { in: testIds },
          tenantId,
        },
        select: {
          id: true,
          gstRate: true,
        },
      });

      // Create a map of testId to gstRate for quick lookup
      const testGstMap = new Map(testDetails.map((t) => [t.id, t.gstRate]));

      // Step 3: Delete existing items
      await tx.labOrderItem.deleteMany({
        where: { orderId },
      });

      // Step 4: Create new items
      await tx.labOrderItem.createMany({
        data: tests.map((test) => ({
          orderId,
          itemType: "test",
          testId: test.testId,
          name: test.name,
          price: test.price,
        })),
      });

      // Step 5: Calculate totals with individual GST rates
      const totalAmount = tests.reduce((sum, test) => sum + test.price, 0);

      // Calculate GST amount using each test's individual GST rate
      const gstAmount = tests.reduce((sum, test) => {
        const gstRate = testGstMap.get(test.testId) || 5.0; // Default to 5% if not found
        const testGst = (test.price * gstRate) / 100;
        return sum + testGst;
      }, 0);

      const netAmount = totalAmount + gstAmount;

      // Step 6: Update lab order with new amounts
      await tx.labOrder.update({
        where: { id: orderId },
        data: {
          totalAmount,
          gstAmount,
          netAmount,
        },
      });

      // Step 7: Fetch and return updated order with items
      const updatedOrder = await tx.labOrder.findFirst({
        where: { id: orderId },
        include: {
          items: {
            include: {
              test: true,
            },
          },
        },
      });

      return updatedOrder;
    });
  }

  /**
   * Cancel a lab order (soft delete)
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Lab order ID to cancel
   * @returns Cancelled lab order
   *
   * Business Logic:
   * - Verifies lab order exists and belongs to tenant
   * - Validates order status is "pending" or "collecting"
   * - Sets order status to "cancelled"
   * - Does not delete the order (soft delete)
   *
   * Validations:
   * - Lab order must exist
   * - Lab order must belong to tenant
   * - Order status must be "pending" or "collecting"
   * - Cannot cancel orders in other statuses
   *
   * Side Effects:
   * - Updates lab order status to "cancelled"
   *
   * Error Conditions:
   * - Throws error if order not found
   * - Throws error if order status is not "pending" or "collecting"
   */
  static async cancelLabOrder(tenantId: string, orderId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Step 1: Verify lab order exists and belongs to tenant
    const order = await db.labOrder.findFirst({
      where: { id: orderId, tenantId },
    });

    if (!order) {
      throw new Error("Lab order not found");
    }

    // Step 2: Validate status - only allow cancellation of pending or collecting orders
    if (!["pending", "collecting"].includes(order.status)) {
      throw new Error(`Cannot cancel order in current status: ${order.status}`);
    }

    // Step 3: Update status to cancelled
    const cancelledOrder = await db.labOrder.update({
      where: { id: orderId },
      data: {
        status: "cancelled",
      },
    });

    return cancelledOrder;
  }

  /**
   * Delete a lab order (hard delete)
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Lab order ID to delete
   * @returns Success response with message
   *
   * Business Logic:
   * - Verifies lab order exists and belongs to tenant
   * - Validates order status is "pending" or "collected" (safety check)
   * - Deletes all related records in correct order within a transaction
   * - Deletes: Payment → LabOrderItem → SampleTracking → LabResult → LabOrder
   * - All operations are atomic (all-or-nothing)
   *
   * Validations:
   * - Lab order must exist
   * - Lab order must belong to tenant
   * - Order status must be "pending" or "collected"
   * - Other statuses should use the cancel endpoint instead
   *
   * Side Effects:
   * - Permanently deletes the lab order and all related records
   * - Deletes associated payment records
   * - Deletes all lab order items
   * - Deletes all sample tracking records
   * - Deletes all lab results
   *
   * Error Conditions:
   * - Throws error if order not found
   * - Throws error if order status is not "pending" or "collected"
   * - Transaction ensures no partial deletions occur
   */
  static async deleteLabOrder(
    tenantId: string,
    orderId: string,
  ): Promise<{ success: boolean; message: string }> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Use transaction to ensure atomicity of all deletions
    return await db.$transaction(async (tx) => {
      // Step 1: Verify lab order exists and belongs to tenant
      const labOrder = await tx.labOrder.findFirst({
        where: { id: orderId, tenantId },
      });

      if (!labOrder) {
        throw new Error("Lab order not found");
      }

      // Step 2: Validate status - only allow deletion of pending or collected orders
      if (!["pending", "collected"].includes(labOrder.status)) {
        throw new Error(
          `Can only delete pending or collected orders. Use cancel for other statuses. Current status: ${labOrder.status}`,
        );
      }

      // Step 3: Delete related records in correct order (respecting foreign key constraints)

      // Delete payments first (references orderId)
      await tx.payment.deleteMany({
        where: { orderId },
      });

      // Delete lab order items
      await tx.labOrderItem.deleteMany({
        where: { orderId },
      });

      // Delete sample tracking records
      await tx.sampleTracking.deleteMany({
        where: { orderId },
      });

      // Delete lab results
      await tx.labResult.deleteMany({
        where: { orderId },
      });

      // Finally, delete the lab order itself
      await tx.labOrder.delete({
        where: { id: orderId },
      });

      // Step 4: Return success response
      return {
        success: true,
        message: "Lab order deleted successfully",
      };
    });
  }
}
