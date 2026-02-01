/**
 * Payment Management Service
 * Handles multi-method payment collection (Cash, Card, UPI)
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import crypto from "crypto";

export interface CreatePaymentInput {
  tenantId: string;
  orderId?: string;
  appointmentId?: string;
  patientId: string;
  totalAmount: number;
  paidAmount: number;
  paymentMethod: "CASH" | "CARD" | "UPI" | "PARTIAL";
  collectedBy: string;

  // Itemization for combined payments
  items?: Array<{
    type: "lab" | "imaging";
    orderId: string;
    orderNumber: string;
    amount: number;
    description?: string;
  }>;

  // UPI specific
  upiTransactionId?: string;
  upiId?: string;

  // Card specific
  cardLast4?: string;
  cardType?: string;

  // Cash specific
  cashReceived?: number;
  changeGiven?: number;
}

export class PaymentService {
  /**
   * Generate receipt number
   */
  private static generateReceiptNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `RCP${timestamp}${random}`;
  }

  /**
   * Create a payment record
   */
  static async createPayment(input: CreatePaymentInput) {
    const { db } = await getDiagnosticTenantContext(input.tenantId);

    const balanceAmount = input.totalAmount - input.paidAmount;
    const paymentStatus =
      balanceAmount === 0
        ? "PAID"
        : balanceAmount < input.totalAmount
          ? "PARTIAL"
          : "PENDING";

    const payment = await db.payment.create({
      data: {
        tenantId: input.tenantId,
        orderId: input.orderId,
        appointmentId: input.appointmentId,
        patientId: input.patientId,
        totalAmount: input.totalAmount,
        paidAmount: input.paidAmount,
        balanceAmount,
        paymentMethod: input.paymentMethod,
        paymentStatus,
        upiTransactionId: input.upiTransactionId,
        upiId: input.upiId,
        cardLast4: input.cardLast4,
        cardType: input.cardType,
        cashReceived: input.cashReceived,
        changeGiven: input.changeGiven,
        collectedBy: input.collectedBy,
        receiptNumber: this.generateReceiptNumber(),
      },
    });

    return payment;
  }

  /**
   * Collect balance payment
   */
  static async collectBalance(
    tenantId: string,
    orderId: string,
    balanceAmount: number,
    paymentMethod: "CASH" | "CARD" | "UPI",
    collectedBy: string,
    details?: {
      upiTransactionId?: string;
      upiId?: string;
      cardLast4?: string;
      cardType?: string;
      cashReceived?: number;
    },
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Find existing payment
    const existingPayment = await db.payment.findFirst({
      where: { orderId, tenantId, paymentStatus: "PARTIAL" },
    });

    if (!existingPayment) {
      throw new Error("No pending balance found");
    }

    // Update existing payment
    const changeGiven = details?.cashReceived
      ? details.cashReceived - balanceAmount
      : 0;

    const updated = await db.payment.update({
      where: { id: existingPayment.id },
      data: {
        paidAmount: existingPayment.paidAmount + balanceAmount,
        balanceAmount: 0,
        paymentStatus: "PAID",
        paymentMethod: paymentMethod,
        upiTransactionId: details?.upiTransactionId,
        upiId: details?.upiId,
        cardLast4: details?.cardLast4,
        cardType: details?.cardType,
        cashReceived: details?.cashReceived,
        changeGiven,
      },
    });

    return updated;
  }

  /**
   * Get payment by receipt number
   */
  static async getPaymentByReceipt(tenantId: string, receiptNumber: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.payment.findUnique({
      where: { receiptNumber },
    });
  }

  /**
   * Get payments for an order
   */
  static async getOrderPayments(tenantId: string, orderId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.payment.findMany({
      where: { orderId },
      orderBy: { collectedAt: "desc" },
    });
  }

  /**
   * Get daily cash register summary
   */
  static async getDailyCashSummary(tenantId: string, date: Date) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const payments = await db.payment.findMany({
      where: {
        tenantId,
        collectedAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });

    const summary = {
      totalCollected: 0,
      cash: 0,
      card: 0,
      upi: 0,
      pending: 0,
      transactionCount: payments.length,
    };

    payments.forEach((payment) => {
      summary.totalCollected += payment.paidAmount;

      switch (payment.paymentMethod) {
        case "CASH":
          summary.cash += payment.paidAmount;
          break;
        case "CARD":
          summary.card += payment.paidAmount;
          break;
        case "UPI":
          summary.upi += payment.paidAmount;
          break;
      }

      if (
        payment.paymentStatus === "PENDING" ||
        payment.paymentStatus === "PARTIAL"
      ) {
        summary.pending += payment.balanceAmount;
      }
    });

    return summary;
  }

  /**
   * Process refund
   */
  static async processRefund(
    tenantId: string,
    paymentId: string,
    refundAmount: number,
    reason: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const payment = await db.payment.findUnique({
      where: { id: paymentId },
    });

    if (!payment) {
      throw new Error("Payment not found");
    }

    if (refundAmount > payment.paidAmount) {
      throw new Error("Refund amount exceeds paid amount");
    }

    // Update payment status
    const updated = await db.payment.update({
      where: { id: paymentId },
      data: {
        paymentStatus: "REFUNDED",
        paidAmount: payment.paidAmount - refundAmount,
      },
    });

    return updated;
  }

  /**
   * Verify Razorpay payment signature and create payment record
   * This is specific to Razorpay UPI payments
   *
   * @param tenantId - Tenant ID
   * @param data - Razorpay payment data
   * @param collectedBy - User ID who collected the payment
   * @returns Created payment record
   *
   * Business Logic:
   * - Validates Razorpay signature using HMAC SHA256
   * - Generates receipt number: RCP-{timestamp}-{random}
   * - Creates payment record with method=UPI, status=PAID
   * - Stores razorpay_payment_id as upiTransactionId
   */
  static async verifyRazorpayPayment(
    tenantId: string,
    data: {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
      orderId: string;
      patientId: string;
    },
    collectedBy: string,
  ) {
    // Verify Razorpay signature
    const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET || "";
    const generatedSignature = crypto
      .createHmac("sha256", razorpayKeySecret)
      .update(`${data.razorpay_order_id}|${data.razorpay_payment_id}`)
      .digest("hex");

    if (generatedSignature !== data.razorpay_signature) {
      throw new Error("Invalid payment signature");
    }

    // Payment verified successfully - create payment record
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Generate receipt number: RCP-{timestamp}-{random}
    const receiptNumber = `RCP-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const payment = await db.payment.create({
      data: {
        tenantId,
        orderId: data.orderId,
        patientId: data.patientId,
        totalAmount: 0, // Will be updated by reconcilePayment
        paidAmount: 0, // Will be updated by reconcilePayment
        balanceAmount: 0,
        paymentMethod: "UPI",
        paymentStatus: "PAID",
        upiTransactionId: data.razorpay_payment_id,
        collectedBy,
        receiptNumber,
      },
    });

    return payment;
  }

  /**
   * Reconcile payment with order
   * Updates order payment status and calculates balance
   *
   * @param tenantId - Tenant ID
   * @param paymentId - Payment ID to reconcile
   * @param orderId - Order ID to reconcile with
   * @returns Updated payment record
   *
   * Business Logic:
   * - Fetches order to get total amount
   * - Updates payment with order amounts
   * - Calculates balance amount
   * - Updates order payment status
   */
  static async reconcilePayment(
    tenantId: string,
    paymentId: string,
    orderId: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.$transaction(async (tx) => {
      // Get payment
      const payment = await tx.payment.findUnique({
        where: { id: paymentId },
      });

      if (!payment) {
        throw new Error(`Payment not found: ${paymentId}`);
      }

      // Get order to fetch amounts
      const order = await tx.labOrder.findUnique({
        where: { id: orderId },
      });

      if (!order) {
        throw new Error(`Order not found: ${orderId}`);
      }

      // Calculate amounts
      const totalAmount = order.netAmount;
      const paidAmount = totalAmount; // Assuming full payment for UPI
      const balanceAmount = totalAmount - paidAmount;

      // Update payment with order amounts
      const updatedPayment = await tx.payment.update({
        where: { id: paymentId },
        data: {
          totalAmount,
          paidAmount,
          balanceAmount,
          paymentStatus: balanceAmount === 0 ? "PAID" : "PARTIAL",
        },
      });

      // Update order payment status
      await tx.labOrder.update({
        where: { id: orderId },
        data: {
          paymentStatus: balanceAmount === 0 ? "paid" : "partial",
        },
      });

      return updatedPayment;
    });
  }

  /**
   * Get payment by ID
   * Includes order and patient details
   * Handles both lab orders and imaging appointments
   *
   * @param tenantId - Tenant ID
   * @param paymentId - Payment ID
   * @returns Payment record with related data or null if not found
   */
  static async getPaymentById(tenantId: string, paymentId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const payment = await db.payment.findUnique({
      where: { id: paymentId },
    });

    if (!payment) {
      return null;
    }

    // Fetch related order and patient data
    let orderData = null;
    let appointmentData = null;
    let patientData = null;

    // Handle Lab Orders
    if (payment.orderId) {
      orderData = await db.labOrder.findUnique({
        where: { id: payment.orderId },
        select: {
          id: true,
          orderNumber: true,
          status: true,
          totalAmount: true,
          netAmount: true,
          items: {
            select: {
              id: true,
              itemType: true,
              testId: true,
              packageId: true,
              name: true,
              price: true,
            },
          },
        },
      });
    }

    // Handle Imaging Appointments
    if (payment.appointmentId) {
      const appointment = await db.appointment.findUnique({
        where: { id: payment.appointmentId },
        select: {
          id: true,
          appointmentNumber: true,
          status: true,
          serviceType: true,
          serviceId: true,
          totalAmount: true,
          paidAmount: true,
          balanceAmount: true,
        },
      });

      if (
        appointment &&
        appointment.serviceType === "imaging" &&
        appointment.serviceId
      ) {
        // Fetch imaging order details
        const imagingOrder = await db.imagingOrder.findUnique({
          where: { id: appointment.serviceId },
          select: {
            id: true,
            orderNumber: true,
            status: true,
            amount: true,
            items: {
              select: {
                id: true,
                serviceId: true,
                serviceName: true,
                category: true,
                price: true,
              },
            },
          },
        });

        if (imagingOrder) {
          appointmentData = {
            id: appointment.id,
            appointmentNumber: appointment.appointmentNumber,
            orderNumber: imagingOrder.orderNumber,
            status: imagingOrder.status,
            totalAmount: imagingOrder.amount,
            netAmount: imagingOrder.amount,
            serviceType: "imaging",
            items: imagingOrder.items.map((item) => ({
              id: item.id,
              itemType: "imaging",
              serviceId: item.serviceId,
              name: item.serviceName,
              category: item.category,
              price: item.price,
            })),
          };
        }
      }
    }

    // Fetch patient data
    if (payment.patientId) {
      patientData = await db.patient.findUnique({
        where: { id: payment.patientId },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          phone: true,
          email: true,
        },
      });
    }

    return {
      ...payment,
      order: orderData,
      appointment: appointmentData,
      patient: patientData,
    };
  }

  /**
   * Get payments for reconciliation reporting
   * Fetches payments with patient names for a date range
   *
   * @param tenantId - Tenant ID
   * @param startDate - Start date for filtering
   * @param endDate - End date for filtering
   * @returns Formatted payment records with patient names
   */
  static async getPaymentsForReconciliation(
    tenantId: string,
    startDate: Date,
    endDate: Date,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Fetch payments in date range
    const payments = await db.payment.findMany({
      where: {
        tenantId,
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    // Fetch patient names separately
    const patientIds = Array.from(new Set(payments.map((p) => p.patientId)));
    const patients = await db.patient.findMany({
      where: {
        id: { in: patientIds },
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
      },
    });
    const patientMap = new Map(patients.map((p) => [p.id, p]));

    // Format payments with patient names
    return payments.map((payment) => {
      const patient = patientMap.get(payment.patientId);
      return {
        id: payment.id,
        date: payment.createdAt,
        receiptNumber: payment.receiptNumber,
        patientName: patient
          ? `${patient.firstName} ${patient.lastName}`.trim()
          : "Unknown",
        amount: payment.paidAmount,
        method: payment.paymentMethod,
        status: payment.paymentStatus,
        transactionId: payment.upiTransactionId || payment.cardLast4,
      };
    });
  }
}
