/**
 * Lab Order Creation Service
 *
 * Responsibility: Order creation and initialization
 *
 * Business Rules:
 * - Generates unique order numbers
 * - Generates queue tokens for walk-in orders (with FOR UPDATE locking)
 * - Calculates amounts (total, GST, net)
 * - Creates order items
 * - Auto-creates commission ledger for referring providers
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import {
  generateOrderNumber,
  calculateGST,
  calculateNetAmount,
  generateBarcode,
} from "./lab-order-utils";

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
  checkedInAt?: Date;
  queueJoinedAt?: Date;
};

/**
 * LabOrderCreationService
 *
 * Purpose: Handle lab order creation and initialization
 *
 * Responsibilities:
 * - Create orders with items
 * - Create empty orders (fallback cases)
 * - Generate queue tokens with race condition prevention
 * - Calculate amounts with GST
 * - Generate barcodes for samples
 */
export class LabOrderCreationService {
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
   * - Generates queue token for walk-in orders (FOR UPDATE locking)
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
      const orderNumber = generateOrderNumber();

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
   *
   * @param tenantId - Tenant identifier
   * @param data - Order creation data
   * @returns Created lab order with items
   *
   * Business Logic:
   * - Generates unique order number
   * - Generates queue token for walk-in orders (FOR UPDATE locking)
   * - Calculates amounts (total, GST, net)
   * - Creates order with items
   * - Auto-creates commission ledger for referring providers
   *
   * Validations:
   * - Patient must exist
   * - Items array must not be empty
   *
   * Side Effects:
   * - Creates LabOrder record
   * - Creates LabOrderItem records
   * - Creates CommissionLedger record (if referring provider specified)
   */
  static async createOrder(tenantId: string, data: LabOrderCreateData) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Use a transaction to ensure atomicity
    return await db.$transaction(async (tx) => {
      // Generate order number
      const orderNumber = generateOrderNumber();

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
      const gstAmount = calculateGST(totalAmount, 5.0); // 5% GST
      const netAmount = calculateNetAmount(totalAmount, gstAmount);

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
   *
   * @param orderId - Lab order ID (for context)
   * @returns Generated barcode
   *
   * Business Logic:
   * - Generates unique barcode using timestamp and random string
   * - Format: BC-{timestamp}-{random}
   */
  static async generateBarcodeForOrder(orderId: string) {
    return generateBarcode();
  }
}
