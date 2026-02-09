/**
 * Billing Bridge Pricing
 * Location: apps/hospital/services/opd/shared/billing-bridge.pricing.ts
 *
 * Pricing lookup and resolution helpers for the Billing Bridge.
 * Queries the RateListItem model for service pricing and resolves
 * pricing for investigation orders and prescriptions.
 *
 * All queries enforce tenant isolation via tenantId filtering.
 *
 * @module BillingBridgePricing
 */

import { getHospitalTenantContext } from "@healthai/database";

import type {
  OrderInput,
  PrescriptionForBilling,
  RateListPricing,
} from "./billing-bridge.types";

// =============================================================================
// RATE LIST SELECT — shared Prisma select shape
// =============================================================================

/** Prisma select fields for RateListItem pricing queries */
const RATE_LIST_PRICING_SELECT = {
  basePrice: true,
  unit: true,
  quantity: true,
  isTaxable: true,
  gstRate: true,
  hsnCode: true,
  categoryId: true,
} as const;

// =============================================================================
// PRICING LOOKUP
// =============================================================================

/**
 * Looks up pricing from the RateListItem model by service code
 *
 * Returns null if no matching rate list item is found (best-effort approach).
 *
 * @param tenantId - Tenant identifier for isolation
 * @param serviceCode - Service code to look up
 * @returns RateListPricing or null if not found
 *
 * @example
 * ```typescript
 * const pricing = await lookupRateListPricing('t1', 'LAB-CBC')
 * // { basePrice: 350, unit: 'per_service', isTaxable: true, gstRate: 5, ... }
 * ```
 */
export async function lookupRateListPricing(
  tenantId: string,
  serviceCode: string,
): Promise<RateListPricing | null> {
  const { db } = await getHospitalTenantContext(tenantId);

  const item = await db.rateListItem.findFirst({
    where: { tenantId, serviceCode, isActive: true },
    orderBy: { createdAt: "desc" },
    select: RATE_LIST_PRICING_SELECT,
  });

  return item;
}

/**
 * Looks up pricing by service name when service code is not available
 *
 * Falls back to name-based search for medications and services without codes.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param serviceName - Service name to search for
 * @returns RateListPricing or null if not found
 *
 * @example
 * ```typescript
 * const pricing = await lookupRateListByName('t1', 'Paracetamol 500mg')
 * ```
 */
export async function lookupRateListByName(
  tenantId: string,
  serviceName: string,
): Promise<RateListPricing | null> {
  const { db } = await getHospitalTenantContext(tenantId);

  const item = await db.rateListItem.findFirst({
    where: {
      tenantId,
      isActive: true,
      serviceName: { equals: serviceName, mode: "insensitive" },
    },
    orderBy: { createdAt: "desc" },
    select: RATE_LIST_PRICING_SELECT,
  });

  return item;
}

// =============================================================================
// PRICING RESOLUTION
// =============================================================================

/**
 * Resolves pricing for an investigation order from the rate list
 *
 * Tries lookup by testCode first, then falls back to testName.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param order - Investigation order input
 * @returns RateListPricing or null if not found
 *
 * @example
 * ```typescript
 * const pricing = await resolveOrderPricing('t1', { testName: 'CBC', testCode: 'LAB-CBC' })
 * ```
 */
export async function resolveOrderPricing(
  tenantId: string,
  order: OrderInput,
): Promise<RateListPricing | null> {
  if (order.testCode) {
    const byCode = await lookupRateListPricing(tenantId, order.testCode);
    if (byCode) return byCode;
  }
  return lookupRateListByName(tenantId, order.testName);
}

/**
 * Resolves pricing for a prescription from the rate list
 *
 * Tries lookup by generic name first, then falls back to medication name.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param rx - Prescription record for billing
 * @returns RateListPricing or null if not found
 *
 * @example
 * ```typescript
 * const pricing = await resolvePrescriptionPricing('t1', {
 *   id: 'rx_1', medicationName: 'Amoxicillin', genericName: 'Amoxicillin', quantity: 10, quantityUnit: 'tablets'
 * })
 * ```
 */
export async function resolvePrescriptionPricing(
  tenantId: string,
  rx: PrescriptionForBilling,
): Promise<RateListPricing | null> {
  if (rx.genericName) {
    const byGeneric = await lookupRateListByName(tenantId, rx.genericName);
    if (byGeneric) return byGeneric;
  }
  return lookupRateListByName(tenantId, rx.medicationName);
}

/**
 * Fetches prescription records by IDs for billing charge generation
 *
 * @param tenantId - Tenant identifier for isolation
 * @param prescriptionIds - Array of Prescription record IDs
 * @returns Array of PrescriptionForBilling records
 *
 * @example
 * ```typescript
 * const prescriptions = await fetchPrescriptions('t1', ['rx_001', 'rx_002'])
 * ```
 */
export async function fetchPrescriptions(
  tenantId: string,
  prescriptionIds: string[],
): Promise<PrescriptionForBilling[]> {
  const { db } = await getHospitalTenantContext(tenantId);

  const records = await db.prescription.findMany({
    where: { tenantId, id: { in: prescriptionIds } },
    select: {
      id: true,
      medicationName: true,
      genericName: true,
      quantity: true,
      quantityUnit: true,
    },
  });

  return records;
}
