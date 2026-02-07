/**
 * OPD Queue Token API Route
 * Location: apps/hospital/app/api/v1/opd/queue/[tokenId]/route.ts
 *
 * PUT — Update a queue token's status (called → in_consultation → completed)
 *
 * Security: RBAC (appointment:update), rate limiting (OPD queue preset),
 * input sanitization (OWASP)
 *
 * @route PUT /api/v1/opd/queue/:tokenId
 * @access Requires authentication and appointment:update permission
 *
 * Requirements: 1.3, 1.10
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { QueueService } from "@/services/opd/queue/queue.service";
import {
  validateUpdateTokenStatus,
  isOpdQueueError,
} from "@/services/opd/queue";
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
  handleApiError,
  type AuthSession,
} from "@/lib/api-helpers";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Log prefix for queue token API errors */
const LOG_PREFIX = "OPD Queue Token API";

/** Route params shape for this dynamic route */
interface RouteParams {
  params: Promise<{ tokenId: string }>;
}

// =============================================================================
// PUT — Update Token Status
// =============================================================================

/**
 * PUT /api/v1/opd/queue/:tokenId
 *
 * Updates a queue token's status with transition validation.
 * Valid transitions: waiting→called, called→in_consultation,
 * in_consultation→completed, and cancellation/no-show from most states.
 *
 * @route PUT /api/v1/opd/queue/:tokenId
 * @access Requires authentication and appointment:update permission
 * @returns {QueueTokenResponse} Updated token with new status
 *
 * @example
 * PUT /api/v1/opd/queue/tok_123
 * { "status": "in_consultation", "counterNumber": "R-3" }
 */
async function handlePut(
  request: Request,
  context: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkUpdatePermission(auth.session, request);
  if (authz) return authz;

  try {
    const { tokenId } = await context.params;
    const data = await parseAndValidateBody(request, auth.session, tokenId);
    const result = await QueueService.updateTokenStatus(
      auth.session.tenantId,
      tokenId,
      data,
    );

    return successResponse(result);
  } catch (error) {
    return handleApiError(error, isOpdQueueError, LOG_PREFIX);
  }
}

export const PUT = withRateLimit(
  handlePut as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.opdQueue,
);

// =============================================================================
// PRIVATE HELPERS
// =============================================================================

/**
 * Checks RBAC permission for token status update
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @returns Error response if denied, undefined if authorized
 */
async function checkUpdatePermission(
  session: AuthSession,
  request: Request,
): Promise<Response | undefined> {
  const authz = await requirePermission(Resource.APPOINTMENT, Action.UPDATE)(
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
 * Sanitizes and validates the token status update request body
 *
 * @param request - Incoming HTTP request
 * @param session - Authenticated user session
 * @param tokenId - Token ID from route params
 * @returns Validated status update data
 */
async function parseAndValidateBody(
  request: Request,
  session: AuthSession,
  tokenId: string,
) {
  const rawBody = await request.json();
  const sanitizedBody = await sanitizeRequestBody(rawBody, {
    tenantId: session.tenantId,
    userId: session.userId,
    ipAddress: extractIpAddress(request),
    endpoint: `/api/v1/opd/queue/${tokenId}`,
  });

  return validateUpdateTokenStatus(sanitizedBody);
}
