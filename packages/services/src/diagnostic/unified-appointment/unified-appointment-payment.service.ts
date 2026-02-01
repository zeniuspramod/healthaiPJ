/**
 * Unified Appointment Payment Service
 *
 * Responsibility: Payment processing for appointments
 *
 * Business Rules:
 * - Delegates payment creation to PaymentService
 * - Updates lab order payment status
 * - Updates appointment status to completed
 * - All operations wrapped in transaction
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { getDiagnosticTenantContext } from "@healthai/database";

/**
 * UnifiedAppointmentPaymentService
 *
 * Handles payment processing for appointments
 */
export class UnifiedAppointmentPaymentService {
  /**
   * Process payment for appointment
   *
   * Delegates payment creation to PaymentService and updates appointment status.
   * Uses transaction to ensure atomicity of payment processing.
   *
   * @param tenantId - Tenant identifier (diagnostic center ID)
   * @param appointmentId - Appointment ID
   * @param paymentData - Payment information
   * @param paymentData.amount - Payment amount
   * @param paymentData.paymentMethod - Payment method (CASH, CARD, UPI, etc.)
   * @param collectedBy - User ID of staff member collecting payment
   *
   * @returns Promise<{ success: boolean; payment: Payment }> - Payment result
   *
   * Business Logic:
   * - Validates appointment exists and belongs to tenant
   * - Validates lab order exists for the appointment
   * - Delegates payment creation to PaymentService (centralized payment handling)
   * - Updates lab order payment status
   * - Updates appointment status to completed
   * - All operations wrapped in transaction for atomicity
   *
   * Validations:
   * - Appointment must exist
   * - Appointment must belong to tenant
   * - Lab order must exist for appointment
   *
   * Side Effects:
   * - Creates payment record via PaymentService
   * - Updates lab order payment status
   * - Updates appointment status
   *
   * @throws Error if appointment not found
   * @throws Error if lab order not found
   */
  static async processPayment(
    tenantId: string,
    appointmentId: string,
    paymentData: {
      amount: number;
      paymentMethod: "CASH" | "CARD" | "UPI" | "PARTIAL";
    },
    collectedBy: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);
    const { PaymentService } = await import("../financial/payment-service");

    // Use transaction to ensure atomicity
    return await db.$transaction(async (tx) => {
      // 1. Get the appointment
      const appointment = await tx.appointment.findUnique({
        where: { id: appointmentId, tenantId },
        include: {
          patient: true,
        },
      });

      if (!appointment) {
        throw new Error("Appointment not found");
      }

      // 2. Get the lab order if this is a lab appointment
      let labOrder = null;
      if (appointment.serviceType === "lab" && appointment.serviceId) {
        labOrder = await tx.labOrder.findUnique({
          where: { id: appointment.serviceId, tenantId },
        });
      }

      if (!labOrder) {
        throw new Error("No lab order found for this appointment");
      }

      // 3. Create payment record using PaymentService (centralized payment handling)
      const payment = await PaymentService.createPayment({
        tenantId,
        orderId: labOrder.id,
        appointmentId,
        patientId: appointment.patientId,
        totalAmount: paymentData.amount,
        paidAmount: paymentData.amount,
        paymentMethod: paymentData.paymentMethod,
        collectedBy,
      });

      // 4. Update lab order payment status
      await tx.labOrder.update({
        where: { id: labOrder.id, tenantId },
        data: {
          paymentStatus: payment.paymentStatus,
        },
      });

      // 5. Update appointment status
      await tx.appointment.update({
        where: { id: appointmentId, tenantId },
        data: {
          status: "completed",
        },
      });

      return {
        success: true,
        payment,
      };
    });
  }
}
