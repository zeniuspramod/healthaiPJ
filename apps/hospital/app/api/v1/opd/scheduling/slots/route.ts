/**
 * OPD Scheduling — Available Slots API Route
 * Location: apps/hospital/app/api/v1/opd/scheduling/slots/route.ts
 *
 * GET — Retrieve available appointment slots for a provider within a date range.
 * Computes slot availability from Shift configuration, consultation duration,
 * max patients, and existing appointments.
 *
 * Security: RBAC (appointment:read), rate limiting (OPD queue preset)
 *
 * @route GET /api/v1/opd/scheduling/slots?providerId=...&fromDate=...&toDate=...
 * @access Requires authentication and appointment:read permission
 *
 * Requirements: 5.2
 */

import { type NextRequest } from "next/server";
import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { isOpdSchedulingError } from "@/services/opd/scheduling";
import { SchedulingService } from "@/services/opd/scheduling/scheduling.service";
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

/** Log prefix for slots API errors */
const LOG_PREFIX = "OPD Scheduling Slots API";

/** Required query parameters for slot lookup */
const REQUIRED_PARAMS = ["providerId", "fromDate", "toDate"] as const;

// =============================================================================
// GET — Available Slots
// =============================================================================

/**
 * GET /api/v1/opd/scheduling/slots
 *
 * Returns available appointment slots for a provider across a date range.
 * Each slot includes total capacity, booked count, available count, and
 * booking status (available / partially_booked / fully_booked).
 *
 * @route GET /api/v1/opd/scheduling/slots
 * @access Requires authentication and appointment:read permission
 * @returns {SlotResponse[]} Array of slot availability records
 *
 * @example
 * GET /api/v1/opd/scheduling/slots?providerId=doc_1&fromDate=2026-03-15&toDate=2026-03-17
 */
async function handleGet(request: NextRequest): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkPermission(auth.session, request);
  if (authz) return authz;

  try {
    const params = extractQueryParams(request);
    if (params.error) return params.error;

    const slots = await SchedulingService.getAvailableSlots(
      auth.session.tenantId,
      params.providerId,
      params.fromDate,
      params.toDate,
    );

    return successResponse(slots);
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
 * Checks RBAC permission for slot read operations
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @returns Error response if denied, undefined if authorized
 */
async function checkPermission(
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
 * Extracts and validates required query parameters for slot lookup
 *
 * @param request - Incoming HTTP request with search params
 * @returns Parsed parameters or error response
 */
function extractQueryParams(
  request: NextRequest,
):
  | { providerId: string; fromDate: Date; toDate: Date; error?: undefined }
  | { error: Response } {
  const providerId = request.nextUrl.searchParams.get("providerId");
  const fromDateStr = request.nextUrl.searchParams.get("fromDate");
  const toDateStr = request.nextUrl.searchParams.get("toDate");

  if (!providerId || !fromDateStr || !toDateStr) {
    const missing = REQUIRED_PARAMS.filter(
      (p) => !request.nextUrl.searchParams.get(p),
    );
    return {
      error: errorResponse(
        "VALIDATION_ERROR",
        `Missing required query parameters: ${missing.join(", ")}`,
        400,
      ),
    };
  }

  const fromDate = new Date(fromDateStr);
  const toDate = new Date(toDateStr);

  if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
    return {
      error: errorResponse(
        "VALIDATION_ERROR",
        "fromDate and toDate must be valid ISO date strings",
        400,
      ),
    };
  }

  return { providerId, fromDate, toDate };
}
