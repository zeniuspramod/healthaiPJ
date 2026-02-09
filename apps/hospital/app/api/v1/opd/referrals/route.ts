/**
 * OPD Referral List API Route
 * Location: apps/hospital/app/api/v1/opd/referrals/route.ts
 *
 * GET — Query pending outgoing referrals with optional filters for
 * status, provider, and pagination.
 *
 * @route GET /api/v1/opd/referrals
 * @access Requires authentication
 *
 * Requirements: 8.4
 */

import { type NextRequest } from "next/server";
import { queryReferralsSchema } from "@/services/opd/referral/referral.contract";
import { ReferralService } from "@/services/opd/referral/referral.service";
import { isOpdReferralError } from "@/services/opd/referral/referral.errors";
import { verifyAuth, successResponse, handleApiError } from "@/lib/api-helpers";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Log prefix for referral API errors */
const LOG_PREFIX = "Referral API";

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
// GET — Pending Referrals
// =============================================================================

/**
 * GET /api/v1/opd/referrals
 *
 * Returns a paginated list of outgoing referrals for the current tenant.
 * Supports filtering by status and provider. Defaults to pending referrals
 * when no status filter is specified.
 *
 * @route GET /api/v1/opd/referrals
 * @access Requires authentication
 * @returns {ReferralListResponse} Paginated referral list with metadata
 *
 * @example
 * GET /api/v1/opd/referrals?status=pending&page=1&pageSize=20
 */
export async function GET(request: NextRequest): Promise<Response> {
  try {
    const auth = await verifyAuth();
    if (auth.error) return auth.error;

    const rawParams = extractQueryParams(request);
    const query = queryReferralsSchema.parse(rawParams);

    const result = await ReferralService.getPendingReferrals(
      auth.session.tenantId,
      query,
    );

    return successResponse(result);
  } catch (error) {
    return handleApiError(error, isOpdReferralError, LOG_PREFIX);
  }
}
