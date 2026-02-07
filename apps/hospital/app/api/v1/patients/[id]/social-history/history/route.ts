/**
 * Social History Records API Route (Historical / Longitudinal View)
 * Location: apps/hospital/app/api/v1/patients/[id]/social-history/history/route.ts
 *
 * GET - Retrieve historical social history records for longitudinal analysis
 *
 * Security: RBAC (patient:read), rate limiting (PHI preset),
 * audit logging (DISHA)
 *
 * @route GET /api/v1/patients/:id/social-history/history
 * @access Requires authentication and patient:read permission
 *
 * Requirements: 30.1-30.6
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { SocialHistoryService } from "@/services/social-history/social-history.service";
import { handleSocialHistoryError } from "@/services/social-history/social-history.helpers";
import { requirePermission, Resource, Action } from "@/lib/security";
import {
  successResponse,
  errorResponse,
  verifyAuth,
  type AuthSession,
} from "@/lib/api-helpers";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Default number of history records to return */
const DEFAULT_LIMIT = 50;

/** Maximum allowed limit for history records */
const MAX_LIMIT = 200;

// =============================================================================
// TYPES
// =============================================================================

/** Next.js App Router dynamic route params */
interface RouteParams {
  params: Promise<{ id: string }>;
}

// =============================================================================
// GET - Historical Social History Records
// =============================================================================

/**
 * GET /api/v1/patients/:id/social-history/history
 *
 * Retrieves historical social history records ordered by recordedAt
 * descending (most recent first). Supports a `?limit=N` query parameter
 * to control the number of records returned (default: 50, max: 200).
 *
 * @route GET /api/v1/patients/:id/social-history/history
 * @access Requires patient:read permission
 * @returns List of historical social history records with total count
 *
 * @example
 * GET /api/v1/patients/clx1234abcd/social-history/history
 * GET /api/v1/patients/clx1234abcd/social-history/history?limit=10
 */
async function handleGet(
  request: Request,
  { params }: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkPermission(auth.session, request);
  if (authz) return authz;

  try {
    const { id } = await params;
    const limit = parseLimit(request);
    const result = await SocialHistoryService.getHistory(
      auth.session.tenantId,
      id,
      limit,
    );

    return successResponse(result);
  } catch (error) {
    return handleSocialHistoryError(error);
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
 * Checks RBAC patient:read permission and returns error if denied
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @returns Error response if permission denied, undefined if authorized
 */
async function checkPermission(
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
 * Parses and clamps the `limit` query parameter from the request URL
 *
 * @param request - Incoming HTTP request
 * @returns Clamped limit value between 1 and MAX_LIMIT
 */
function parseLimit(request: Request): number {
  const url = new URL(request.url);
  const raw = url.searchParams.get("limit");

  if (!raw) return DEFAULT_LIMIT;

  const parsed = parseInt(raw, 10);
  if (isNaN(parsed) || parsed < 1) return DEFAULT_LIMIT;

  return Math.min(parsed, MAX_LIMIT);
}
