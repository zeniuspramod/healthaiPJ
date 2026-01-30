import {
  getDiagnosticTenantContext,
  DiagnosticTypes,
} from "@healthai/database";

/**
 * HomeCollectionSampleService
 *
 * Purpose: Manage sample submission and tracking for home collection
 *
 * Responsibilities:
 * - Submit collected samples to the lab
 * - Receive samples at the lab
 * - Track pending and submitted samples
 * - Maintain sample tracking records
 *
 * Business Rules:
 * - Samples must be collected before submission
 * - Samples must have barcodes for submission
 * - Sample reception prevents duplicates (idempotence)
 * - Sample tracking records created/updated on reception
 *
 * Follows ADR-001: Service Layer Pattern
 */
export class HomeCollectionSampleService {
  // ==========================================================================
  // CREATE OPERATIONS
  // ==========================================================================

  /**
   * Submit collected samples to the lab
   * Updates LabOrder.status to "collected" and records submission timestamp
   * Generates submission receipt with barcodes
   * Uses transaction for atomicity
   *
   * Note: The current schema doesn't have submittedAt and submissionId fields.
   * This implementation uses queueJoinedAt as a proxy for submission timestamp
   * and returns a generated submissionId for the receipt.
   *
   * @param tenantId - Tenant identifier
   * @param labOrderIds - Array of lab order IDs to submit
   * @returns Submission details including submission ID, count, and sample list
   * @throws Error if no lab orders provided or validation fails
   *
   * Business Logic:
   * - Validates all lab orders exist
   * - Validates all lab orders have barcodes (must be collected first)
   * - Generates unique submission ID for receipt
   * - Updates lab orders to "collected" status
   * - Records submission timestamp (using queueJoinedAt as proxy)
   * - Returns submission receipt with sample details
   *
   * Validations:
   * - labOrderIds must not be empty
   * - All lab orders must be found
   * - All lab orders must have barcodes
   */
  static async submitSamples(
    tenantId: string,
    labOrderIds: string[],
  ): Promise<{
    submissionId: string;
    count: number;
    samples: Array<{
      orderNumber: string;
      barcodeNumber: string;
      patientName: string;
      tests: string[];
    }>;
  }> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Validate inputs
    if (!labOrderIds || labOrderIds.length === 0) {
      throw new Error("No lab orders provided for submission");
    }

    // Fetch lab orders with patient and test details
    const labOrders = await db.labOrder.findMany({
      where: {
        id: { in: labOrderIds },
        tenantId,
        sourceType: "home_collection",
      },
      include: {
        patient: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
        items: {
          select: {
            name: true,
          },
        },
      },
    });

    if (labOrders.length === 0) {
      throw new Error("No valid home collection lab orders found");
    }

    if (labOrders.length !== labOrderIds.length) {
      throw new Error(
        `Only ${labOrders.length} of ${labOrderIds.length} lab orders found`,
      );
    }

    // Validate all lab orders have barcodes (must be collected first)
    const ordersWithoutBarcodes = labOrders.filter(
      (order) => !order.barcodeNumber,
    );
    if (ordersWithoutBarcodes.length > 0) {
      throw new Error(
        `Cannot submit samples without barcodes. ${ordersWithoutBarcodes.length} order(s) missing barcodes. ` +
          `Samples must be marked as collected before submission.`,
      );
    }

    // Generate unique submission ID for the receipt
    const submissionId = `SUB-${Date.now()}-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
    const submissionTimestamp = new Date();

    // Use transaction to ensure atomicity
    await db.$transaction(async (tx) => {
      // Update lab orders to "collected" status
      // Use queueJoinedAt to record submission timestamp (proxy field)
      await tx.labOrder.updateMany({
        where: {
          id: { in: labOrderIds },
          tenantId,
        },
        data: {
          status: "collected",
          queueJoinedAt: submissionTimestamp,
        },
      });
    });

    // Prepare submission receipt
    const samples = labOrders.map((order) => ({
      orderNumber: order.orderNumber,
      barcodeNumber: order.barcodeNumber!,
      patientName: `${order.patient.firstName} ${order.patient.lastName}`,
      tests: order.items.map((item) => item.name),
    }));

    return {
      submissionId,
      count: labOrders.length,
      samples,
    };
  }

  /**
   * Receive a sample at the lab
   * Validates barcode exists and is submitted
   * Prevents duplicate reception (idempotence)
   * Updates SampleTracking (receivedAt, receivedBy, status)
   * Updates LabOrder.status to "processing" and LabOrder.sampleReceivedAt
   * Uses transaction for atomicity
   *
   * @param tenantId - Tenant identifier
   * @param barcodeNumber - Barcode number of the sample to receive
   * @param receivedBy - User ID of the lab staff receiving the sample
   * @returns Sample tracking details
   * @throws Error if barcode not found, not submitted, or already received
   *
   * Business Logic:
   * - Validates barcode exists
   * - Validates sample has been submitted (status "collected")
   * - Prevents duplicate reception (idempotence check)
   * - Updates lab order status to "processing"
   * - Records reception timestamp
   * - Creates or updates sample tracking record
   * - Returns sample details with reception info
   *
   * Validations:
   * - barcodeNumber must be provided
   * - receivedBy must be provided
   * - Lab order must exist with barcode
   * - Lab order status must be "collected"
   * - Lab order must not already be received
   */
  static async receiveSample(
    tenantId: string,
    barcodeNumber: string,
    receivedBy: string,
  ): Promise<{
    id: string;
    barcodeNumber: string;
    orderNumber: string;
    patientName: string;
    tests: string[];
    receivedAt: Date;
    status: string;
  }> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Validate inputs
    if (!barcodeNumber) {
      throw new Error("Barcode number is required");
    }

    if (!receivedBy) {
      throw new Error("Received by user ID is required");
    }

    // Find the lab order by barcode
    const labOrder = await db.labOrder.findFirst({
      where: {
        tenantId,
        barcodeNumber,
        sourceType: "home_collection",
      },
      include: {
        patient: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
        items: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!labOrder) {
      throw new Error(`Sample with barcode ${barcodeNumber} not found`);
    }

    // Validate sample has been submitted (status should be "collected")
    if (labOrder.status !== "collected") {
      throw new Error(
        `Sample with barcode ${barcodeNumber} has not been submitted yet. ` +
          `Current status: ${labOrder.status}. Samples must be submitted before reception.`,
      );
    }

    // Check if sample has already been received (idempotence)
    if (labOrder.sampleReceivedAt) {
      throw new Error(
        `Sample with barcode ${barcodeNumber} has already been received at ${labOrder.sampleReceivedAt.toISOString()}`,
      );
    }

    const receivedAt = new Date();

    // Use transaction to ensure atomicity
    await db.$transaction(async (tx) => {
      // Update lab order status to "processing" and record reception timestamp
      await tx.labOrder.update({
        where: {
          id: labOrder.id,
        },
        data: {
          status: "processing",
          sampleReceivedAt: receivedAt,
        },
      });

      // Check if SampleTracking record exists for this barcode
      const existingSampleTracking = await tx.sampleTracking.findUnique({
        where: {
          barcodeNumber,
        },
      });

      if (existingSampleTracking) {
        // Update existing SampleTracking record
        await tx.sampleTracking.update({
          where: {
            barcodeNumber,
          },
          data: {
            receivedAt,
            receivedBy,
            status: "received",
          },
        });
      } else {
        // Create new SampleTracking record
        await tx.sampleTracking.create({
          data: {
            tenantId,
            orderId: labOrder.id,
            barcodeNumber,
            sampleType: "blood", // Default for home collection
            collectedAt: labOrder.sampleCollectedAt,
            collectedBy: labOrder.phlebotomistId,
            receivedAt,
            receivedBy,
            status: "received",
          },
        });
      }
    });

    // Return sample details
    return {
      id: labOrder.id,
      barcodeNumber: labOrder.barcodeNumber!,
      orderNumber: labOrder.orderNumber,
      patientName: `${labOrder.patient.firstName} ${labOrder.patient.lastName}`,
      tests: labOrder.items.map((item) => item.name),
      receivedAt,
      status: "received",
    };
  }

  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  /**
   * Get pending samples for a phlebotomist
   * Returns samples that have been collected but not yet submitted to the lab
   *
   * @param tenantId - Tenant identifier
   * @param phlebotomistId - ID of the phlebotomist
   * @returns Array of pending samples
   *
   * Business Logic:
   * - Queries lab orders with status "collected"
   * - Filters by phlebotomistId
   * - Filters where sampleCollectedAt is not null
   * - Filters where queueJoinedAt is null (not yet submitted)
   * - Orders by collection time (most recent first)
   */
  static async getPendingSamples(
    tenantId: string,
    phlebotomistId: string,
  ): Promise<
    Array<{
      id: string;
      orderNumber: string;
      barcodeNumber: string | null;
      patientName: string;
      collectedAt: Date | null;
      tests: string[];
    }>
  > {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const labOrders = await db.labOrder.findMany({
      where: {
        tenantId,
        sourceType: "home_collection",
        phlebotomistId,
        status: "collected",
        sampleCollectedAt: { not: null },
        queueJoinedAt: null, // Not yet submitted (using queueJoinedAt as proxy for submittedAt)
      },
      include: {
        patient: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
        items: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        sampleCollectedAt: "desc",
      },
    });

    return labOrders.map((order) => ({
      id: order.id,
      orderNumber: order.orderNumber,
      barcodeNumber: order.barcodeNumber,
      patientName: `${order.patient.firstName} ${order.patient.lastName}`,
      collectedAt: order.sampleCollectedAt,
      tests: order.items.map((item) => item.name),
    }));
  }

  /**
   * Get submitted samples that haven't been received yet
   * Returns samples that have been submitted to the lab but not yet received
   *
   * @param tenantId - Tenant identifier
   * @returns Array of submitted samples
   *
   * Business Logic:
   * - Queries lab orders with status "collected"
   * - Filters where queueJoinedAt is not null (submitted)
   * - Filters where sampleReceivedAt is null (not yet received)
   * - Orders by submission time (most recent first)
   */
  static async getSubmittedSamples(tenantId: string): Promise<
    Array<{
      id: string;
      orderNumber: string;
      barcodeNumber: string | null;
      patientName: string;
      submittedAt: Date | null;
      tests: string[];
    }>
  > {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const labOrders = await db.labOrder.findMany({
      where: {
        tenantId,
        sourceType: "home_collection",
        status: "collected",
        queueJoinedAt: { not: null }, // Submitted (using queueJoinedAt as proxy for submittedAt)
        sampleReceivedAt: null, // Not yet received
      },
      include: {
        patient: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
        items: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        queueJoinedAt: "desc",
      },
    });

    return labOrders.map((order) => ({
      id: order.id,
      orderNumber: order.orderNumber,
      barcodeNumber: order.barcodeNumber,
      patientName: `${order.patient.firstName} ${order.patient.lastName}`,
      submittedAt: order.queueJoinedAt,
      tests: order.items.map((item) => item.name),
    }));
  }
}
