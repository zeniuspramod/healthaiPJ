/**
 * Billing Bridge Helpers
 * Location: apps/hospital/services/opd/shared/billing-bridge.helpers.ts
 *
 * Core helper functions for the Billing Bridge: invoice management,
 * line item creation, GST computation, data mapping, and error wrapping.
 *
 * All queries enforce tenant isolation via tenantId filtering.
 *
 * @module BillingBridgeHelpers
 */

import { getHospitalTenantContext } from "@healthai/database";

import {
  appointmentNotFoundForBillingError,
  billingDatabaseError,
  isBillingBridgeError,
} from "./billing-bridge.errors";
import type { BillingLineItem, RateListPricing } from "./billing-bridge.types";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Invoice type for OPD billing */
export const INVOICE_TYPE_OPD = "opd";

/** Invoice type for IPD billing */
export const INVOICE_TYPE_IPD = "ipd";

/** Default invoice status for new OPD invoices */
export const INVOICE_STATUS_DRAFT = "DRAFT";

/** Default payment status for new OPD invoices */
const PAYMENT_STATUS_PENDING = "PENDING";

/** Invoice number prefix for OPD invoices */
const INVOICE_NUMBER_PREFIX = "OPD";

/** Default GST rate for non-taxable items */
const DEFAULT_GST_RATE = 0;

/** Fallback customer name when patient name is unavailable */
const FALLBACK_CUSTOMER_NAME = "Patient";

/** Prisma DB client type alias for readability */
type DbClient = Awaited<ReturnType<typeof getHospitalTenantContext>>["db"];

// =============================================================================
// INVOICE MANAGEMENT
// =============================================================================

/**
 * Generates a unique invoice number with OPD prefix and timestamp
 *
 * @returns Invoice number string (e.g., "OPD-1706000000000")
 */
function generateInvoiceNumber(): string {
  return `${INVOICE_NUMBER_PREFIX}-${Date.now()}`;
}

/**
 * Finds an existing DRAFT invoice for an appointment, or creates a new one
 *
 * Looks up by tenantId, referenceId (appointmentId), and DRAFT status.
 * If none exists, fetches the appointment's patient info and creates one.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param appointmentId - Appointment ID to link the invoice to
 * @returns Invoice record with id and lineItems count
 * @throws {BillingBridgeError} If appointment not found or database fails
 *
 * @example
 * ```typescript
 * const invoice = await findOrCreateDraftInvoice('t1', 'apt_123')
 * ```
 */
export async function findOrCreateDraftInvoice(
  tenantId: string,
  appointmentId: string,
): Promise<{ id: string; lineItemCount: number }> {
  const { db } = await getHospitalTenantContext(tenantId);

  const existing = await db.invoice.findFirst({
    where: {
      tenantId,
      referenceId: appointmentId,
      status: INVOICE_STATUS_DRAFT,
    },
    select: { id: true, _count: { select: { lineItems: true } } },
  });

  if (existing) {
    return { id: existing.id, lineItemCount: existing._count.lineItems };
  }

  return createNewDraftInvoice(db, tenantId, appointmentId);
}

/**
 * Creates a new DRAFT invoice linked to an appointment
 *
 * @param db - Prisma client instance
 * @param tenantId - Tenant identifier for isolation
 * @param appointmentId - Appointment ID to link the invoice to
 * @returns New invoice record with id and zero lineItemCount
 * @throws {BillingBridgeError} If appointment not found or database fails
 */
async function createNewDraftInvoice(
  db: DbClient,
  tenantId: string,
  appointmentId: string,
): Promise<{ id: string; lineItemCount: number }> {
  const appointment = await db.appointment.findFirst({
    where: { id: appointmentId, tenantId },
    select: { patientId: true },
  });

  if (!appointment) throw appointmentNotFoundForBillingError(appointmentId);

  const customerName = await resolvePatientName(
    db,
    tenantId,
    appointment.patientId,
  );

  const invoice = await db.invoice.create({
    data: {
      tenantId,
      invoiceNumber: generateInvoiceNumber(),
      invoiceDate: new Date(),
      patientId: appointment.patientId,
      customerName,
      invoiceType: INVOICE_TYPE_OPD,
      referenceId: appointmentId,
      subtotal: 0,
      taxableAmount: 0,
      totalAmount: 0,
      balanceAmount: 0,
      status: INVOICE_STATUS_DRAFT,
      paymentStatus: PAYMENT_STATUS_PENDING,
    },
    select: { id: true },
  });

  return { id: invoice.id, lineItemCount: 0 };
}

/**
 * Resolves a patient's display name from the Patient model
 *
 * @param db - Prisma client instance
 * @param tenantId - Tenant identifier for isolation
 * @param patientId - Patient ID to look up
 * @returns Patient display name or "Patient" as fallback
 */
async function resolvePatientName(
  db: DbClient,
  tenantId: string,
  patientId: string,
): Promise<string> {
  const patient = await db.patient.findFirst({
    where: { id: patientId, tenantId },
    select: { firstName: true, lastName: true },
  });

  if (!patient) return FALLBACK_CUSTOMER_NAME;

  return (
    [patient.firstName, patient.lastName].filter(Boolean).join(" ") ||
    FALLBACK_CUSTOMER_NAME
  );
}

// =============================================================================
// GST COMPUTATION
// =============================================================================

/**
 * Computes GST amounts from a net amount and GST rate
 *
 * Splits GST evenly between CGST and SGST (intra-state assumption).
 * IGST is set to 0 (inter-state billing handled separately).
 *
 * @param netAmount - Amount on which GST is calculated
 * @param gstRate - GST rate percentage (e.g., 18 for 18%)
 * @returns Object with cgst, sgst, igst, and totalGST amounts
 *
 * @example
 * ```typescript
 * const gst = computeGst(1000, 18)
 * // { cgst: 90, sgst: 90, igst: 0, totalGST: 180 }
 * ```
 */
export function computeGst(
  netAmount: number,
  gstRate: number,
): { cgst: number; sgst: number; igst: number; totalGST: number } {
  const totalGST = Math.round(netAmount * (gstRate / 100) * 100) / 100;
  const halfGst = Math.round((totalGST / 2) * 100) / 100;
  return { cgst: halfGst, sgst: totalGST - halfGst, igst: 0, totalGST };
}

// =============================================================================
// LINE ITEM CREATION
// =============================================================================

/**
 * Creates an InvoiceLineItem record and updates the parent invoice totals
 *
 * @param tenantId - Tenant identifier for isolation
 * @param invoiceId - Parent invoice ID
 * @param itemNumber - Sequential line item number
 * @param serviceName - Display name for the service
 * @param serviceCode - Service code for billing reference
 * @param unitPrice - Price per unit
 * @param quantity - Number of units
 * @param unit - Unit type
 * @param pricing - Tax and category info (nullable for fallback pricing)
 * @returns Created BillingLineItem
 * @throws {BillingBridgeError} If database operation fails
 */
export async function createLineItem(
  tenantId: string,
  invoiceId: string,
  itemNumber: number,
  serviceName: string,
  serviceCode: string | null,
  unitPrice: number,
  quantity: number,
  unit: string,
  pricing: RateListPricing | null,
): Promise<BillingLineItem> {
  const { db } = await getHospitalTenantContext(tenantId);
  const amounts = computeLineItemAmounts(unitPrice, quantity, pricing);

  const lineItem = await db.invoiceLineItem.create({
    data: {
      tenantId,
      invoiceId,
      itemNumber,
      serviceName,
      serviceCode,
      categoryId: pricing?.categoryId ?? null,
      quantity,
      unit,
      unitPrice,
      baseAmount: amounts.baseAmount,
      discountPercentage: 0,
      discountAmount: 0,
      netAmount: amounts.netAmount,
      isTaxable: amounts.isTaxable,
      hsnCode: pricing?.hsnCode ?? null,
      gstRate: amounts.gstRate,
      cgst: amounts.gst.cgst,
      sgst: amounts.gst.sgst,
      igst: amounts.gst.igst,
      totalGST: amounts.gst.totalGST,
      totalAmount: amounts.totalAmount,
    },
  });

  await updateInvoiceTotals(db, tenantId, invoiceId);

  return mapToBillingLineItem(lineItem, tenantId);
}

/**
 * Computes all monetary amounts for a line item
 *
 * @param unitPrice - Price per unit
 * @param quantity - Number of units
 * @param pricing - Tax info from rate list (nullable)
 * @returns Computed amounts including base, net, GST, and total
 */
function computeLineItemAmounts(
  unitPrice: number,
  quantity: number,
  pricing: RateListPricing | null,
): {
  baseAmount: number;
  netAmount: number;
  isTaxable: boolean;
  gstRate: number;
  gst: { cgst: number; sgst: number; igst: number; totalGST: number };
  totalAmount: number;
} {
  const baseAmount = Math.round(unitPrice * quantity * 100) / 100;
  const netAmount = baseAmount;
  const isTaxable = pricing?.isTaxable ?? false;
  const gstRate = isTaxable
    ? (pricing?.gstRate ?? DEFAULT_GST_RATE)
    : DEFAULT_GST_RATE;
  const gst = computeGst(netAmount, gstRate);
  const totalAmount = Math.round((netAmount + gst.totalGST) * 100) / 100;

  return { baseAmount, netAmount, isTaxable, gstRate, gst, totalAmount };
}

/**
 * Recalculates and updates invoice totals from its line items
 *
 * @param db - Prisma client instance
 * @param tenantId - Tenant identifier for isolation
 * @param invoiceId - Invoice ID to update
 */
async function updateInvoiceTotals(
  db: DbClient,
  tenantId: string,
  invoiceId: string,
): Promise<void> {
  const aggregation = await db.invoiceLineItem.aggregate({
    where: { invoiceId, tenantId, isActive: true },
    _sum: { netAmount: true, totalGST: true, totalAmount: true },
  });

  const subtotal = aggregation._sum.netAmount ?? 0;
  const totalGST = aggregation._sum.totalGST ?? 0;
  const totalAmount = aggregation._sum.totalAmount ?? 0;

  await db.invoice.update({
    where: { id: invoiceId },
    data: {
      subtotal,
      taxableAmount: subtotal,
      cgst: Math.round((totalGST / 2) * 100) / 100,
      sgst: Math.round((totalGST / 2) * 100) / 100,
      totalGST,
      totalAmount,
      balanceAmount: totalAmount,
    },
  });
}

// =============================================================================
// DATA MAPPING
// =============================================================================

/**
 * Maps a raw Prisma InvoiceLineItem record to a BillingLineItem response
 *
 * @param record - Raw InvoiceLineItem from Prisma
 * @param tenantId - Tenant identifier
 * @returns Typed BillingLineItem response
 */
function mapToBillingLineItem(
  record: {
    id: string;
    invoiceId: string;
    itemNumber: number;
    serviceName: string;
    serviceCode: string | null;
    quantity: number;
    unit: string;
    unitPrice: number;
    baseAmount: number;
    netAmount: number;
    isTaxable: boolean;
    hsnCode: string | null;
    gstRate: number;
    totalGST: number;
    totalAmount: number;
  },
  tenantId: string,
): BillingLineItem {
  return {
    id: record.id,
    tenantId,
    invoiceId: record.invoiceId,
    itemNumber: record.itemNumber,
    serviceName: record.serviceName,
    serviceCode: record.serviceCode,
    quantity: record.quantity,
    unit: record.unit,
    unitPrice: record.unitPrice,
    baseAmount: record.baseAmount,
    netAmount: record.netAmount,
    isTaxable: record.isTaxable,
    hsnCode: record.hsnCode,
    gstRate: record.gstRate,
    totalGST: record.totalGST,
    totalAmount: record.totalAmount,
  };
}

// =============================================================================
// ERROR WRAPPING
// =============================================================================

/**
 * Wraps a billing bridge operation with standardized error handling
 *
 * @param operation - Name of the operation for error context
 * @param fn - Async function to execute
 * @returns Result of the operation
 * @throws {BillingBridgeError} With operation context on failure
 */
export async function withErrorHandling<T>(
  operation: string,
  fn: () => Promise<T>,
): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (isBillingBridgeError(error)) throw error;
    throw billingDatabaseError(operation);
  }
}
