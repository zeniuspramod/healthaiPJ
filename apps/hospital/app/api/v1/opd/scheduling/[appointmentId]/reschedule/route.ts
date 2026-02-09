/**
 * OPD Scheduling — Reschedule Appointment API Route
 * Location: apps/hospital/app/api/v1/opd/scheduling/[appointmentId]/reschedule/route.ts
 *
 * PUT — Reschedule an existing appointment to a new date and time.
 * Creates a new appointment at the target slot and links the original
 * via rescheduledTo / rescheduledFrom fields.
 *
 * Security: RBAC (appointment:update), rate limiting (OPD queue preset)
 *
 * @route PUT /api/v1/opd/scheduling/:appointmentId/reschedule
 * @access Requires authentication and appointment:update permission
 *
 * Requirements: 5.4
 */

import { type NextRequest } from "next/server";
import { z } from "zod";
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

/** Log prefix for reschedule API errors */
const LOG_PREFIX = "OPD Scheduling Reschedule API";

/** HH:MM time format regex */
const TIME_FORMAT_REGEX = /^\d{2}:\d{2}$/;

// =============================================================================
// VALIDATION SCHEMA
// =============================================================================

/**
 * Reschedule request body schema
 *
 * @schema
 */
const rescheduleBodySchema = z.object({
  /** New appointment date (coerced from ISO string) */
  newDate: z.coerce.date(),
  /** New start time in HH:MM format */
  newTime: z.string().regex(TIME_FORMAT_REGEX, "Must be in HH:MM format"),
});

// =============================================================================
// TYPES
// =============================================================================

/** Next.js dynamic route params for [appointmentId] */
interface RouteContext {
  params: Promise<{ appointmentId: string }>;
}

// =============================================================================
// PUT — Reschedule Appointment
// =============================================================================

/**
 * PUT /api/v1/opd/scheduling/:appointmentId/reschedule
 *
 * Reschedules an appointment by booking a new slot and linking the
 * original appointment to the new one. The original appointment's
 * rescheduledTo field is set to the new appointment's ID.
 *
 * @route PUT /api/v1/opd/scheduling/:appointmentId/reschedule
 * @access Requires authentication and appointment:update permission
 * @returns {AppointmentRecord} Newly created appointment record
 *
 * @example
 * PUT /api/v1/opd/scheduling/appt_123/reschedule
 * { "newDate": "2026-03-20", "newTime": "14:00" }
 */
async function handlePut(
  request: NextRequest,
  context: RouteContext,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkPermission(auth.session, request);
  if (authz) return authz;

  try {
    const { appointmentId } = await context.params;
    if (!appointmentId) {
      return errorResponse(
        "VALIDATION_ERROR",
        "appointmentId path parameter is required",
        400,
      );
    }

    const body = await request.json();
    const { newDate, newTime } = rescheduleBodySchema.parse(body);

    const appointment = await SchedulingService.rescheduleAppointment(
      auth.session.tenantId,
      appointmentId,
      newDate,
      newTime,
    );

    return successResponse(appointment);
  } catch (error) {
    return handleApiError(error, isOpdSchedulingError, LOG_PREFIX);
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
 * Checks RBAC permission for reschedule operations
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @returns Error response if denied, undefined if authorized
 */
async function checkPermission(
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
