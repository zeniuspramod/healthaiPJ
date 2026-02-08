/**
 * Analytics Contract
 *
 * Zod schemas, TypeScript types, and validation helpers for the OPD Analytics
 * domain. Provides aggregate metrics for hospital administrators including
 * patient volume, wait times, provider utilization, department distribution,
 * and revenue breakdowns for a selected date range.
 *
 * @module AnalyticsContract
 */

import { z } from "zod";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Default date range span in days when no range is specified */
export const DEFAULT_DATE_RANGE_DAYS = 30;

/** Maximum date range span in days to prevent excessive queries */
export const MAX_DATE_RANGE_DAYS = 365;

/** Minimum percentage value for utilization metrics */
export const MIN_UTILIZATION_PERCENT = 0;

/** Maximum percentage value for utilization metrics */
export const MAX_UTILIZATION_PERCENT = 100;

// =============================================================================
// REQUEST SCHEMAS
// =============================================================================

/**
 * Analytics query parameters schema
 *
 * Filters analytics data by date range with optional department and provider
 * scoping. Both fromDate and toDate are required to define the reporting period.
 *
 * @schema
 *
 * @example
 * ```typescript
 * const query = validateQueryAnalytics({
 *   fromDate: '2026-01-01',
 *   toDate: '2026-01-31',
 *   departmentId: 'dept_123',
 * })
 * ```
 */
export const queryAnalyticsSchema = z.object({
  fromDate: z.coerce.date(),
  toDate: z.coerce.date(),
  departmentId: z.string().optional(),
  providerId: z.string().optional(),
});

/** Inferred type for analytics query parameters */
export type QueryAnalytics = z.infer<typeof queryAnalyticsSchema>;

// =============================================================================
// RESPONSE SCHEMAS
// =============================================================================

/**
 * Summary metrics sub-schema — aggregate counts and averages
 *
 * @schema
 */
export const analyticsSummarySchema = z.object({
  totalPatients: z.number(),
  avgWaitMinutes: z.number().nullable(),
  avgConsultationMinutes: z.number().nullable(),
});

/** Inferred type for analytics summary */
export type AnalyticsSummary = z.infer<typeof analyticsSummarySchema>;

/**
 * Department distribution item sub-schema — patient count per department
 *
 * @schema
 */
export const departmentDistributionItemSchema = z.object({
  departmentId: z.string(),
  departmentName: z.string(),
  patientCount: z.number(),
});

/** Inferred type for department distribution item */
export type DepartmentDistributionItem = z.infer<
  typeof departmentDistributionItemSchema
>;

/**
 * Provider utilization item sub-schema — workload and efficiency per provider
 *
 * @schema
 */
export const providerUtilizationItemSchema = z.object({
  providerId: z.string(),
  providerName: z.string(),
  patientCount: z.number(),
  avgConsultationMinutes: z.number().nullable(),
  utilizationPercent: z.number().nullable(),
});

/** Inferred type for provider utilization item */
export type ProviderUtilizationItem = z.infer<
  typeof providerUtilizationItemSchema
>;

/**
 * Daily volume item sub-schema — patient count for a single day
 *
 * @schema
 */
export const dailyVolumeItemSchema = z.object({
  date: z.coerce.date(),
  count: z.number(),
});

/** Inferred type for daily volume item */
export type DailyVolumeItem = z.infer<typeof dailyVolumeItemSchema>;

/**
 * Wait time statistics sub-schema — average, median, and 95th percentile
 *
 * @schema
 */
export const waitTimeStatsSchema = z.object({
  average: z.number().nullable(),
  median: z.number().nullable(),
  p95: z.number().nullable(),
});

/** Inferred type for wait time statistics */
export type WaitTimeStats = z.infer<typeof waitTimeStatsSchema>;

/**
 * Revenue by department item sub-schema
 *
 * @schema
 */
export const revenueByDepartmentItemSchema = z.object({
  departmentId: z.string(),
  amount: z.number(),
});

/** Inferred type for revenue by department item */
export type RevenueByDepartmentItem = z.infer<
  typeof revenueByDepartmentItemSchema
>;

/**
 * Revenue by consultation type item sub-schema
 *
 * @schema
 */
export const revenueByConsultationTypeItemSchema = z.object({
  type: z.string(),
  amount: z.number(),
});

/** Inferred type for revenue by consultation type item */
export type RevenueByConsultationTypeItem = z.infer<
  typeof revenueByConsultationTypeItemSchema
>;

/**
 * Revenue breakdown sub-schema — total and grouped by department/type
 *
 * @schema
 */
export const revenueSchema = z.object({
  total: z.number(),
  byDepartment: z.array(revenueByDepartmentItemSchema),
  byConsultationType: z.array(revenueByConsultationTypeItemSchema),
});

/** Inferred type for revenue breakdown */
export type Revenue = z.infer<typeof revenueSchema>;

/**
 * Full analytics response schema
 *
 * Assembles all analytics sub-sections: summary metrics, department
 * distribution, provider utilization, daily volume trends, wait time
 * statistics, and revenue breakdowns for the queried date range.
 *
 * @schema
 *
 * @example
 * ```typescript
 * const response: AnalyticsResponse = {
 *   summary: { totalPatients: 150, avgWaitMinutes: 12.5, avgConsultationMinutes: 18.3 },
 *   departmentDistribution: [{ departmentId: 'dept_1', departmentName: 'General Medicine', patientCount: 80 }],
 *   providerUtilization: [{ providerId: 'doc_1', providerName: 'Dr. Sharma', patientCount: 45, avgConsultationMinutes: 15.2, utilizationPercent: 72.5 }],
 *   dailyVolume: [{ date: new Date('2026-01-01'), count: 25 }],
 *   waitTimeStats: { average: 12.5, median: 10.0, p95: 28.0 },
 *   revenue: { total: 75000, byDepartment: [{ departmentId: 'dept_1', amount: 50000 }], byConsultationType: [{ type: 'opd', amount: 60000 }] },
 * }
 * ```
 */
export const analyticsResponseSchema = z.object({
  summary: analyticsSummarySchema,
  departmentDistribution: z.array(departmentDistributionItemSchema),
  providerUtilization: z.array(providerUtilizationItemSchema),
  dailyVolume: z.array(dailyVolumeItemSchema),
  waitTimeStats: waitTimeStatsSchema,
  revenue: revenueSchema,
});

/** Inferred type for full analytics response */
export type AnalyticsResponse = z.infer<typeof analyticsResponseSchema>;

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

/**
 * Validates analytics query input against the schema
 *
 * @param data - Raw input to validate
 * @returns Parsed and validated analytics query parameters
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const query = validateQueryAnalytics({
 *   fromDate: '2026-01-01',
 *   toDate: '2026-01-31',
 * })
 * ```
 */
export function validateQueryAnalytics(data: unknown): QueryAnalytics {
  return queryAnalyticsSchema.parse(data);
}

/**
 * Validates analytics response data against the schema
 *
 * @param data - Raw response data to validate
 * @returns Parsed and validated analytics response
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const response = validateAnalyticsResponse(rawData)
 * ```
 */
export function validateAnalyticsResponse(data: unknown): AnalyticsResponse {
  return analyticsResponseSchema.parse(data);
}
