/**
 * OPD Follow-Up List API Route
 * Location: apps/hospital/app/api/v1/opd/followups/route.ts
 *
 * GET — Query follow-up appointments with optional filters for date range,
 * status, provider, and pagination. Defaults to current date + 7 days.
 *
 * @route GET /api/v1/opd/followups
 * @access Requires authentication
 *
 * Requirements: 7.5
 */

import { type NextRequest } from "next/server";
import { queryFollowUpsSchema } from "@/services/opd/followup/followup.contract";
import { FollowUpService } from "@/services/opd/followup/followup.service";
import { isOpdFollowUpError } from "@/services/opd/followup/followup.errors";
import { verifyAuth, successResponse, handleApiError } from "@/lib/api-helpers";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Log prefix for follow-up API errors */
const LOG_PREFIX = "Follow-Up API";

// =============================================================================
// HELPERS
// =============================================================================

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
// GET — Follow-Up List
// =============================================================================

/**
 * GET /api/v1/opd/followups
 *
 * Returns a paginated list of follow-up appointments for the current tenant.
 * Supports filtering by date range, status, and provider. Defaults to
 * today + upcoming 7 days when no date range is specified.
 *
 * @route GET /api/v1/opd/followups
 * @access Requires authentication
 * @returns {FollowUpListResponse} Paginated follow-up list with metadata
 *
 * @example
 * GET /api/v1/opd/followups?status=SCHEDULED&page=1&pageSize=20
 */
export async function GET(request: NextRequest): Promise<Response> {
  try {
    const auth = await verifyAuth();
    if (auth.error) return auth.error;

    const rawParams = extractQueryParams(request);
    const query = queryFollowUpsSchema.parse(rawParams);

    const result = await FollowUpService.getFollowUps(
      auth.session.tenantId,
      query,
    );

    return successResponse(result);
  } catch (error) {
    return handleApiError(error, isOpdFollowUpError, LOG_PREFIX);
  }
}
