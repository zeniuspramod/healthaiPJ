/**
 * OPD Scheduling — Roster API Route
 * Location: apps/hospital/app/api/v1/opd/scheduling/roster/route.ts
 *
 * POST — Configure OPD scheduling fields on an existing Shift
 * GET  — List OPD-configured shifts for a provider
 *
 * Security: RBAC (appointment:create for POST, appointment:read for GET),
 * rate limiting (OPD queue preset)
 *
 * @route POST /api/v1/opd/scheduling/roster
 * @route GET /api/v1/opd/scheduling/roster?providerId=...
 * @access Requires authentication and appointment permissions
 *
 * Requirements: 5.1
 */

import { type NextRequest } from "next/server";
import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import {
  isOpdSchedulingError,
  validateConfigureOpdShift,
} from "@/services/opd/scheduling";
import { SchedulingService } from "@/services/opd/scheduling/scheduling.service";
import { SchedulingRepository } from "@/services/opd/scheduling/scheduling.repository";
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

/** Log prefix for roster API errors */
const LOG_PREFIX = "OPD Scheduling Roster API";

// =============================================================================
// POST — Configure OPD Shift
// =============================================================================

/**
 * POST /api/v1/opd/scheduling/roster
 *
 * Configures OPD scheduling fields (consultationDuration, maxPatients,
 * bufferTime, breakStartTime, breakEndTime) on an existing Shift record.
 * Only shifts with these fields populated appear as OPD slots.
 *
 * @route POST /api/v1/opd/scheduling/roster
 * @access Requires authentication and appointment:create permission
 * @returns {Record<string, unknown>} Updated shift record
 *
 * @example
 * POST /api/v1/opd/scheduling/roster
 * { "shiftId": "shift_abc", "consultationDuration": 20, "maxPatients": 30 }
 */
async function handlePost(request: NextRequest): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkWritePermission(auth.session, request);
  if (authz) return authz;

  try {
    const body = await request.json();
    const data = validateConfigureOpdShift(body);

    const shift = await SchedulingService.configureOpdShift(
      auth.session.tenantId,
      data,
    );

    return successResponse(shift, 201);
  } catch (error) {
    return handleApiError(error, isOpdSchedulingError, LOG_PREFIX);
  }
}

export const POST = withRateLimit(
  handlePost as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.opdQueue,
);

// =============================================================================
// GET — List OPD Shifts for Provider
// =============================================================================

/**
 * GET /api/v1/opd/scheduling/roster?providerId=...
 *
 * Returns all OPD-configured shifts for a provider. Only shifts where
 * consultationDuration is not null are included (i.e., shifts that have
 * been configured for OPD scheduling).
 *
 * @route GET /api/v1/opd/scheduling/roster
 * @access Requires authentication and appointment:read permission
 * @returns {OpdShiftRecord[]} Array of OPD shift records
 *
 * @example
 * GET /api/v1/opd/scheduling/roster?providerId=doc_1
 */
async function handleGet(request: NextRequest): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkReadPermission(auth.session, request);
  if (authz) return authz;

  try {
    const providerId = request.nextUrl.searchParams.get("providerId");
    if (!providerId) {
      return errorResponse(
        "VALIDATION_ERROR",
        "providerId query parameter is required",
        400,
      );
    }

    const shifts = await SchedulingRepository.findOpdShiftsForProvider(
      auth.session.tenantId,
      providerId,
    );

    return successResponse(shifts);
  } catch (error) {
    return handleApiError(error, isOpdSchedulingError, LOG_PREFIX);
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
 * Checks RBAC permission for roster write operations
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @returns Error response if denied, undefined if authorized
 */
async function checkWritePermission(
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
 * Checks RBAC permission for roster read operations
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
