/**
 * Orders Service
 * Location: apps/hospital/services/opd/orders/orders.service.ts
 *
 * Business logic for OPD investigation order operations including order
 * creation with duplicate detection, billing integration via BillingBridge,
 * and order retrieval by appointment.
 *
 * Investigation orders are stored as structured JSON in
 * ConsultationNote.investigationsOrdered. The Billing Bridge creates
 * InvoiceLineItem records with pricing from RateListItem for each order.
 *
 * @module OrdersService
 */

import type {
  CreateOrder,
  DuplicateCheckResult,
  OrderResponse,
} from "./orders.contract";
import { OrdersRepository } from "./orders.repository";

// =============================================================================
// SERVICE
// =============================================================================

/**
 * Orders Service — Business logic for OPD investigation order operations
 *
 * Manages investigation order lifecycle: creating orders with duplicate
 * detection, triggering billing via BillingBridge, and retrieving orders
 * by appointment. All operations enforce tenant isolation.
 *
 * @class OrderService
 */
export class OrderService {
  /**
   * Creates investigation orders with duplicate detection and billing
   *
   * Checks for duplicate orders (same test within 24h for same patient),
   * creates order records in ConsultationNote.investigationsOrdered JSON,
   * and triggers billing via BillingBridge (best-effort).
   *
   * @param tenantId - Tenant identifier for isolation
   * @param providerId - Provider/doctor ID placing the orders
   * @param data - Order request with orders array
   * @returns Array of created OrderResponse records
   * @throws {OpdOrderError} If consultation not found or database fails
   *
   * @example
   * ```typescript
   * const orders = await OrderService.createOrders('t1', 'doc_1', {
   *   appointmentId: 'apt_123',
   *   patientId: 'pat_456',
   *   orders: [{ orderType: 'lab', testName: 'CBC', category: 'common_labs', urgency: 'routine' }],
   * })
   * ```
   */
  static async createOrders(
    tenantId: string,
    providerId: string,
    data: CreateOrder,
  ): Promise<OrderResponse[]> {
    const records = await OrdersRepository.createOrders(
      tenantId,
      data.appointmentId,
      data.orders,
      providerId,
    );

    // Best-effort: trigger billing for investigation charges
    await triggerInvestigationBilling(tenantId, data.appointmentId, records);

    return records;
  }

  /**
   * Checks for duplicate orders within the 24h detection window
   *
   * Queries recent ConsultationNotes for the same patient to find
   * matching test names ordered within the last 24 hours.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient ID to check for recent orders
   * @param testNames - Array of test names to check for duplicates
   * @returns DuplicateCheckResult with hasDuplicates flag and details
   *
   * @example
   * ```typescript
   * const result = await OrderService.checkDuplicates('t1', 'pat_456', ['CBC', 'X-Ray Chest'])
   * // { hasDuplicates: true, duplicates: [...] }
   * ```
   */
  static async checkDuplicates(
    tenantId: string,
    patientId: string,
    testNames: string[],
  ): Promise<DuplicateCheckResult> {
    const duplicates = await OrdersRepository.findRecentOrders(
      tenantId,
      patientId,
      testNames,
    );

    return {
      hasDuplicates: duplicates.length > 0,
      duplicates,
    };
  }

  /**
   * Gets all investigation orders for an appointment
   *
   * Reads ConsultationNote.investigationsOrdered JSON and returns
   * parsed OrderResponse array. Returns empty array if no orders exist.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Appointment ID to find orders for
   * @returns Array of OrderResponse records
   *
   * @example
   * ```typescript
   * const orders = await OrderService.getOrdersByAppointment('t1', 'apt_123')
   * ```
   */
  static async getOrdersByAppointment(
    tenantId: string,
    appointmentId: string,
  ): Promise<OrderResponse[]> {
    return OrdersRepository.findByAppointment(tenantId, appointmentId);
  }
}

// =============================================================================
// PRIVATE HELPERS
// =============================================================================

/**
 * Triggers billing charges for investigation orders (best-effort)
 *
 * Converts OrderResponse records to BillingBridge OrderInput format
 * and calls addInvestigationCharges. Failures are silently caught
 * to avoid blocking order creation.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param appointmentId - Appointment ID to bill against
 * @param orders - Created order records to bill
 */
async function triggerInvestigationBilling(
  tenantId: string,
  appointmentId: string,
  orders: OrderResponse[],
): Promise<void> {
  try {
    const { BillingBridge } = await import("../shared/billing-bridge");
    const billingInputs = orders.map((o) => ({
      orderType: o.orderType,
      testName: o.testName,
      testCode: o.testCode ?? undefined,
      category: o.category,
      urgency: o.urgency,
    }));
    await BillingBridge.addInvestigationCharges(
      tenantId,
      appointmentId,
      billingInputs,
    );
  } catch {
    // Best-effort: billing failure should not block order creation
  }
}
