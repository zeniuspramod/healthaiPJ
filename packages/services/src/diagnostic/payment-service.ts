/**
 * Payment Management Service
 * Handles multi-method payment collection (Cash, Card, UPI)
 */

import { getDiagnosticTenantContext } from '@healthai/database'

export interface CreatePaymentInput {
    tenantId: string
    orderId?: string
    appointmentId?: string
    patientId: string
    totalAmount: number
    paidAmount: number
    paymentMethod: 'CASH' | 'CARD' | 'UPI' | 'PARTIAL'
    collectedBy: string

    // Itemization for combined payments
    items?: Array<{
        type: 'lab' | 'imaging'
        orderId: string
        orderNumber: string
        amount: number
        description?: string
    }>

    // UPI specific
    upiTransactionId?: string
    upiId?: string

    // Card specific
    cardLast4?: string
    cardType?: string

    // Cash specific
    cashReceived?: number
    changeGiven?: number
}

export class PaymentService {
    /**
     * Generate receipt number
     */
    private static generateReceiptNumber(): string {
        const timestamp = Date.now().toString(36).toUpperCase()
        const random = Math.random().toString(36).substring(2, 6).toUpperCase()
        return `RCP${timestamp}${random}`
    }

    /**
     * Create a payment record
     */
    static async createPayment(input: CreatePaymentInput) {
        const { db } = await getDiagnosticTenantContext(input.tenantId)

        const balanceAmount = input.totalAmount - input.paidAmount
        const paymentStatus = balanceAmount === 0 ? 'PAID' : balanceAmount < input.totalAmount ? 'PARTIAL' : 'PENDING'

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
                receiptNumber: this.generateReceiptNumber()
            }
        })

        return payment
    }

    /**
     * Collect balance payment
     */
    static async collectBalance(
        tenantId: string,
        orderId: string,
        balanceAmount: number,
        paymentMethod: 'CASH' | 'CARD' | 'UPI',
        collectedBy: string,
        details?: {
            upiTransactionId?: string
            upiId?: string
            cardLast4?: string
            cardType?: string
            cashReceived?: number
        }
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Find existing payment
        const existingPayment = await db.payment.findFirst({
            where: { orderId, tenantId, paymentStatus: 'PARTIAL' }
        })

        if (!existingPayment) {
            throw new Error('No pending balance found')
        }

        // Update existing payment
        const changeGiven = details?.cashReceived ? details.cashReceived - balanceAmount : 0

        const updated = await db.payment.update({
            where: { id: existingPayment.id },
            data: {
                paidAmount: existingPayment.paidAmount + balanceAmount,
                balanceAmount: 0,
                paymentStatus: 'PAID',
                paymentMethod: paymentMethod,
                upiTransactionId: details?.upiTransactionId,
                upiId: details?.upiId,
                cardLast4: details?.cardLast4,
                cardType: details?.cardType,
                cashReceived: details?.cashReceived,
                changeGiven
            }
        })

        return updated
    }

    /**
     * Get payment by receipt number
     */
    static async getPaymentByReceipt(tenantId: string, receiptNumber: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return await db.payment.findUnique({
            where: { receiptNumber }
        })
    }

    /**
     * Get payments for an order
     */
    static async getOrderPayments(tenantId: string, orderId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return await db.payment.findMany({
            where: { orderId },
            orderBy: { collectedAt: 'desc' }
        })
    }

    /**
     * Get daily cash register summary
     */
    static async getDailyCashSummary(tenantId: string, date: Date) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const startOfDay = new Date(date)
        startOfDay.setHours(0, 0, 0, 0)

        const endOfDay = new Date(date)
        endOfDay.setHours(23, 59, 59, 999)

        const payments = await db.payment.findMany({
            where: {
                tenantId,
                collectedAt: {
                    gte: startOfDay,
                    lte: endOfDay
                }
            }
        })

        const summary = {
            totalCollected: 0,
            cash: 0,
            card: 0,
            upi: 0,
            pending: 0,
            transactionCount: payments.length
        }

        payments.forEach(payment => {
            summary.totalCollected += payment.paidAmount

            switch (payment.paymentMethod) {
                case 'CASH':
                    summary.cash += payment.paidAmount
                    break
                case 'CARD':
                    summary.card += payment.paidAmount
                    break
                case 'UPI':
                    summary.upi += payment.paidAmount
                    break
            }

            if (payment.paymentStatus === 'PENDING' || payment.paymentStatus === 'PARTIAL') {
                summary.pending += payment.balanceAmount
            }
        })

        return summary
    }

    /**
     * Process refund
     */
    static async processRefund(
        tenantId: string,
        paymentId: string,
        refundAmount: number,
        reason: string
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const payment = await db.payment.findUnique({
            where: { id: paymentId }
        })

        if (!payment) {
            throw new Error('Payment not found')
        }

        if (refundAmount > payment.paidAmount) {
            throw new Error('Refund amount exceeds paid amount')
        }

        // Update payment status
        const updated = await db.payment.update({
            where: { id: paymentId },
            data: {
                paymentStatus: 'REFUNDED',
                paidAmount: payment.paidAmount - refundAmount
            }
        })

        return updated
    }
}
