/**
 * OPD Queue API Route
 * Location: apps/hospital/app/api/v1/opd/queue/route.ts
 *
 * GET  — Fetch today's queue grouped by status with filters
 * POST — Call the next highest-priority waiting patient
 *
 * Security: RBAC (appointment:read/create), rate limiting (OPD queue preset),
 * input sanitization (OWASP)
 *
 * @route GET /api/v1/opd/queue
 * @route POST /api/v1/opd/queue
 * @access Requires authentication and appointment permissions
 *
 * Requirements: 1.1, 1.3, 1.9, 1.10
 */

import { type NextRequest } from "next/server";
import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { QueueService } from "@/services/opd/queue/queue.service";
import {
  validateQueueQuery,
  validateCallNextRequest,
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

/** Log prefix for queue API errors */
const LOG_PREFIX = "OPD Queue API";

// =============================================================================
// GET — Today's Queue
// =============================================================================

/**
 * GET /api/v1/opd/queue
 *
 * Returns today's queue tokens grouped by status (waiting, called,
 * in_consultation, completed) with summary metrics and wait time estimates.
 * Supports filtering by queueType, departmentId, providerId, and status.
 *
 * @route GET /api/v1/opd/queue
 * @access Requires authentication and appointment:read permission
 * @returns {QueueDashboardResponse} Grouped tokens with summary
 *
 * @example
 * GET /api/v1/opd/queue?queueType=opd&providerId=doc1
 */
async function handleGet(request: NextRequest): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkReadPermission(auth.session, request);
  if (authz) return authz;

  try {
    const filters = parseQueryFilters(request);
    const dashboard = await QueueService.getTodayQueue(
      auth.session.tenantId,
      filters,
    );

    return successResponse(dashboard);
  } catch (error) {
    return handleApiError(error, isOpdQueueError, LOG_PREFIX);
  }
}

export const GET = withRateLimit(
  handleGet as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.opdQueue,
);

// =============================================================================
// POST — Call Next Patient
// =============================================================================

/**
 * POST /api/v1/opd/queue
 *
 * Calls the next highest-priority waiting patient for a provider.
 * Selects by priority ordering (emergency > urgent > normal, FIFO within).
 * Also flags near-turn tokens for notification dispatch.
 *
 * @route POST /api/v1/opd/queue
 * @access Requires authentication and appointment:create permission
 * @returns {QueueTokenResponse} Called token with updated status
 *
 * @example
 * POST /api/v1/opd/queue
 * { "providerId": "doc1", "counterNumber": "R-3" }
 */
async function handlePost(request: Request): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkCreatePermission(auth.session, request);
  if (authz) return authz;

  try {
    const data = await parseAndValidateCallNext(request, auth.session);
    const result = await QueueService.callNext(auth.session.tenantId, data);

    return successResponse(result);
  } catch (error) {
    return handleApiError(error, isOpdQueueError, LOG_PREFIX);
  }
}

export const POST = withRateLimit(
  handlePost as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.opdQueue,
);

// =============================================================================
// PRIVATE HELPERS
// =============================================================================

/**
 * Parses query string parameters into validated queue filters
 *
 * @param request - Incoming Next.js request
 * @returns Validated query parameters
 */
function parseQueryFilters(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const raw: Record<string, string> = {};

  for (const key of [
    "date",
    "queueType",
    "departmentId",
    "providerId",
    "status",
  ]) {
    const value = params.get(key);
    if (value) raw[key] = value;
  }

  return validateQueueQuery(raw);
}

/**
 * Checks RBAC permission for queue read operations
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
 * Checks RBAC permission for queue write operations (call next)
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @returns Error response if denied, undefined if authorized
 */
async function checkCreatePermission(
  session: AuthSession,
  request: Request,
): Promise<Response | undefined> {
  const authz = await requirePermission(Resource.APPOINTMENT, Action.CREATE)(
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
 * Sanitizes and validates the call-next request body
 *
 * @param request - Incoming HTTP request
 * @param session - Authenticated user session
 * @returns Validated call-next data
 */
async function parseAndValidateCallNext(
  request: Request,
  session: AuthSession,
) {
  const rawBody = await request.json();
  const sanitizedBody = await sanitizeRequestBody(rawBody, {
    tenantId: session.tenantId,
    userId: session.userId,
    ipAddress: extractIpAddress(request),
    endpoint: "/api/v1/opd/queue",
  });

  return validateCallNextRequest(sanitizedBody);
}
