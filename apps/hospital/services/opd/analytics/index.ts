/**
 * Analytics Module — Barrel export for OPD analytics domain.
 *
 * Re-exports the service, repository, contract types, and helper utilities
 * for use by API routes and other consumers.
 *
 * @module Analytics
 */

export { AnalyticsService } from "./analytics.service";
export { AnalyticsRepository } from "./analytics.repository";
export {
  queryAnalyticsSchema,
  analyticsResponseSchema,
  validateQueryAnalytics,
  validateAnalyticsResponse,
} from "./analytics.contract";
export type {
  QueryAnalytics,
  AnalyticsResponse,
  AnalyticsSummary,
  WaitTimeStats,
  Revenue,
  ProviderUtilizationItem,
  DepartmentDistributionItem,
  DailyVolumeItem,
  RevenueByDepartmentItem,
  RevenueByConsultationTypeItem,
} from "./analytics.contract";
