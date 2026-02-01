/**
 * Imaging Order Creation Service
 *
 * Responsibility: Order creation and initialization
 *
 * Business Rules:
 * - Generates unique order numbers (IMG-{timestamp}-{random})
 * - Generates daily queue tokens with race condition prevention (I001, I002, etc.)
 * - Uses PostgreSQL advisory locks to prevent token collisions
 * - Auto-creates commission ledger for referring providers
 * - Calculates total amount from items
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import { getTokenLockId } from "../core/token-lock-helper";
import {
  generateOrderNumber,
  calculateTotalAmount,
} from "./imaging-order-utils";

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

/**
 * ImagingOrderCreationService
 *
 * Handles creation of new imaging orders
 */
export class ImagingOrderCreationService {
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
   * - Auto-creates commission ledger if referring provider specified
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
   * - Creates commission ledger record (if referring provider)
   */
  static async createOrder(tenantId: string, data: ImagingOrderCreateData) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Calculate total amount upfront
    const totalAmount = calculateTotalAmount(data.items);

    // Use a transaction to ensure atomicity and prevent token collisions
    return await db.$transaction(async (tx) => {
      const orderNumber = generateOrderNumber();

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
   * Note: This is an alias for createOrder() to maintain naming consistency
   * with other service methods (e.g., createImagingOrder vs createOrder)
   */
  static async createImagingOrder(
    tenantId: string,
    data: ImagingOrderCreateData,
  ) {
    return this.createOrder(tenantId, data);
  }
}
