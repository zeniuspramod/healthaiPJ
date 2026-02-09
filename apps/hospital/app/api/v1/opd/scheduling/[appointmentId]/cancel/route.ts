/**
 * OPD Scheduling — Cancel Appointment API Route
 * Location: apps/hospital/app/api/v1/opd/scheduling/[appointmentId]/cancel/route.ts
 *
 * PUT — Cancel an existing appointment and release the slot for
 * other bookings. Records the cancellation reason and timestamp.
 *
 * Security: RBAC (appointment:update), rate limiting (OPD queue preset)
 *
 * @route PUT /api/v1/opd/scheduling/:appointmentId/cancel
 * @access Requires authentication and appointment:update permission
 *
 * Requirements: 5.5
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

/** Log prefix for cancel API errors */
const LOG_PREFIX = "OPD Scheduling Cancel API";

/** Maximum length for cancellation reason */
const MAX_REASON_LENGTH = 1000;

// =============================================================================
// VALIDATION SCHEMA
// =============================================================================

/**
 * Cancel request body schema
 *
 * @schema
 */
const cancelBodySchema = z.object({
  /** Reason for cancelling the appointment */
  reason: z
    .string()
    .min(1, "Cancellation reason is required")
    .max(
      MAX_REASON_LENGTH,
      `Reason must not exceed ${MAX_REASON_LENGTH} characters`,
    ),
});

// =============================================================================
// TYPES
// =============================================================================

/** Next.js dynamic route params for [appointmentId] */
interface RouteContext {
  params: Promise<{ appointmentId: string }>;
}

// =============================================================================
// PUT — Cancel Appointment
// =============================================================================

/**
 * PUT /api/v1/opd/scheduling/:appointmentId/cancel
 *
 * Cancels an appointment by updating its status to CANCELLED,
 * recording the cancellation reason and timestamp, and releasing
 * the slot for other bookings.
 *
 * @route PUT /api/v1/opd/scheduling/:appointmentId/cancel
 * @access Requires authentication and appointment:update permission
 * @returns {AppointmentRecord} Updated appointment with cancellation details
 *
 * @example
 * PUT /api/v1/opd/scheduling/appt_123/cancel
 * { "reason": "Patient requested cancellation" }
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
    const { reason } = cancelBodySchema.parse(body);

    const appointment = await SchedulingService.cancelAppointment(
      auth.session.tenantId,
      appointmentId,
      reason,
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
 * Checks RBAC permission for cancel operations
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
