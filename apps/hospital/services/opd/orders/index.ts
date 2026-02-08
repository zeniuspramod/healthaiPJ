/**
 * OPD Investigation Orders — Barrel Export
 * Location: apps/hospital/services/opd/orders/index.ts
 *
 * Exports client-safe code only: contracts (schemas, types, validators)
 * and errors (error class, type guard, factory functions).
 * Repository and service are server-only and must NOT be re-exported here.
 *
 * @module OpdOrders
 */

// Contracts — schemas, types, validators
export {
  createOrderSchema,
  orderItemSchema,
  orderResponseSchema,
  duplicateCheckResultSchema,
  duplicateEntrySchema,
  validateCreateOrder,
  ORDER_TYPES,
  ORDER_CATEGORIES,
  ORDER_URGENCIES,
  ORDER_STATUSES,
  MAX_ORDERS_PER_BATCH,
  DUPLICATE_CHECK_WINDOW_HOURS,
} from "./orders.contract";

export type {
  CreateOrder,
  OrderItem,
  OrderResponse,
  DuplicateCheckResult,
  DuplicateEntry,
} from "./orders.contract";

// Errors — error class, type guard, factory functions
export {
  OpdOrderError,
  OpdOrderErrorCodes,
  OpdOrderErrorMessages,
  isOpdOrderError,
  orderAppointmentNotFoundError,
  orderConsultationNotFoundError,
  duplicateOrderError,
  orderLimitExceededError,
  orderDatabaseError,
} from "./orders.errors";

export type { OpdOrderErrorCode } from "./orders.errors";
