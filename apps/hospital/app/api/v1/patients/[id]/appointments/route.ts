/**
 * Patient Appointments API Route
 * Location: apps/hospital/app/api/v1/patients/[id]/appointments/route.ts
 *
 * GET - Retrieve all appointments for a patient (newest first)
 *
 * Security: RBAC (appointment:read), rate limiting (PHI access preset),
 * audit logging (DISHA)
 *
 * @route GET /api/v1/patients/:id/appointments
 * @access Requires authentication and appointment:read permission
 *
 * Requirements: 20.1-20.6
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { AppointmentService } from "@/services/appointments/appointment.service";
import { isAppointmentError } from "@/services/appointments";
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

/** Log prefix for patient appointments errors */
const LOG_PREFIX = "Patient Appointments API";

/** Next.js App Router dynamic route params */
interface RouteParams {
  params: Promise<{ id: string }>;
}

// =============================================================================
// GET - Patient Appointments
// =============================================================================

/**
 * GET /api/v1/patients/:id/appointments
 *
 * Retrieves all appointments for a patient, ordered newest first.
 * Validates that the patient exists before querying.
 *
 * @route GET /api/v1/patients/:id/appointments
 * @access Requires appointment:read permission
 * @returns Array of appointment responses
 *
 * @example
 * GET /api/v1/patients/clx1234abcd/appointments
 */
async function handleGet(
  request: Request,
  { params }: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkReadPermission(auth.session, request);
  if (authz) return authz;

  try {
    const { id } = await params;
    const result = await AppointmentService.findByPatientId(
      auth.session.tenantId,
      id,
    );

    return successResponse(result);
  } catch (error) {
    return handleApiError(error, isAppointmentError, LOG_PREFIX);
  }
}

export const GET = withRateLimit(
  handleGet as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.phiAccess,
);

// =============================================================================
// PRIVATE HELPERS
// =============================================================================

/**
 * Checks RBAC permission for appointment read access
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
