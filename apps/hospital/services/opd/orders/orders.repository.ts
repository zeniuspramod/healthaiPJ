/**
 * Orders Repository
 * Location: apps/hospital/services/opd/orders/orders.repository.ts
 *
 * Data access layer for the OPD Investigation Orders domain.
 * Investigation orders are stored as structured JSON in
 * ConsultationNote.investigationsOrdered (String? @db.Text).
 * CRUD only — no business logic. Tenant isolation enforced on all queries.
 *
 * @module OrdersRepository
 */

import { randomUUID } from "crypto";

import { getHospitalTenantContext } from "@healthai/database";

import type {
  DuplicateEntry,
  OrderItem,
  OrderResponse,
} from "./orders.contract";
import { DUPLICATE_CHECK_WINDOW_HOURS } from "./orders.contract";
import {
  isOpdOrderError,
  orderConsultationNotFoundError,
  orderDatabaseError,
} from "./orders.errors";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Default order status when first created */
const INITIAL_ORDER_STATUS = "ordered" as const;

/** Milliseconds in one hour — used for duplicate window calculation */
const MS_PER_HOUR = 3_600_000;

// =============================================================================
// TYPES — Raw Prisma record shapes
// =============================================================================

/** Nullable string shorthand for clinical text fields */
type NS = string | null;

/** Raw ConsultationNote record with only the fields we need */
interface NoteRecord {
  id: string;
  appointmentId: string;
  patientId: string;
  investigationsOrdered: NS;
}

/** Shape of a single order entry stored in the JSON array */
interface StoredOrder {
  orderId: string;
  orderType: string;
  testName: string;
  testCode: string | null;
  category: string;
  clinicalIndication: string | null;
  urgency: string;
  bodyRegion: string | null;
  specialInstructions: string | null;
  status: string;
  orderedAt: string;
  orderedBy: string;
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Parses the investigationsOrdered JSON string into an array of StoredOrder
 *
 * @param raw - Raw JSON string from ConsultationNote.investigationsOrdered
 * @returns Parsed array of stored orders, or empty array if null/invalid
 */
function parseOrdersJson(raw: NS): StoredOrder[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredOrder[]) : [];
  } catch {
    return [];
  }
}

/**
 * Maps a StoredOrder JSON entry to the contract OrderResponse
 *
 * @param s - Stored order entry from JSON
 * @returns Mapped OrderResponse with parsed date
 */
function toOrderResponse(s: StoredOrder): OrderResponse {
  return {
    orderId: s.orderId,
    orderType: s.orderType as OrderResponse["orderType"],
    testName: s.testName,
    testCode: s.testCode,
    category: s.category as OrderResponse["category"],
    clinicalIndication: s.clinicalIndication,
    urgency: s.urgency as OrderResponse["urgency"],
    bodyRegion: s.bodyRegion,
    specialInstructions: s.specialInstructions,
    status: s.status as OrderResponse["status"],
    orderedAt: new Date(s.orderedAt),
    orderedBy: s.orderedBy,
  };
}

/**
 * Converts an OrderItem request into a StoredOrder JSON entry
 *
 * @param item - Order item from the create request
 * @param providerId - ID of the provider placing the order
 * @returns StoredOrder ready for JSON serialization
 */
function toStoredOrder(item: OrderItem, providerId: string): StoredOrder {
  return {
    orderId: randomUUID(),
    orderType: item.orderType,
    testName: item.testName,
    testCode: item.testCode ?? null,
    category: item.category,
    clinicalIndication: item.clinicalIndication ?? null,
    urgency: item.urgency,
    bodyRegion: item.bodyRegion ?? null,
    specialInstructions: item.specialInstructions ?? null,
    status: INITIAL_ORDER_STATUS,
    orderedAt: new Date().toISOString(),
    orderedBy: providerId,
  };
}

/**
 * Wraps a repository operation with domain error handling
 *
 * @param operation - Name of the operation for error context
 * @param fn - Async function to execute
 * @returns Result of the function
 * @throws {OpdOrderError} Re-throws domain errors, wraps others as SYS_DATABASE_ERROR
 */
async function withErrorHandling<T>(
  operation: string,
  fn: () => Promise<T>,
): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (isOpdOrderError(error)) throw error;
    throw orderDatabaseError(operation);
  }
}

// =============================================================================
// REPOSITORY
// =============================================================================

/**
 * Orders Repository — Data access for OPD investigation order operations
 *
 * Investigation orders are stored as structured JSON in
 * ConsultationNote.investigationsOrdered. This repository reads, appends,
 * and queries that JSON field. All queries enforce tenant isolation.
 *
 * @class OrdersRepository
 */
export class OrdersRepository {
  /**
   * Creates investigation orders by appending to the ConsultationNote JSON field.
   *
   * Reads existing investigationsOrdered JSON, appends new orders with
   * generated IDs and timestamps, writes back as JSON string.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Appointment whose ConsultationNote receives the orders
   * @param items - Array of order items to create
   * @param providerId - ID of the provider placing the orders
   * @returns Array of created OrderResponse records
   * @throws {OpdOrderError} NF_CONSULTATION_NOT_FOUND if no note exists
   * @throws {OpdOrderError} SYS_DATABASE_ERROR if database operation fails
   *
   * @example
   * ```typescript
   * const orders = await OrdersRepository.createOrders(
   *   'tenant_1', 'apt_123',
   *   [{ orderType: 'lab', testName: 'CBC', category: 'common_labs', urgency: 'routine' }],
   *   'provider_456'
   * )
   * ```
   */
  static async createOrders(
    tenantId: string,
    appointmentId: string,
    items: OrderItem[],
    providerId: string,
  ): Promise<OrderResponse[]> {
    return withErrorHandling("createOrders", async () => {
      const { db } = await getHospitalTenantContext(tenantId);

      const note = (await db.consultationNote.findFirst({
        where: { tenantId, appointmentId },
        select: { id: true, investigationsOrdered: true },
        orderBy: { createdAt: "desc" },
      })) as unknown as Pick<NoteRecord, "id" | "investigationsOrdered"> | null;

      if (!note) throw orderConsultationNotFoundError(appointmentId);

      const existing = parseOrdersJson(note.investigationsOrdered);
      const newOrders = items.map((item) => toStoredOrder(item, providerId));
      const merged = [...existing, ...newOrders];

      await db.consultationNote.update({
        where: { id: note.id },
        data: { investigationsOrdered: JSON.stringify(merged) },
      });

      return newOrders.map(toOrderResponse);
    });
  }

  /**
   * Finds all investigation orders for an appointment
   *
   * Reads ConsultationNote.investigationsOrdered JSON and parses into
   * OrderResponse array. Returns empty array if no note or no orders exist.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Appointment ID to find orders for
   * @returns Array of OrderResponse records, or empty array
   * @throws {OpdOrderError} SYS_DATABASE_ERROR if database operation fails
   *
   * @example
   * ```typescript
   * const orders = await OrdersRepository.findByAppointment('tenant_1', 'apt_123')
   * ```
   */
  static async findByAppointment(
    tenantId: string,
    appointmentId: string,
  ): Promise<OrderResponse[]> {
    return withErrorHandling("findByAppointment", async () => {
      const { db } = await getHospitalTenantContext(tenantId);

      const note = (await db.consultationNote.findFirst({
        where: { tenantId, appointmentId },
        select: { investigationsOrdered: true },
        orderBy: { createdAt: "desc" },
      })) as unknown as Pick<NoteRecord, "investigationsOrdered"> | null;

      if (!note) return [];
      return parseOrdersJson(note.investigationsOrdered).map(toOrderResponse);
    });
  }

  /**
   * Finds recent orders for a patient within the duplicate detection window
   *
   * Queries all ConsultationNotes for the patient created within the last
   * DUPLICATE_CHECK_WINDOW_HOURS, parses their investigationsOrdered JSON,
   * and returns matching DuplicateEntry records for the requested test names.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient ID to check for recent orders
   * @param testNames - Array of test names to check for duplicates
   * @returns Array of DuplicateEntry records for matching recent orders
   * @throws {OpdOrderError} SYS_DATABASE_ERROR if database operation fails
   *
   * @example
   * ```typescript
   * const dupes = await OrdersRepository.findRecentOrders(
   *   'tenant_1', 'pat_789', ['CBC', 'X-Ray Chest']
   * )
   * ```
   */
  static async findRecentOrders(
    tenantId: string,
    patientId: string,
    testNames: string[],
  ): Promise<DuplicateEntry[]> {
    return withErrorHandling("findRecentOrders", async () => {
      if (testNames.length === 0) return [];

      const { db } = await getHospitalTenantContext(tenantId);
      const windowStart = new Date(
        Date.now() - DUPLICATE_CHECK_WINDOW_HOURS * MS_PER_HOUR,
      );

      const notes = (await db.consultationNote.findMany({
        where: {
          tenantId,
          patientId,
          createdAt: { gte: windowStart },
          investigationsOrdered: { not: null },
        },
        select: { investigationsOrdered: true },
        orderBy: { createdAt: "desc" },
      })) as unknown as Pick<NoteRecord, "investigationsOrdered">[];

      const lowerNames = new Set(testNames.map((n) => n.toLowerCase()));

      return notes.flatMap((note) =>
        parseOrdersJson(note.investigationsOrdered)
          .filter((o) => lowerNames.has(o.testName.toLowerCase()))
          .map(toDuplicateEntry),
      );
    });
  }
}

// =============================================================================
// DUPLICATE ENTRY MAPPER (placed after class to keep class body focused)
// =============================================================================

/**
 * Maps a StoredOrder to a DuplicateEntry for duplicate detection results
 *
 * @param s - Stored order entry from JSON
 * @returns DuplicateEntry with parsed date
 */
function toDuplicateEntry(s: StoredOrder): DuplicateEntry {
  return {
    testName: s.testName,
    existingOrderId: s.orderId,
    orderedAt: new Date(s.orderedAt),
    orderedBy: s.orderedBy,
  };
}
