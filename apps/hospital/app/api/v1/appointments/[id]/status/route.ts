/**
 * Appointment Status Update API Route
 * Location: apps/hospital/app/api/v1/appointments/[id]/status/route.ts
 *
 * PUT - Update appointment status with transition validation
 *
 * Security: RBAC (appointment:update), rate limiting (OPD queue preset),
 * audit logging (DISHA), input sanitization (OWASP)
 *
 * @route PUT /api/v1/appointments/:id/status
 * @access Requires authentication and appointment:update permission
 *
 * Requirements: 20.1-20.6
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { AppointmentService } from "@/services/appointments/appointment.service";
import {
  validateStatusUpdateRequest,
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

/** Log prefix for appointment status errors */
const LOG_PREFIX = "Appointment Status API";

/** Next.js App Router dynamic route params */
interface RouteParams {
  params: Promise<{ id: string }>;
}

// =============================================================================
// PUT - Update Appointment Status
// =============================================================================

/**
 * PUT /api/v1/appointments/:id/status
 *
 * Updates appointment status with transition validation.
 * Valid transitions: SCHEDULED→CHECKED_IN→IN_CONSULTATION→COMPLETED
 *
 * @route PUT /api/v1/appointments/:id/status
 * @access Requires appointment:update permission
 * @returns Updated appointment response
 *
 * @example
 * PUT /api/v1/appointments/clx1234abcd/status
 * { "status": "IN_CONSULTATION" }
 */
async function handlePut(
  request: Request,
  { params }: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkUpdatePermission(auth.session, request);
  if (authz) return authz;

  try {
    const { id } = await params;
    const data = await parseAndValidateBody(request, auth.session, id);
    const result = await AppointmentService.updateStatus(
      auth.session.tenantId,
      id,
      data.status,
    );

    return successResponse(result);
  } catch (error) {
    return handleApiError(error, isAppointmentError, LOG_PREFIX);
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
 * Checks RBAC permission for appointment update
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
 * Sanitizes and validates the status update request body
 *
 * @param request - Incoming HTTP request
 * @param session - Authenticated user session
 * @param appointmentId - Appointment ID from URL params
 * @returns Validated status update data
 */
async function parseAndValidateBody(
  request: Request,
  session: AuthSession,
  appointmentId: string,
) {
  const rawBody = await request.json();
  const sanitizedBody = await sanitizeRequestBody(rawBody, {
    tenantId: session.tenantId,
    userId: session.userId,
    ipAddress: extractIpAddress(request),
    endpoint: `/api/v1/appointments/${appointmentId}/status`,
  });

  return validateStatusUpdateRequest(sanitizedBody);
}
