/**
 * Social History API Routes (Current Snapshot & Upsert)
 * Location: apps/hospital/app/api/v1/patients/[id]/social-history/route.ts
 *
 * GET  - Retrieve current social history snapshot with computed risk factors
 * PUT  - Upsert social history (archives current state before update)
 *
 * Security: RBAC (patient:read / patient:update), rate limiting (PHI preset),
 * audit logging (DISHA), input sanitization (OWASP)
 *
 * @route GET /api/v1/patients/:id/social-history
 * @route PUT /api/v1/patients/:id/social-history
 * @access Requires authentication and appropriate patient permissions
 *
 * Requirements: 30.1-30.6
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { SocialHistoryService } from "@/services/social-history/social-history.service";
import { validateUpsertSocialHistory } from "@/services/social-history";
import {
  handleSocialHistoryError,
  SH_LOG_PREFIX,
} from "@/services/social-history/social-history.helpers";
import {
  extractIpAddress,
  sanitizeRequestBody,
  requirePermission,
  Resource,
  Action,
} from "@/lib/security";
import {
  successResponse,
  errorResponse,
  verifyAuth,
  type AuthSession,
} from "@/lib/api-helpers";

// =============================================================================
// TYPES
// =============================================================================

/** Next.js App Router dynamic route params */
interface RouteParams {
  params: Promise<{ id: string }>;
}

// =============================================================================
// GET - Current Social History Snapshot
// =============================================================================

/**
 * GET /api/v1/patients/:id/social-history
 *
 * Retrieves the current social history snapshot for a patient,
 * including computed risk factors for clinical decision support.
 * Returns null fields as "Not recorded" semantics per Requirement 30.5.
 *
 * @route GET /api/v1/patients/:id/social-history
 * @access Requires patient:read permission
 * @returns Current social history with risk factors
 *
 * @example
 * GET /api/v1/patients/clx1234abcd/social-history
 */
async function handleGet(
  request: Request,
  { params }: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkPermission(Action.READ, auth.session, request);
  if (authz) return authz;

  try {
    const { id } = await params;
    const result = await SocialHistoryService.getCurrent(
      auth.session.tenantId,
      id,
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
// PUT - Upsert Social History
// =============================================================================

/**
 * PUT /api/v1/patients/:id/social-history
 *
 * Upserts the social history for a patient. Archives the current
 * snapshot as a historical record before applying updates.
 * Only provided fields are updated — omitted fields retain values.
 *
 * @route PUT /api/v1/patients/:id/social-history
 * @access Requires patient:update permission
 * @returns Updated social history with computed risk factors
 *
 * @example
 * PUT /api/v1/patients/clx1234abcd/social-history
 * { "smokingStatus": "former", "changeNote": "Patient quit smoking" }
 */
async function handlePut(
  request: Request,
  { params }: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkPermission(Action.UPDATE, auth.session, request);
  if (authz) return authz;

  try {
    const { id } = await params;
    const data = await parseAndSanitizeBody(request, auth.session, id);
    const result = await SocialHistoryService.upsert(
      auth.session.tenantId,
      id,
      data,
      auth.session.userId,
    );

    return successResponse(result);
  } catch (error) {
    return handleSocialHistoryError(error);
  }
}

export const PUT = withRateLimit(
  handlePut as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.phiAccess,
);

// =============================================================================
// PRIVATE HELPERS
// =============================================================================

/**
 * Checks RBAC permission and returns an error response if denied
 *
 * @param action - Action being performed (READ or UPDATE)
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @returns Error response if permission denied, undefined if authorized
 */
async function checkPermission(
  action: Action,
  session: AuthSession,
  request: Request,
): Promise<Response | undefined> {
  const authz = await requirePermission(Resource.PATIENT, action)(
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
 * Sanitizes and validates the request body for social history upsert
 *
 * @param request - Incoming HTTP request
 * @param session - Authenticated user session
 * @param patientId - Patient ID the social history belongs to
 * @returns Validated social history upsert data
 */
async function parseAndSanitizeBody(
  request: Request,
  session: AuthSession,
  patientId: string,
) {
  const rawBody = await request.json();
  const sanitizedBody = await sanitizeRequestBody(rawBody, {
    tenantId: session.tenantId,
    userId: session.userId,
    ipAddress: extractIpAddress(request),
    endpoint: `/api/v1/patients/${patientId}/social-history`,
  });

  return validateUpsertSocialHistory(sanitizedBody);
}
