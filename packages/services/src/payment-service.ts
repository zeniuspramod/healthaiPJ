/**
 * Payment Service
 * Handles payment processing for appointments
 */

import { sharedApplicationDb, ApplicationTypes } from '@healthai/database'

type AppointmentPayment = ApplicationTypes.AppointmentPayment
type Prisma = typeof ApplicationTypes.Prisma

export interface FeeBreakdown {
  consultationFee: number
  registrationFee: number
  additionalCharges: number
  discount: number
  subtotal: number
  total: number
}

export interface PaymentInput {
  amount: number
  paidAmount: number
  paymentMethod: string // cash, card, upi, insurance, online
  transactionId?: string
  transactionDate?: Date
  consultationFee: number
  registrationFee?: number
  additionalCharges?: number
  discount?: number
  insuranceClaimed?: boolean
  insuranceAmount?: number
  notes?: string
  createdBy: string
}

export interface RefundInput {
  amount: number
  reason: string
}

export interface PaymentStatus {
  appointmentId: string
  totalAmount: number
  paidAmount: number
  balanceAmount: number
  status: string
  payments: AppointmentPayment[]
}

export class PaymentService {
  /**
   * Calculate appointment fees
   */
  async calculateFees(doctorId: string, appointmentType: string): Promise<FeeBreakdown> {
    const prisma = sharedApplicationDb

    // Get doctor's consultation fee
    const doctor = await prisma.user.findUnique({
      where: { id: doctorId },
      select: { consultationFee: true },
    })

    const consultationFee = doctor?.consultationFee || 500
    const registrationFee = appointmentType === 'first-visit' ? 100 : 0
    const additionalCharges = 0
    const discount = 0

    const subtotal = consultationFee + registrationFee + additionalCharges
    const total = subtotal - discount

    return {
      consultationFee,
      registrationFee,
      additionalCharges,
      discount,
      subtotal,
      total,
    }
  }

  /**
   * Record payment
   */
  async recordPayment(
    tenantId: string,
    appointmentId: string,
    payment: PaymentInput
  ): Promise<AppointmentPayment> {
    const prisma = sharedApplicationDb

    return prisma.$transaction(async (tx) => {
      // Get existing payments
      const existingPayments = await tx.appointmentPayment.findMany({
        where: { appointmentId },
      })

      const totalPaid = existingPayments.reduce((sum, p) => sum + p.paidAmount, 0) + payment.paidAmount
      const balanceAmount = payment.amount - totalPaid

      // Determine payment status
      let paymentStatus: string
      if (totalPaid === 0) {
        paymentStatus = 'pending'
      } else if (balanceAmount > 0) {
        paymentStatus = 'partial'
      } else {
        paymentStatus = 'paid'
      }

      // Generate receipt number
      const receiptNumber = await this.generateReceiptNumber(tenantId)

      // Create payment record
      const paymentRecord = await tx.appointmentPayment.create({
        data: {
          tenantId,
          appointmentId,
          amount: payment.amount,
          paidAmount: payment.paidAmount,
          balanceAmount,
          paymentMethod: payment.paymentMethod,
          paymentStatus,
          transactionId: payment.transactionId,
          transactionDate: payment.transactionDate || new Date(),
          consultationFee: payment.consultationFee,
          registrationFee: payment.registrationFee || 0,
          additionalCharges: payment.additionalCharges || 0,
          discount: payment.discount || 0,
          insuranceClaimed: payment.insuranceClaimed || false,
          insuranceAmount: payment.insuranceAmount || 0,
          notes: payment.notes,
          receiptNumber,
          createdBy: payment.createdBy,
        },
      })

      // Update appointment payment status
      await tx.appointment.update({
        where: { id: appointmentId },
        data: {
          paymentStatus,
        },
      })

      return paymentRecord
    })
  }

  /**
   * Process refund
   */
  async processRefund(
    paymentId: string,
    refund: RefundInput
  ): Promise<AppointmentPayment> {
    const prisma = sharedApplicationDb

    return prisma.$transaction(async (tx) => {
      // Get payment
      const payment = await tx.appointmentPayment.findUnique({
        where: { id: paymentId },
      })

      if (!payment) {
        throw new Error('Payment not found')
      }

      if (payment.paymentStatus === 'refunded') {
        throw new Error('Payment already refunded')
      }

      if (refund.amount > payment.paidAmount) {
        throw new Error('Refund amount cannot exceed paid amount')
      }

      // Update payment
      const updated = await tx.appointmentPayment.update({
        where: { id: paymentId },
        data: {
          refundAmount: refund.amount,
          refundDate: new Date(),
          refundReason: refund.reason,
          paymentStatus: refund.amount === payment.paidAmount ? 'refunded' : 'partial',
        },
      })

      // Update appointment payment status
      const allPayments = await tx.appointmentPayment.findMany({
        where: { appointmentId: payment.appointmentId },
      })

      const totalPaid = allPayments.reduce((sum, p) => sum + p.paidAmount - p.refundAmount, 0)
      const totalAmount = payment.amount

      let appointmentPaymentStatus: string
      if (totalPaid === 0) {
        appointmentPaymentStatus = 'pending'
      } else if (totalPaid < totalAmount) {
        appointmentPaymentStatus = 'partial'
      } else {
        appointmentPaymentStatus = 'paid'
      }

      await tx.appointment.update({
        where: { id: payment.appointmentId },
        data: {
          paymentStatus: appointmentPaymentStatus,
        },
      })

      return updated
    })
  }

  /**
   * Generate receipt number
   */
  async generateReceipt(paymentId: string): Promise<string> {
    const prisma = sharedApplicationDb

    const payment = await prisma.appointmentPayment.findUnique({
      where: { id: paymentId },
      include: {
        appointment: {
          include: {
            patient: true,
            doctor: true,
          },
        },
      },
    })

    if (!payment) {
      throw new Error('Payment not found')
    }

    // Generate receipt content (simplified)
    const receipt = `
RECEIPT: ${payment.receiptNumber}
Date: ${payment.transactionDate?.toLocaleDateString()}

Patient: ${payment.appointment.patient.firstName} ${payment.appointment.patient.lastName}
Doctor: Dr. ${payment.appointment.doctor.firstName} ${payment.appointment.doctor.lastName}

Consultation Fee: ₹${payment.consultationFee}
Registration Fee: ₹${payment.registrationFee}
Additional Charges: ₹${payment.additionalCharges}
Discount: ₹${payment.discount}
---
Total: ₹${payment.amount}
Paid: ₹${payment.paidAmount}
Balance: ₹${payment.balanceAmount}

Payment Method: ${payment.paymentMethod}
Transaction ID: ${payment.transactionId || 'N/A'}
Status: ${payment.paymentStatus}
    `.trim()

    return receipt
  }

  /**
   * Get payment status
   */
  async getPaymentStatus(appointmentId: string): Promise<PaymentStatus> {
    const prisma = sharedApplicationDb

    const payments = await prisma.appointmentPayment.findMany({
      where: { appointmentId },
      orderBy: { createdAt: 'desc' },
    })

    if (payments.length === 0) {
      return {
        appointmentId,
        totalAmount: 0,
        paidAmount: 0,
        balanceAmount: 0,
        status: 'pending',
        payments: [],
      }
    }

    const totalAmount = payments[0].amount
    const paidAmount = payments.reduce((sum, p) => sum + p.paidAmount - p.refundAmount, 0)
    const balanceAmount = totalAmount - paidAmount

    let status: string
    if (paidAmount === 0) {
      status = 'pending'
    } else if (balanceAmount > 0) {
      status = 'partial'
    } else {
      status = 'paid'
    }

    return {
      appointmentId,
      totalAmount,
      paidAmount,
      balanceAmount,
      status,
      payments,
    }
  }

  /**
   * Generate receipt number
   */
  private async generateReceiptNumber(tenantId: string): Promise<string> {
    const prisma = sharedApplicationDb

    // Get count of payments for this tenant
    const count = await prisma.appointmentPayment.count({
      where: { tenantId },
    })

    const year = new Date().getFullYear()
    const sequence = (count + 1).toString().padStart(6, '0')

    return `RCP-${year}-${sequence}`
  }
}

// Export singleton instance
export const paymentService = new PaymentService()
