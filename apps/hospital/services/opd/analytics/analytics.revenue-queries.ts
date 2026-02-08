/**
 * Analytics Revenue Queries
 *
 * Extracted revenue aggregation queries for the OPD Analytics domain.
 * Handles revenue breakdowns by department and consultation type
 * from Invoice and Appointment records.
 *
 * @module AnalyticsRevenueQueries
 */

import { getHospitalTenantContext } from "@healthai/database";

import type {
  QueryAnalytics,
  RevenueByDepartmentItem,
  RevenueByConsultationTypeItem,
} from "./analytics.contract";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Appointment status indicating a completed visit */
const STATUS_COMPLETED = "COMPLETED";

/** Invoice type for OPD consultations */
const INVOICE_TYPE_OPD = "opd";

/** Invoice type for consultations */
const INVOICE_TYPE_CONSULTATION = "consultation";

// =============================================================================
// TYPES
// =============================================================================

/** Base date-range filter applied to all analytics queries */
interface DateRangeFilter {
  tenantId: string;
  appointmentDate: { gte: Date; lte: Date };
  departmentId?: string;
  providerId?: string;
}

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

/**
 * Builds a Prisma where clause for appointment queries within a date range.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param query - Analytics query with date range and optional filters
 * @returns Prisma-compatible where clause object
 */
function buildAppointmentWhere(
  tenantId: string,
  query: QueryAnalytics,
): DateRangeFilter {
  const where: DateRangeFilter = {
    tenantId,
    appointmentDate: { gte: query.fromDate, lte: query.toDate },
  };
  if (query.departmentId) where.departmentId = query.departmentId;
  if (query.providerId) where.providerId = query.providerId;
  return where;
}

// =============================================================================
// REVENUE QUERY FUNCTIONS
// =============================================================================

/**
 * Aggregates revenue from completed OPD invoices grouped by department.
 * Queries Invoice records with invoiceType "opd" or "consultation",
 * cross-referenced with completed appointments in the date range.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param query - Date range and optional filters
 * @returns Array of revenue items per department
 *
 * @example
 * ```typescript
 * const rev = await revenueByDepartment('t1', {
 *   fromDate: new Date('2026-01-01'),
 *   toDate: new Date('2026-01-31'),
 * })
 * ```
 */
export async function revenueByDepartment(
  tenantId: string,
  query: QueryAnalytics,
): Promise<RevenueByDepartmentItem[]> {
  const { db } = await getHospitalTenantContext(tenantId);
  const where = buildAppointmentWhere(tenantId, query);

  const appointments = (await db.appointment.findMany({
    where: { ...where, status: STATUS_COMPLETED, invoiceId: { not: null } },
    select: { departmentId: true, invoiceId: true },
  })) as { departmentId: string | null; invoiceId: string | null }[];

  const invoiceIds = appointments
    .map((a) => a.invoiceId)
    .filter(Boolean) as string[];

  if (invoiceIds.length === 0) return [];

  const invoices = (await db.invoice.findMany({
    where: {
      tenantId,
      id: { in: invoiceIds },
      invoiceType: { in: [INVOICE_TYPE_OPD, INVOICE_TYPE_CONSULTATION] },
      isCancelled: false,
    },
    select: { id: true, totalAmount: true },
  })) as { id: string; totalAmount: number }[];

  const invoiceAmountMap = new Map(
    invoices.map((inv) => [inv.id, inv.totalAmount]),
  );

  return aggregateByDepartment(appointments, invoiceAmountMap);
}

/**
 * Aggregates revenue from completed OPD appointments grouped by consultation type.
 * Uses Prisma groupBy with _sum on consultationFee.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param query - Date range and optional filters
 * @returns Array of revenue items per consultation type
 *
 * @example
 * ```typescript
 * const rev = await revenueByType('t1', {
 *   fromDate: new Date('2026-01-01'),
 *   toDate: new Date('2026-01-31'),
 * })
 * ```
 */
export async function revenueByType(
  tenantId: string,
  query: QueryAnalytics,
): Promise<RevenueByConsultationTypeItem[]> {
  const { db } = await getHospitalTenantContext(tenantId);
  const where = buildAppointmentWhere(tenantId, query);

  const groups = await db.appointment.groupBy({
    by: ["consultationType"],
    where: { ...where, status: STATUS_COMPLETED },
    _sum: { consultationFee: true },
  });

  return groups
    .filter(
      (g: { _sum: { consultationFee: number | null } }) =>
        g._sum.consultationFee !== null,
    )
    .map(
      (g: {
        consultationType: string;
        _sum: { consultationFee: number | null };
      }) => ({
        type: g.consultationType,
        amount: Math.round((g._sum.consultationFee ?? 0) * 100) / 100,
      }),
    );
}

// =============================================================================
// PRIVATE HELPERS
// =============================================================================

/**
 * Sums invoice amounts per department from appointment-invoice pairs.
 *
 * @param appointments - Appointments with departmentId and invoiceId
 * @param invoiceAmountMap - Map of invoiceId to totalAmount
 * @returns Array of revenue items per department
 */
function aggregateByDepartment(
  appointments: { departmentId: string | null; invoiceId: string | null }[],
  invoiceAmountMap: Map<string, number>,
): RevenueByDepartmentItem[] {
  const deptTotals = new Map<string, number>();

  appointments.forEach((appt) => {
    if (!appt.departmentId || !appt.invoiceId) return;
    const amount = invoiceAmountMap.get(appt.invoiceId) ?? 0;
    deptTotals.set(
      appt.departmentId,
      (deptTotals.get(appt.departmentId) ?? 0) + amount,
    );
  });

  return Array.from(deptTotals.entries()).map(([departmentId, amount]) => ({
    departmentId,
    amount: Math.round(amount * 100) / 100,
  }));
}
