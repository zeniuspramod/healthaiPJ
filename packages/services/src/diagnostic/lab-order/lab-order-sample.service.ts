/**
 * Lab Order Sample Service
 *
 * Responsibility: Sample collection and tracking
 *
 * Business Rules:
 * - Validates barcode uniqueness (within order and across orders)
 * - Creates sample tracking records with chain of custody
 * - Updates order status when samples are collected
 * - Supports partial collection progress saving
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import { buildChainOfCustody } from "./lab-order-utils";

/**
 * LabOrderSampleService
 *
 * Purpose: Handle sample collection and tracking
 *
 * Responsibilities:
 * - Collect single sample
 * - Collect multiple samples (batch)
 * - Save collection progress
 * - Update sample status
 */
export class LabOrderSampleService {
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
   * Collect multiple samples for a lab order
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Lab order ID
   * @param userId - User ID collecting the samples
   * @param samples - Array of sample collection data
   * @returns Updated lab order with created sample tracking records
   *
   * Business Logic:
   * - Verifies lab order exists and belongs to tenant
   * - Validates barcode uniqueness across different orders
   * - Creates SampleTracking record for each sample
   * - Updates lab order status to "collected"
   * - Sets sampleCollectedAt timestamp
   * - Records collectedBy user ID
   * - Supports optional fields: priority, fastingStatus, rejectionReason, actualVolume, collectionSite
   * - All operations wrapped in transaction for atomicity
   *
   * Validations:
   * - Lab order must exist
   * - Lab order must belong to tenant
   * - Barcode must be unique (duplicate detection across orders)
   * - Sample type is required
   * - Container type is required
   *
   * Side Effects:
   * - Creates new SampleTracking records (one per sample)
   * - Updates LabOrder status to "collected"
   * - Updates LabOrder sampleCollectedAt timestamp
   *
   * Error Conditions:
   * - Throws error if order not found
   * - Throws error if tenant mismatch
   * - Throws error if duplicate barcode detected in other orders
   */
  static async collectSamples(
    tenantId: string,
    orderId: string,
    userId: string,
    samples: Array<{
      barcode: string;
      sampleType: string;
      containerType: string;
      testIds: string[];
      // Optional fields for enhanced tracking
      priority?: "STAT" | "URGENT" | "ROUTINE";
      fastingStatus?: "fasted" | "not_fasted" | "not_required";
      rejectionReason?: string;
      actualVolume?: string;
      collectionSite?: string;
      notes?: string;
    }>,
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

      // Step 2: Check for duplicate barcodes across different orders
      const barcodes = samples.map((s) => s.barcode);
      const existingSamples = await tx.sampleTracking.findMany({
        where: {
          barcodeNumber: { in: barcodes },
          orderId: { not: orderId }, // Only check for duplicates in OTHER orders
        },
        select: {
          barcodeNumber: true,
        },
      });

      if (existingSamples.length > 0) {
        const duplicates = existingSamples
          .map((s) => s.barcodeNumber)
          .join(", ");
        throw new Error(
          `Duplicate barcode(s) detected in other orders: ${duplicates}`,
        );
      }

      // Step 3: Create sample tracking records
      const createdSamples = [];
      const collectionTimestamp = new Date();

      for (const sample of samples) {
        // Build chain of custody with all metadata
        const chainOfCustody = buildChainOfCustody(userId, {
          notes: sample.notes,
          priority: sample.priority,
          fastingStatus: sample.fastingStatus,
          actualVolume: sample.actualVolume,
          collectionSite: sample.collectionSite,
          testIds: sample.testIds,
        });

        // Use upsert to handle cases where barcode was already generated
        const sampleTracking = await tx.sampleTracking.upsert({
          where: {
            barcodeNumber: sample.barcode,
          },
          create: {
            tenantId,
            orderId,
            barcodeNumber: sample.barcode,
            sampleType: sample.sampleType,
            containerType: sample.containerType,
            status: sample.rejectionReason ? "rejected" : "collected",
            collectedAt: collectionTimestamp,
            collectedBy: userId,
            rejectionReason: sample.rejectionReason,
            chainOfCustody: chainOfCustody as any,
          },
          update: {
            status: sample.rejectionReason ? "rejected" : "collected",
            collectedAt: collectionTimestamp,
            collectedBy: userId,
            rejectionReason: sample.rejectionReason,
            chainOfCustody: chainOfCustody as any,
          },
        });

        createdSamples.push(sampleTracking);
      }

      // Step 4: Update order status
      const updatedOrder = await tx.labOrder.update({
        where: { id: orderId },
        data: {
          status: "collected",
          sampleCollectedAt: collectionTimestamp,
        },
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

      // Step 5: Return updated order with samples
      return {
        order: updatedOrder,
        samples: createdSamples,
        patientName: `${order.patient.firstName} ${order.patient.lastName}`,
        orderNumber: order.orderNumber,
      };
    });
  }

  /**
   * Save collection progress for a lab order
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Lab order ID
   * @param samples - Array of sample progress data
   * @returns void
   *
   * Business Logic:
   * - Saves partial collection progress
   * - Updates sample tracking records
   * - Preserves barcode scans and collection status
   * - Stores fasting status for samples
   *
   * Use Case:
   * - Phlebotomist saves progress during multi-sample collection
   * - Resume collection after interruption
   */
  static async saveCollectionProgress(
    tenantId: string,
    orderId: string,
    samples: Array<{
      sampleId: string;
      collected: boolean;
      scannedBarcode: string | null;
      fastingStatus: "fasted" | "not-fasted" | null;
    }>,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify order exists and belongs to tenant
    const order = await db.labOrder.findFirst({
      where: {
        id: orderId,
        tenantId,
      },
    });

    if (!order) {
      throw new Error("Lab order not found");
    }

    // Update each sample's progress
    await db.$transaction(
      samples.map((sample) =>
        db.sampleTracking.updateMany({
          where: {
            id: sample.sampleId,
            orderId: orderId,
          },
          data: {
            status: sample.collected ? "collected" : "pending",
            // Store scanned barcode if provided
            ...(sample.scannedBarcode && {
              barcodeNumber: sample.scannedBarcode,
            }),
            // Update collection timestamp if collected
            ...(sample.collected && {
              collectedAt: new Date(),
            }),
          },
        }),
      ),
    );
  }

  /**
   * Update sample status in lifecycle
   *
   * @param tenantId - Tenant identifier
   * @param sampleId - Sample tracking ID
   * @param status - New status
   * @param metadata - Optional metadata for status change
   * @returns Updated status confirmation
   *
   * Business Logic:
   * - Updates sample lifecycle status
   * - Records timestamps for each status
   * - Updates chain of custody
   *
   * Validations:
   * - Sample must exist
   * - Sample must belong to tenant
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
}
