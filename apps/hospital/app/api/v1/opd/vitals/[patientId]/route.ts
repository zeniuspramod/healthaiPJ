/**
 * OPD Vitals History API Route
 * Location: apps/hospital/app/api/v1/opd/vitals/[patientId]/route.ts
 *
 * GET — Fetch vitals history for a patient (last N readings)
 *
 * Security: RBAC (appointment:read), rate limiting (OPD queue preset)
 *
 * @route GET /api/v1/opd/vitals/:patientId
 * @access Requires authentication and appointment:read permission
 *
 * Requirements: 2.2, 2.7
 */

import { type NextRequest } from "next/server";
import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { VitalsService } from "@/services/opd/vitals/vitals.service";
import {
  isOpdVitalsError,
  DEFAULT_VITALS_HISTORY_LIMIT,
} from "@/services/opd/vitals";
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

/** Log prefix for vitals history API errors */
const LOG_PREFIX = "OPD Vitals History API";

/** Maximum allowed limit for vitals history query */
const MAX_HISTORY_LIMIT = 50;

/** Route params shape for this dynamic route */
interface RouteParams {
  params: Promise<{ patientId: string }>;
}

// =============================================================================
// GET — Vitals History
// =============================================================================

/**
 * GET /api/v1/opd/vitals/:patientId
 *
 * Returns the patient's vitals history (most recent first).
 * Accepts an optional `limit` query parameter to control the number
 * of readings returned (defaults to 5, max 50).
 *
 * @route GET /api/v1/opd/vitals/:patientId
 * @access Requires authentication and appointment:read permission
 * @returns {VitalsResponse[]} Array of vitals readings, most recent first
 *
 * @example
 * GET /api/v1/opd/vitals/patient_123?limit=10
 */
async function handleGet(
  request: NextRequest,
  context: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkReadPermission(auth.session, request);
  if (authz) return authz;

  try {
    const { patientId } = await context.params;
    const limit = parseLimit(request);
    const history = await VitalsService.getVitalsHistory(
      auth.session.tenantId,
      patientId,
      limit,
    );

    return successResponse(history);
  } catch (error) {
    return handleApiError(error, isOpdVitalsError, LOG_PREFIX);
  }
}

export const GET = withRateLimit(
  handleGet as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.opdQueue,
);

// =============================================================================
// PRIVATE HELPERS
// =============================================================================

/**
 * Checks RBAC permission for vitals read operations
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

/**
 * Parses the optional `limit` query parameter with bounds checking
 *
 * @param request - Incoming Next.js request
 * @returns Validated limit value (clamped between 1 and MAX_HISTORY_LIMIT)
 */
function parseLimit(request: NextRequest): number {
  const raw = request.nextUrl.searchParams.get("limit");
  if (!raw) return DEFAULT_VITALS_HISTORY_LIMIT;

  const parsed = parseInt(raw, 10);
  if (isNaN(parsed) || parsed < 1) return DEFAULT_VITALS_HISTORY_LIMIT;
  return Math.min(parsed, MAX_HISTORY_LIMIT);
}
