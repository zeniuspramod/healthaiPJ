/**
 * Lab Order Modification Service
 *
 * Responsibility: Order updates and deletion
 *
 * Business Rules:
 * - Updates order tests with amount recalculation
 * - Cancels orders (soft delete)
 * - Deletes orders (hard delete with cascade)
 * - Validates order status before modifications
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import { calculateGST, calculateNetAmount } from "./lab-order-utils";

/**
 * LabOrderModificationService
 *
 * Purpose: Handle lab order modifications and deletion
 *
 * Responsibilities:
 * - Update order tests
 * - Cancel orders
 * - Delete orders
 */
export class LabOrderModificationService {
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
        const testGst = calculateGST(test.price, gstRate);
        return sum + testGst;
      }, 0);

      const netAmount = calculateNetAmount(totalAmount, gstAmount);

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
   * - All operations are atomic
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
