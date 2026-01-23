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
   * Create sample tracking record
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
   * Get order by ID
   */
  static async getOrderById(tenantId: string, orderId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.labOrder.findFirst({
      where: { id: orderId, tenantId },
      include: {
        patient: true,
        items: true,
        samples: true,
        results: true,
      },
    });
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

    return await db.labOrder.update({
      where: { id: orderId, tenantId },
      data: {
        resultsReleasedAt: new Date(),
      },
    });
  }
}
