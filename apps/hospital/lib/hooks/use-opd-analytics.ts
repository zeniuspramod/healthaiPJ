/**
 * OPD Analytics SWR Hook
 * Location: apps/hospital/lib/hooks/use-opd-analytics.ts
 *
 * Custom hook for fetching OPD analytics data with SWR.
 * Provides a GET hook with date range and optional department/provider filters.
 *
 * @module useOpdAnalytics
 */

import useSWR, { type SWRConfiguration } from "swr";
import type {
  QueryAnalytics,
  AnalyticsResponse,
} from "@/services/opd/analytics";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Base URL for analytics API endpoint */
const ANALYTICS_API_BASE = "/api/v1/opd/analytics";

// =============================================================================
// TYPES
// =============================================================================

/** Standard API response envelope */
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
}

// =============================================================================
// FETCHERS
// =============================================================================

/**
 * Generic GET fetcher that unwraps the API response envelope
 *
 * @param url - API endpoint URL
 * @returns Unwrapped data from the response
 * @throws {Error} On non-OK response or unsuccessful result
 */
async function fetcher<T>(url: string): Promise<T> {
  const response = await fetch(url, { credentials: "include" });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const error = new Error(data.error?.message || "Fetch failed") as Error & {
      status: number;
    };
    error.status = response.status;
    throw error;
  }

  const result: ApiResponse<T> = await response.json();
  if (!result.success) {
    throw new Error(result.error?.message || "Request failed");
  }

  return result.data as T;
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Builds the analytics API URL with query parameters
 *
 * @param query - Analytics query filters (fromDate, toDate, optional departmentId/providerId)
 * @returns Full API URL with query string
 *
 * @example
 * ```typescript
 * const url = buildAnalyticsUrl({
 *   fromDate: new Date('2026-01-01'),
 *   toDate: new Date('2026-01-31'),
 * })
 * // "/api/v1/opd/analytics?fromDate=2026-01-01T00:00:00.000Z&toDate=2026-01-31T00:00:00.000Z"
 * ```
 */
function buildAnalyticsUrl(query: QueryAnalytics): string {
  const params = new URLSearchParams();

  params.set("fromDate", query.fromDate.toISOString());
  params.set("toDate", query.toDate.toISOString());

  if (query.departmentId) params.set("departmentId", query.departmentId);
  if (query.providerId) params.set("providerId", query.providerId);

  return `${ANALYTICS_API_BASE}?${params.toString()}`;
}

// =============================================================================
// HOOKS
// =============================================================================

/**
 * Fetches OPD analytics data for a given date range with optional filters
 *
 * Returns aggregate metrics including patient volume, wait times,
 * provider utilization, department distribution, daily volume trends,
 * and revenue breakdowns. Both fromDate and toDate are required.
 *
 * @param query - Analytics query with fromDate, toDate, and optional departmentId/providerId
 * @param config - Optional SWR configuration overrides
 * @returns SWR response with AnalyticsResponse data
 *
 * @example
 * ```typescript
 * const { data, isLoading, error } = useOpdAnalytics({
 *   fromDate: new Date('2026-01-01'),
 *   toDate: new Date('2026-01-31'),
 * })
 * console.log(data?.summary.totalPatients)
 * ```
 */
export function useOpdAnalytics(
  query: QueryAnalytics,
  config?: SWRConfiguration,
): ReturnType<typeof useSWR<AnalyticsResponse>> {
  const url = buildAnalyticsUrl(query);

  return useSWR<AnalyticsResponse>(url, fetcher<AnalyticsResponse>, {
    revalidateOnFocus: true,
    ...config,
  });
}
