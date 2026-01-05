import { Invoice, Payment, InvoiceStatus, PaymentMethod } from '@/lib/types'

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
// UTILITY FUNCTIONS
// ============================================

/**
 * Format currency amount for display
 */
export function formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
    }).format(amount)
}

/**
 * Get invoice status display text
 */
export function getInvoiceStatusDisplay(status: InvoiceStatus): string {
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
export function getPaymentMethodDisplay(method: string): string {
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
export function isInvoiceOverdue(invoice: Invoice): boolean {
    if (!invoice.dueDate) return false
    const dueDate = new Date(invoice.dueDate)
    return dueDate < new Date() && invoice.amountDue > 0 && invoice.status !== 'paid'
}

/**
 * Get days until due (negative if overdue)
 */
export function getDaysUntilDue(dueDate: Date): number {
    const today = new Date()
    const due = new Date(dueDate)
    const diffTime = due.getTime() - today.getTime()
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
}
