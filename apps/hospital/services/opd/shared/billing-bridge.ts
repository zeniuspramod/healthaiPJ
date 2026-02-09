/**
 * Billing Bridge
 * Location: apps/hospital/services/opd/shared/billing-bridge.ts
 *
 * Generates billing line items from OPD activities — consultation fees,
 * investigation charges, prescription charges — and pushes them to the
 * billing module by creating InvoiceLineItem records in the existing
 * Invoice model. Supports OPD-to-IPD billing carry-forward.
 *
 * Pricing is resolved from RateListItem when available, with fallback
 * to provided fee/amount for best-effort billing.
 *
 * All queries enforce tenant isolation via tenantId filtering.
 *
 * @module BillingBridge
 */

import { getHospitalTenantContext } from "@healthai/database";

import {
  createLineItem,
  findOrCreateDraftInvoice,
  INVOICE_STATUS_DRAFT,
  INVOICE_TYPE_IPD,
  withErrorHandling,
} from "./billing-bridge.helpers";
import {
  fetchPrescriptions,
  lookupRateListPricing,
  resolveOrderPricing,
  resolvePrescriptionPricing,
} from "./billing-bridge.pricing";
import type { BillingLineItem, OrderInput } from "./billing-bridge.types";

// Re-export types and errors for consumer convenience
export type {
  BillingLineItem,
  OrderInput,
  PrescriptionForBilling,
  RateListPricing,
} from "./billing-bridge.types";

export {
  BillingBridgeError,
  BillingBridgeErrorCodes,
  isBillingBridgeError,
} from "./billing-bridge.errors";

export { computeGst } from "./billing-bridge.helpers";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Default unit for service-based line items */
const UNIT_PER_SERVICE = "per_service";

/** Service name for consultation fee line items */
const CONSULTATION_SERVICE_NAME = "OPD Consultation Fee";

/** Service code prefix for consultation charges */
const CONSULTATION_SERVICE_CODE = "OPD-CONSULT";

/** Default quantity for single-unit charges */
const DEFAULT_QUANTITY = 1;

// =============================================================================
// BILLING BRIDGE
// =============================================================================

/**
 * Billing Bridge — Generates billing line items from OPD activities
 *
 * Creates InvoiceLineItem records in the existing Invoice model for
 * consultation fees, investigation charges, and prescription charges.
 * Supports OPD-to-IPD billing carry-forward for admission handoff.
 *
 * Pricing is resolved from RateListItem when available, with fallback
 * to provided fee/amount for best-effort billing.
 *
 * @class BillingBridge
 */
export class BillingBridge {
  /**
   * Generates a billing line item for a consultation fee
   *
   * Finds or creates a DRAFT invoice for the appointment, then adds
   * a single line item with the consultation fee amount.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Appointment ID to bill against
   * @param fee - Consultation fee amount in INR
   * @returns Created BillingLineItem for the consultation charge
   * @throws {BillingBridgeError} If appointment not found or database fails
   *
   * @example
   * ```typescript
   * const lineItem = await BillingBridge.addConsultationCharge('t1', 'apt_123', 500)
   * // { id: '...', serviceName: 'OPD Consultation Fee', totalAmount: 500 }
   * ```
   */
  static async addConsultationCharge(
    tenantId: string,
    appointmentId: string,
    fee: number,
  ): Promise<BillingLineItem> {
    return withErrorHandling("addConsultationCharge", async () => {
      const invoice = await findOrCreateDraftInvoice(tenantId, appointmentId);
      const pricing = await lookupRateListPricing(
        tenantId,
        CONSULTATION_SERVICE_CODE,
      );
      const unitPrice = pricing?.basePrice ?? fee;

      return createLineItem(
        tenantId,
        invoice.id,
        invoice.lineItemCount + 1,
        CONSULTATION_SERVICE_NAME,
        CONSULTATION_SERVICE_CODE,
        unitPrice,
        DEFAULT_QUANTITY,
        UNIT_PER_SERVICE,
        pricing,
      );
    });
  }

  /**
   * Generates billing line items for investigation orders
   *
   * Looks up pricing from RateListItem by test code or name for each order.
   * Falls back to zero-price line items when no rate list entry is found
   * (the billing module can adjust pricing later).
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Appointment ID to bill against
   * @param orders - Array of investigation order inputs
   * @returns Array of created BillingLineItems, one per order
   * @throws {BillingBridgeError} If appointment not found or database fails
   *
   * @example
   * ```typescript
   * const items = await BillingBridge.addInvestigationCharges('t1', 'apt_123', [
   *   { orderType: 'lab', testName: 'CBC', testCode: 'LAB-CBC' },
   *   { orderType: 'imaging', testName: 'X-Ray Chest', testCode: 'IMG-XRAY-CHEST' },
   * ])
   * ```
   */
  static async addInvestigationCharges(
    tenantId: string,
    appointmentId: string,
    orders: OrderInput[],
  ): Promise<BillingLineItem[]> {
    return withErrorHandling("addInvestigationCharges", async () => {
      if (orders.length === 0) return [];

      const invoice = await findOrCreateDraftInvoice(tenantId, appointmentId);
      const results: BillingLineItem[] = [];
      let nextItemNumber = invoice.lineItemCount + 1;

      for (const order of orders) {
        const pricing = await resolveOrderPricing(tenantId, order);
        const unitPrice = pricing?.basePrice ?? 0;

        const lineItem = await createLineItem(
          tenantId,
          invoice.id,
          nextItemNumber,
          order.testName,
          order.testCode ?? null,
          unitPrice,
          DEFAULT_QUANTITY,
          pricing?.unit ?? UNIT_PER_SERVICE,
          pricing,
        );

        results.push(lineItem);
        nextItemNumber += 1;
      }

      return results;
    });
  }

  /**
   * Generates billing line items for prescribed medications
   *
   * Fetches prescription records by ID, looks up pricing from RateListItem
   * by medication name, and creates line items with prescribed quantities.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Appointment ID to bill against
   * @param prescriptionIds - Array of Prescription record IDs
   * @returns Array of created BillingLineItems, one per prescription
   * @throws {BillingBridgeError} If appointment not found or database fails
   *
   * @example
   * ```typescript
   * const items = await BillingBridge.addPrescriptionCharges('t1', 'apt_123', [
   *   'rx_001', 'rx_002',
   * ])
   * ```
   */
  static async addPrescriptionCharges(
    tenantId: string,
    appointmentId: string,
    prescriptionIds: string[],
  ): Promise<BillingLineItem[]> {
    return withErrorHandling("addPrescriptionCharges", async () => {
      if (prescriptionIds.length === 0) return [];

      const prescriptions = await fetchPrescriptions(tenantId, prescriptionIds);
      const invoice = await findOrCreateDraftInvoice(tenantId, appointmentId);
      const results: BillingLineItem[] = [];
      let nextItemNumber = invoice.lineItemCount + 1;

      for (const rx of prescriptions) {
        const pricing = await resolvePrescriptionPricing(tenantId, rx);
        const unitPrice = pricing?.basePrice ?? 0;

        const lineItem = await createLineItem(
          tenantId,
          invoice.id,
          nextItemNumber,
          rx.medicationName,
          null,
          unitPrice,
          rx.quantity,
          rx.quantityUnit,
          pricing,
        );

        results.push(lineItem);
        nextItemNumber += 1;
      }

      return results;
    });
  }

  /**
   * Carries forward unbilled OPD charges to IPD billing context
   *
   * Updates the existing OPD DRAFT invoice's referenceId to point to
   * the admission ID and changes the invoice type to IPD, effectively
   * transferring all OPD line items to the IPD billing context.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - OPD appointment ID with existing charges
   * @param admissionId - IPD admission ID to carry charges to
   * @throws {BillingBridgeError} If database operation fails
   *
   * @example
   * ```typescript
   * await BillingBridge.carryForwardToIpd('t1', 'apt_123', 'adm_456')
   * ```
   */
  static async carryForwardToIpd(
    tenantId: string,
    appointmentId: string,
    admissionId: string,
  ): Promise<void> {
    return withErrorHandling("carryForwardToIpd", async () => {
      const { db } = await getHospitalTenantContext(tenantId);

      const invoice = await db.invoice.findFirst({
        where: {
          tenantId,
          referenceId: appointmentId,
          status: INVOICE_STATUS_DRAFT,
        },
        select: { id: true },
      });

      if (!invoice) return;

      await db.invoice.update({
        where: { id: invoice.id },
        data: {
          referenceId: admissionId,
          invoiceType: INVOICE_TYPE_IPD,
        },
      });
    });
  }
}
