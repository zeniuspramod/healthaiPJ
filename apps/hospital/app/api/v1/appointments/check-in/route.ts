/**
 * Appointment Check-In API Route
 * Location: apps/hospital/app/api/v1/appointments/check-in/route.ts
 *
 * POST - Check in a patient, creating Appointment + QueueToken + Case File
 *
 * Security: RBAC (appointment:create), rate limiting (OPD queue preset),
 * audit logging (DISHA), input sanitization (OWASP)
 *
 * @route POST /api/v1/appointments/check-in
 * @access Requires authentication and appointment:create permission
 *
 * Requirements: 20.1-20.6
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { AppointmentService } from "@/services/appointments/appointment.service";
import {
  validateCheckInRequest,
  isAppointmentError,
} from "@/services/appointments";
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

/** Log prefix for appointment check-in errors */
const LOG_PREFIX = "Appointment Check-In API";

// =============================================================================
// POST - Check In Patient
// =============================================================================

/**
 * POST /api/v1/appointments/check-in
 *
 * Creates an Appointment + QueueToken for a patient and auto-generates
 * a case file pre-populated with social history data.
 *
 * @route POST /api/v1/appointments/check-in
 * @access Requires appointment:create permission
 * @returns Created appointment with token info
 *
 * @example
 * POST /api/v1/appointments/check-in
 * { "patientId": "p1", "consultationType": "opd", "priority": "normal" }
 */
async function handlePost(request: Request): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkCreatePermission(auth.session, request);
  if (authz) return authz;

  try {
    const data = await parseAndValidateBody(request, auth.session);
    const result = await AppointmentService.checkIn(
      auth.session.tenantId,
      data,
    );

    return successResponse(result, 201);
  } catch (error) {
    return handleApiError(error, isAppointmentError, LOG_PREFIX);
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
 * Checks RBAC permission for appointment creation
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
 * Sanitizes and validates the check-in request body
 *
 * @param request - Incoming HTTP request
 * @param session - Authenticated user session
 * @returns Validated check-in data
 */
async function parseAndValidateBody(request: Request, session: AuthSession) {
  const rawBody = await request.json();
  const sanitizedBody = await sanitizeRequestBody(rawBody, {
    tenantId: session.tenantId,
    userId: session.userId,
    ipAddress: extractIpAddress(request),
    endpoint: "/api/v1/appointments/check-in",
  });

  return validateCheckInRequest(sanitizedBody);
}
