/**
 * Clinical Timeline API Route
 * Location: apps/hospital/app/api/v1/patients/[id]/timeline/route.ts
 *
 * GET - Retrieve paginated clinical timeline for a patient
 *
 * Security: RBAC (patient:read), rate limiting (PHI access preset),
 * audit logging (DISHA)
 *
 * @route GET /api/v1/patients/:id/timeline
 * @access Requires authentication and patient:read permission
 *
 * Requirements: 26.1-26.6
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { TimelineService } from "@/services/timeline/timeline.service";
import { isTimelineError, validateTimelineQuery } from "@/services/timeline";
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

/** Log prefix for timeline errors */
const LOG_PREFIX = "Timeline API";

/** Next.js App Router dynamic route params */
interface RouteParams {
  params: Promise<{ id: string }>;
}

// =============================================================================
// GET - Clinical Timeline
// =============================================================================

/**
 * GET /api/v1/patients/:id/timeline
 *
 * Retrieves a paginated clinical timeline aggregating appointments,
 * diagnoses, and prescriptions. Supports filtering by event type,
 * keyword search, and date range.
 *
 * @route GET /api/v1/patients/:id/timeline
 * @access Requires patient:read permission
 * @returns Paginated timeline response
 *
 * @example
 * GET /api/v1/patients/clx1234abcd/timeline?type=opd&page=1&pageSize=20
 */
async function handleGet(
  request: Request,
  { params }: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkReadPermission(auth.session, request);
  if (authz) return authz;

  try {
    const { id } = await params;
    const queryParams = parseQueryParams(request);
    const result = await TimelineService.getTimeline(
      auth.session.tenantId,
      id,
      queryParams,
    );

    return successResponse(result);
  } catch (error) {
    return handleApiError(error, isTimelineError, LOG_PREFIX);
  }
}

export const GET = withRateLimit(
  handleGet as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.phiAccess,
);

// =============================================================================
// PRIVATE HELPERS
// =============================================================================

/**
 * Checks RBAC permission for patient read access
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @returns Error response if denied, undefined if authorized
 */
async function checkReadPermission(
  session: AuthSession,
  request: Request,
): Promise<Response | undefined> {
  const authz = await requirePermission(Resource.PATIENT, Action.READ)(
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
 * Parses and validates query parameters from the request URL
 *
 * @param request - Incoming HTTP request
 * @returns Validated timeline query parameters
 */
function parseQueryParams(request: Request) {
  const url = new URL(request.url);
  const raw: Record<string, string> = {};

  url.searchParams.forEach((value, key) => {
    raw[key] = value;
  });

  return validateTimelineQuery(raw);
}
