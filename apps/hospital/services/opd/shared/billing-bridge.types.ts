/**
 * Billing Bridge Types
 * Location: apps/hospital/services/opd/shared/billing-bridge.types.ts
 *
 * TypeScript interfaces for the Billing Bridge shared utility.
 * Defines the BillingLineItem response type and input types for
 * investigation/prescription charge generation.
 *
 * @module BillingBridgeTypes
 */

// =============================================================================
// RESPONSE TYPES
// =============================================================================

/**
 * Billing line item returned by all BillingBridge charge methods
 *
 * Represents a single InvoiceLineItem record created in the billing system.
 * Contains pricing, tax, and service identification fields.
 */
export interface BillingLineItem {
  /** InvoiceLineItem record ID */
  id: string;
  /** Tenant identifier */
  tenantId: string;
  /** Parent Invoice ID */
  invoiceId: string;
  /** Sequential line item number within the invoice */
  itemNumber: number;
  /** Display name of the service or medication */
  serviceName: string;
  /** Service code for billing reference */
  serviceCode: string | null;
  /** Quantity of units */
  quantity: number;
  /** Unit type (e.g., "per_service", "per_unit") */
  unit: string;
  /** Price per unit */
  unitPrice: number;
  /** Base amount before discount (quantity × unitPrice) */
  baseAmount: number;
  /** Net amount after discount */
  netAmount: number;
  /** Whether the item is taxable */
  isTaxable: boolean;
  /** HSN code for GST */
  hsnCode: string | null;
  /** GST rate percentage */
  gstRate: number;
  /** Total GST amount */
  totalGST: number;
  /** Final total amount (netAmount + totalGST) */
  totalAmount: number;
}

// =============================================================================
// INPUT TYPES
// =============================================================================

/**
 * Investigation order input for billing charge generation
 *
 * Minimal order shape consumed by addInvestigationCharges.
 * Matches the structured order data stored in ConsultationNote.investigationsOrdered.
 */
export interface OrderInput {
  /** Type of investigation order */
  orderType: "lab" | "imaging" | "procedure";
  /** Name of the test or investigation */
  testName: string;
  /** Service code for rate list lookup */
  testCode?: string;
  /** Category for grouping */
  category?: string;
  /** Clinical indication for the order */
  clinicalIndication?: string;
  /** Urgency level */
  urgency?: "routine" | "urgent" | "stat";
}

/**
 * Rate list item pricing data retrieved from the RateListItem model
 *
 * Contains the pricing and tax fields needed to create an InvoiceLineItem.
 */
export interface RateListPricing {
  /** Base price for the service */
  basePrice: number;
  /** Unit type */
  unit: string;
  /** Default quantity */
  quantity: number;
  /** Whether the item is taxable */
  isTaxable: boolean;
  /** GST rate percentage */
  gstRate: number;
  /** HSN code for GST */
  hsnCode: string | null;
  /** Service category ID */
  categoryId: string | null;
}

/**
 * Prescription record fields needed for billing charge generation
 *
 * Minimal shape of a Prescription record used by addPrescriptionCharges.
 */
export interface PrescriptionForBilling {
  /** Prescription record ID */
  id: string;
  /** Medication name for the line item */
  medicationName: string;
  /** Generic name for rate list lookup */
  genericName: string | null;
  /** Quantity prescribed */
  quantity: number;
  /** Quantity unit (tablets, capsules, ml, etc.) */
  quantityUnit: string;
}
