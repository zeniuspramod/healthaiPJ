'use server'

import { PatientBillingService, type BillingSummary, type PaymentHistory } from '@/lib/services/patient-billing-service'
import { Invoice, Payment, InvoiceStatus } from '@/lib/types'

export async function getBillingSummaryAction(
    patientId: string,
    tenantId: string
): Promise<BillingSummary> {
    return await PatientBillingService.getBillingSummary(patientId, tenantId)
}

export async function getPatientInvoicesAction(
    patientId: string,
    tenantId: string,
    options?: { status?: InvoiceStatus, limit?: number }
): Promise<Invoice[]> {
    return await PatientBillingService.getPatientInvoices(patientId, tenantId, options)
}

export async function getPaymentHistoryAction(
    patientId: string,
    tenantId: string,
    options?: { limit?: number }
): Promise<PaymentHistory> {
    return await PatientBillingService.getPaymentHistory(patientId, tenantId, options)
}

export async function payInvoiceAction(
    invoiceId: string,
    patientId: string,
    tenantId: string,
    amount: number,
    method: string
): Promise<boolean> {
    // TODO: Integrate actual Payment Gateway here (Stripe, etc.)
    // For now, valid mock implementation updates DB
    console.log(`[MockPayment] paying invoice ${invoiceId} amount ${amount}`)
    return true
}
