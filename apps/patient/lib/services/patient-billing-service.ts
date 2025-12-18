import { getDbClient } from '@/lib/db'
import { Invoice, Payment, InvoiceStatus, PaymentStatus, InvoiceItem, PaymentMethod } from '@/lib/types'

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface BillingSummary {
  totalOutstanding: number
  totalPaid: number
  overdueAmount: number
  recentPayments: Payment[]
  upcomingDues: Invoice[]
}

export interface PaymentHistory {
  payments: Payment[]
  totalPaid: number
  lastPaymentDate?: Date
}

// ============================================
// PATIENT BILLING SERVICE
// ============================================

export class PatientBillingService {
  /**
   * Helper to map Prisma invoice to application Invoice type
   */
  private static mapToInvoice(prismaInvoice: any): Invoice {
    const total = prismaInvoice.totalAmount
    const amountPaid = prismaInvoice.paidAmount
    const amountDue = total - amountPaid

    // Parse items if string, otherwise use as is (Prisma handles JSON)
    let items: InvoiceItem[] = []
    if (typeof prismaInvoice.items === 'string') {
      try {
        items = JSON.parse(prismaInvoice.items)
      } catch (e) {
        items = []
      }
    } else if (Array.isArray(prismaInvoice.items)) {
      items = prismaInvoice.items as any
    }

    return {
      id: prismaInvoice.id,
      tenantId: prismaInvoice.tenantId,
      patientId: prismaInvoice.patientId,
      invoiceNumber: prismaInvoice.invoiceNumber,
      invoiceDate: prismaInvoice.invoiceDate,
      dueDate: prismaInvoice.dueDate,
      status: prismaInvoice.status as InvoiceStatus,
      items: items,
      subtotal: total, // Assuming no separate subtotal in simplified DB model
      tax: 0, // Simplified
      discount: 0, // Simplified
      total: total,
      amountPaid: amountPaid,
      amountDue: amountDue,
      notes: prismaInvoice.notes || undefined,
      createdAt: prismaInvoice.createdAt,
      updatedAt: prismaInvoice.updatedAt
    }
  }

  /**
   * Helper to map Prisma payment to application Payment type
   */
  private static mapToPayment(prismaPayment: any): Payment {
    return {
      id: prismaPayment.id,
      tenantId: prismaPayment.tenantId,
      invoiceId: prismaPayment.invoiceId || '',
      patientId: prismaPayment.patientId,
      amount: prismaPayment.amount,
      method: prismaPayment.method as PaymentMethod,
      status: prismaPayment.status as any,
      transactionId: prismaPayment.transactionId || undefined,
      paymentDate: prismaPayment.paymentDate,
      notes: prismaPayment.notes || undefined,
      createdAt: prismaPayment.createdAt
    }
  }

  /**
   * Get billing summary for a patient
   * CRITICAL: ALL queries include patientId filter for patient-level isolation
   */
  static async getBillingSummary(patientId: string, tenantId: string): Promise<BillingSummary> {
    try {
      // Get database connection for this tenant
      const prisma = await getDbClient(tenantId)

      // Get all invoices for this patient
      const prismaInvoices = await prisma.invoice.findMany({
        where: {
          tenantId, // REQUIRED: Tenant isolation
          patientId, // REQUIRED: Patient isolation
        },
        orderBy: {
          invoiceDate: 'desc',
        },
      })

      const invoices = prismaInvoices.map(this.mapToInvoice)

      // Get all payments for this patient
      const prismaPayments = await prisma.payment.findMany({
        where: {
          tenantId, // REQUIRED: Tenant isolation
          patientId, // REQUIRED: Patient isolation
        },
        orderBy: {
          paymentDate: 'desc',
        },
        take: 5, // Get last 5 payments for summary
      })

      const payments = prismaPayments.map(this.mapToPayment)

      // Calculate totals
      const totalOutstanding = invoices
        .filter(invoice => invoice.status !== 'paid' && invoice.status !== 'cancelled')
        .reduce((sum, invoice) => sum + invoice.amountDue, 0)

      const totalPaid = invoices
        .reduce((sum, invoice) => sum + invoice.amountPaid, 0)

      const overdueAmount = invoices
        .filter(invoice =>
          invoice.status === 'overdue' ||
          (invoice.dueDate < new Date() && invoice.amountDue > 0)
        )
        .reduce((sum, invoice) => sum + invoice.amountDue, 0)

      // Get upcoming dues (next 30 days)
      const thirtyDaysFromNow = new Date()
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30)

      const upcomingDues = invoices
        .filter(invoice =>
          invoice.amountDue > 0 &&
          invoice.dueDate <= thirtyDaysFromNow &&
          invoice.dueDate >= new Date() &&
          invoice.status !== 'paid' &&
          invoice.status !== 'cancelled'
        )
        .slice(0, 5) // Limit to 5 upcoming dues

      return {
        totalOutstanding,
        totalPaid,
        overdueAmount,
        recentPayments: payments,
        upcomingDues,
      }
    } catch (error) {
      console.error(`Failed to get billing summary for patient ${patientId}:`, error)
      throw new Error('Failed to retrieve billing summary')
    }
  }

  /**
   * Get all invoices for a patient
   * CRITICAL: ALL queries include patientId filter for patient-level isolation
   */
  static async getPatientInvoices(
    patientId: string,
    tenantId: string,
    options: {
      status?: InvoiceStatus
      limit?: number
      offset?: number
    } = {}
  ): Promise<Invoice[]> {
    try {
      const prisma = await getDbClient(tenantId)

      const whereClause: any = {
        tenantId, // REQUIRED: Tenant isolation
        patientId, // REQUIRED: Patient isolation
      }

      if (options.status) {
        whereClause.status = options.status
      }

      const prismaInvoices = await prisma.invoice.findMany({
        where: whereClause,
        orderBy: {
          invoiceDate: 'desc',
        },
        take: options.limit || 50,
        skip: options.offset || 0,
      })

      return prismaInvoices.map(this.mapToInvoice)
    } catch (error) {
      console.error(`Failed to get invoices for patient ${patientId}:`, error)
      throw new Error('Failed to retrieve invoices')
    }
  }

  /**
   * Get a specific invoice by ID
   * CRITICAL: ALL queries include patientId filter for patient-level isolation
   */
  static async getInvoiceById(
    invoiceId: string,
    patientId: string,
    tenantId: string
  ): Promise<Invoice | null> {
    try {
      const prisma = await getDbClient(tenantId)

      const invoice = await prisma.invoice.findFirst({
        where: {
          id: invoiceId,
          tenantId, // REQUIRED: Tenant isolation
          patientId, // REQUIRED: Patient isolation
        },
      })

      if (!invoice) return null
      return this.mapToInvoice(invoice)

    } catch (error) {
      console.error(`Failed to get invoice ${invoiceId} for patient ${patientId}:`, error)
      throw new Error('Failed to retrieve invoice')
    }
  }

  /**
   * Get payment history for a patient
   * CRITICAL: ALL queries include patientId filter for patient-level isolation
   */
  static async getPaymentHistory(
    patientId: string,
    tenantId: string,
    options: {
      limit?: number
      offset?: number
    } = {}
  ): Promise<PaymentHistory> {
    try {
      const prisma = await getDbClient(tenantId)

      const prismaPayments = await prisma.payment.findMany({
        where: {
          tenantId, // REQUIRED: Tenant isolation
          patientId, // REQUIRED: Patient isolation
          status: 'completed', // Only show completed payments
        },
        orderBy: {
          paymentDate: 'desc',
        },
        take: options.limit || 50,
        skip: options.offset || 0,
      })

      const payments = prismaPayments.map(this.mapToPayment)

      const totalPaid = payments.reduce((sum, payment) => sum + payment.amount, 0)
      const lastPaymentDate = payments.length > 0 ? payments[0].paymentDate : undefined

      return {
        payments,
        totalPaid,
        lastPaymentDate,
      }
    } catch (error) {
      console.error(`Failed to get payment history for patient ${patientId}:`, error)
      throw new Error('Failed to retrieve payment history')
    }
  }

  /**
   * Get outstanding invoices for a patient
   * CRITICAL: ALL queries include patientId filter for patient-level isolation
   */
  static async getOutstandingInvoices(patientId: string, tenantId: string): Promise<Invoice[]> {
    try {
      const prisma = await getDbClient(tenantId)

      // Since we can't query computed column amountDue, we fetch potential outstanding invoices and filter in memory
      // Fetch invoices where status is NOT paid and NOT cancelled
      const prismaInvoices = await prisma.invoice.findMany({
        where: {
          tenantId, // REQUIRED: Tenant isolation
          patientId, // REQUIRED: Patient isolation
          status: {
            notIn: ['paid', 'cancelled'],
          },
        },
        orderBy: {
          dueDate: 'asc', // Oldest due date first
        },
      })

      const invoices = prismaInvoices.map(this.mapToInvoice)

      // Filter for actual outstanding amount > 0
      return invoices.filter(inv => inv.amountDue > 0)

    } catch (error) {
      console.error(`Failed to get outstanding invoices for patient ${patientId}:`, error)
      throw new Error('Failed to retrieve outstanding invoices')
    }
  }

  /**
   * Get overdue invoices for a patient
   * CRITICAL: ALL queries include patientId filter for patient-level isolation
   */
  static async getOverdueInvoices(patientId: string, tenantId: string): Promise<Invoice[]> {
    try {
      const prisma = await getDbClient(tenantId)

      const today = new Date()

      // Fetch potential overdue invoices
      const prismaInvoices = await prisma.invoice.findMany({
        where: {
          tenantId, // REQUIRED: Tenant isolation
          patientId, // REQUIRED: Patient isolation
          dueDate: {
            lt: today, // Less than today (overdue)
          },
          status: {
            notIn: ['paid', 'cancelled'],
          },
        },
        orderBy: {
          dueDate: 'asc', // Oldest due date first
        },
      })

      const invoices = prismaInvoices.map(this.mapToInvoice)

      // Filter for actual outstanding amount > 0
      return invoices.filter(inv => inv.amountDue > 0)

    } catch (error) {
      console.error(`Failed to get overdue invoices for patient ${patientId}:`, error)
      throw new Error('Failed to retrieve overdue invoices')
    }
  }

  /**
   * Get payments for a specific invoice
   * CRITICAL: ALL queries include patientId filter for patient-level isolation
   */
  static async getInvoicePayments(
    invoiceId: string,
    patientId: string,
    tenantId: string
  ): Promise<Payment[]> {
    try {
      const prisma = await getDbClient(tenantId)

      const prismaPayments = await prisma.payment.findMany({
        where: {
          invoiceId,
          tenantId, // REQUIRED: Tenant isolation
          patientId, // REQUIRED: Patient isolation
        },
        orderBy: {
          paymentDate: 'desc',
        },
      })

      return prismaPayments.map(this.mapToPayment)
    } catch (error) {
      console.error(`Failed to get payments for invoice ${invoiceId}:`, error)
      throw new Error('Failed to retrieve invoice payments')
    }
  }

  /**
   * Format currency amount for display
   */
  static formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount)
  }

  /**
   * Get invoice status display text
   */
  static getInvoiceStatusDisplay(status: InvoiceStatus): string {
    const statusMap: Record<InvoiceStatus, string> = {
      draft: 'Draft',
      pending: 'Pending',
      paid: 'Paid',
      'partially-paid': 'Partially Paid',
      overdue: 'Overdue',
      cancelled: 'Cancelled',
    }
    return statusMap[status] || status
  }

  /**
   * Get payment method display text
   */
  static getPaymentMethodDisplay(method: string): string {
    const methodMap: Record<string, string> = {
      cash: 'Cash',
      card: 'Credit/Debit Card',
      insurance: 'Insurance',
      'bank-transfer': 'Bank Transfer',
      check: 'Check',
    }
    return methodMap[method] || method
  }

  /**
   * Check if invoice is overdue
   */
  static isInvoiceOverdue(invoice: Invoice): boolean {
    return invoice.dueDate < new Date() && invoice.amountDue > 0 && invoice.status !== 'paid'
  }

  /**
   * Get days until due (negative if overdue)
   */
  static getDaysUntilDue(dueDate: Date): number {
    const today = new Date()
    const diffTime = dueDate.getTime() - today.getTime()
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  }
}

// ============================================
// CONVENIENCE FUNCTIONS
// ============================================

/**
 * Get billing summary for a patient (convenience function)
 */
export async function getBillingSummary(patientId: string, tenantId: string): Promise<BillingSummary> {
  return PatientBillingService.getBillingSummary(patientId, tenantId)
}

/**
 * Get patient invoices (convenience function)
 */
export async function getPatientInvoices(
  patientId: string,
  tenantId: string,
  options?: {
    status?: InvoiceStatus
    limit?: number
    offset?: number
  }
): Promise<Invoice[]> {
  return PatientBillingService.getPatientInvoices(patientId, tenantId, options)
}

/**
 * Get payment history (convenience function)
 */
export async function getPaymentHistory(
  patientId: string,
  tenantId: string,
  options?: {
    limit?: number
    offset?: number
  }
): Promise<PaymentHistory> {
  return PatientBillingService.getPaymentHistory(patientId, tenantId, options)
}

/**
 * Format currency (convenience function)
 */
export function formatCurrency(amount: number): string {
  return PatientBillingService.formatCurrency(amount)
}