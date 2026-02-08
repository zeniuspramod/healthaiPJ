/**
 * OPD Scheduling — Book Appointment API Route
 * Location: apps/hospital/app/api/v1/opd/scheduling/book/route.ts
 *
 * POST — Book an appointment in an available slot. Validates slot
 * availability, creates the Appointment record, and marks the
 * confirmation flag for notification dispatch.
 *
 * Security: RBAC (appointment:create), rate limiting (OPD queue preset)
 *
 * @route POST /api/v1/opd/scheduling/book
 * @access Requires authentication and appointment:create permission
 *
 * Requirements: 5.3
 */

import { type NextRequest } from "next/server";
import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import {
  isOpdSchedulingError,
  validateBookAppointment,
} from "@/services/opd/scheduling";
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

/** Log prefix for booking API errors */
const LOG_PREFIX = "OPD Scheduling Book API";

// =============================================================================
// POST — Book Appointment
// =============================================================================

/**
 * POST /api/v1/opd/scheduling/book
 *
 * Books an appointment for a patient with a provider at a specific
 * date and time. The service validates that the target slot is not
 * fully booked and that the date is not in the past.
 *
 * @route POST /api/v1/opd/scheduling/book
 * @access Requires authentication and appointment:create permission
 * @returns {AppointmentRecord} Created appointment with scheduling details
 *
 * @example
 * POST /api/v1/opd/scheduling/book
 * {
 *   "patientId": "pat_456",
 *   "providerId": "doc_789",
 *   "appointmentDate": "2026-03-15",
 *   "startTime": "10:30",
 *   "consultationType": "opd"
 * }
 */
async function handlePost(request: NextRequest): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkPermission(auth.session, request);
  if (authz) return authz;

  try {
    const body = await request.json();
    const data = validateBookAppointment(body);

    const appointment = await SchedulingService.bookAppointment(
      auth.session.tenantId,
      data,
    );

    return successResponse(appointment, 201);
  } catch (error) {
    return handleApiError(error, isOpdSchedulingError, LOG_PREFIX);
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
 * Checks RBAC permission for booking operations
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @returns Error response if denied, undefined if authorized
 */
async function checkPermission(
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
