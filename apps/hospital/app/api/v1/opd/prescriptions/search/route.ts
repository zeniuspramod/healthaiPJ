/**
 * OPD Drug Search API Route
 * Location: apps/hospital/app/api/v1/opd/prescriptions/search/route.ts
 *
 * GET — Search medications by name with provider favorites prioritized
 *
 * Security: RBAC (appointment:read), rate limiting (OPD queue preset)
 *
 * @route GET /api/v1/opd/prescriptions/search
 * @access Requires authentication and appointment:read permission
 *
 * Requirements: 4.1
 */

import { type NextRequest } from "next/server";
import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { isOpdPrescriptionError } from "@/services/opd/prescription";
import { PrescriptionService } from "@/services/opd/prescription/prescription.service";
import { requirePermission, Resource, Action } from "@/lib/security";
import {
  successResponse,
  errorResponse,
  verifyAuth,
  handleApiError,
  type AuthSession,
} from "@/lib/api-helpers";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Log prefix for drug search API errors */
const LOG_PREFIX = "OPD Drug Search API";

/** Minimum query length for drug search */
const MIN_QUERY_LENGTH = 2;

// =============================================================================
// GET — Drug Search
// =============================================================================

/**
 * GET /api/v1/opd/prescriptions/search
 *
 * Searches medications by partial match on name, generic name, or brand name.
 * Provider favorites appear at the top of results for one-tap selection.
 *
 * @route GET /api/v1/opd/prescriptions/search
 * @access Requires authentication and appointment:read permission
 * @returns {DrugSearchResult[]} Matching medications with favorite flags
 *
 * @example
 * GET /api/v1/opd/prescriptions/search?query=paracet&providerId=doc_123
 */
async function handleGet(request: NextRequest): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkReadPermission(auth.session, request);
  if (authz) return authz;

  try {
    const { query, providerId } = parseSearchParams(request);

    if (!query || query.length < MIN_QUERY_LENGTH) {
      return successResponse([]);
    }

    const results = await PrescriptionService.searchDrugs(
      auth.session.tenantId,
      query,
      providerId ?? auth.session.userId,
    );

    return successResponse(results);
  } catch (error) {
    return handleApiError(error, isOpdPrescriptionError, LOG_PREFIX);
  }
}

export const GET = withRateLimit(
  handleGet as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.opdQueue,
);

// =============================================================================
// PRIVATE HELPERS
// =============================================================================

/** Parsed search parameters shape */
interface SearchParams {
  query: string | null;
  providerId: string | null;
}

/**
 * Parses query string parameters for drug search
 *
 * @param request - Incoming Next.js request
 * @returns Parsed search parameters
 */
function parseSearchParams(request: NextRequest): SearchParams {
  const params = request.nextUrl.searchParams;
  return {
    query: params.get("query"),
    providerId: params.get("providerId"),
  };
}

/**
 * Checks RBAC permission for drug search operations
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @returns Error response if denied, undefined if authorized
 */
async function checkReadPermission(
  session: AuthSession,
  request: Request,
): Promise<Response | undefined> {
  const authz = await requirePermission(Resource.APPOINTMENT, Action.READ)(
    session as Parameters<ReturnType<typeof requirePermission>>[0],
    request,
  );
  if (!authz.authorized) {
    return errorResponse(authz.error.code, authz.error.message, 403, {
      requiredPermission: authz.error.requiredPermission,
    });
  }
  return undefined;
}
