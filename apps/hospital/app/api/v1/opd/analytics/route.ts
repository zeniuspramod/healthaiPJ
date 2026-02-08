/**
 * OPD Analytics API Route
 * Location: apps/hospital/app/api/v1/opd/analytics/route.ts
 *
 * GET — Returns aggregate OPD performance metrics for a date range,
 * including patient volume, wait times, provider utilization,
 * department distribution, and revenue breakdowns.
 *
 * @route GET /api/v1/opd/analytics
 * @access Requires authentication
 *
 * Requirements: 11.1, 11.2, 11.3
 */

import { type NextRequest } from "next/server";
import { queryAnalyticsSchema } from "@/services/opd/analytics/analytics.contract";
import { AnalyticsService } from "@/services/opd/analytics/analytics.service";
import { verifyAuth, successResponse, handleApiError } from "@/lib/api-helpers";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Log prefix for analytics API errors */
const LOG_PREFIX = "Analytics API";

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Type guard that always returns false — analytics has no domain error class.
 * Satisfies the handleApiError signature while delegating to Zod/generic handling.
 *
 * @param _err - Unknown error to check
 * @returns Always false
 */
function isAnalyticsError(_err: unknown): _err is never {
  return false;
}

/**
 * Extracts query parameters from the request URL into a plain object
 *
 * @param request - Incoming Next.js request
 * @returns Object with all search params as string values
 */
function extractQueryParams(request: NextRequest): Record<string, string> {
  const params: Record<string, string> = {};
  request.nextUrl.searchParams.forEach((value, key) => {
    params[key] = value;
  });
  return params;
}

// =============================================================================
// GET — Analytics Data
// =============================================================================

/**
 * GET /api/v1/opd/analytics
 *
 * Returns aggregate OPD analytics for the specified date range.
 * Supports optional filtering by department and provider.
 *
 * @route GET /api/v1/opd/analytics
 * @access Requires authentication
 * @returns {AnalyticsResponse} Full analytics response with all metric sections
 *
 * @example
 * GET /api/v1/opd/analytics?fromDate=2026-01-01&toDate=2026-01-31&departmentId=dept_123
 */
export async function GET(request: NextRequest): Promise<Response> {
  try {
    const auth = await verifyAuth();
    if (auth.error) return auth.error;

    const rawParams = extractQueryParams(request);
    const query = queryAnalyticsSchema.parse(rawParams);

    const result = await AnalyticsService.getAnalytics(
      auth.session.tenantId,
      query,
    );

    return successResponse(result);
  } catch (error) {
    return handleApiError(error, isAnalyticsError, LOG_PREFIX);
  }
}
