/**
 * Case File API Routes
 * Location: apps/hospital/app/api/v1/appointments/[id]/case-file/route.ts
 *
 * GET - Retrieve case file for an appointment
 * PUT - Update case file with clinical documentation
 *
 * Security: RBAC (consultation:read / consultation:update),
 * rate limiting (PHI access preset), audit logging (DISHA),
 * input sanitization (OWASP)
 *
 * @route GET /api/v1/appointments/:id/case-file
 * @route PUT /api/v1/appointments/:id/case-file
 * @access Requires authentication and consultation permissions
 *
 * Requirements: 21.1-21.6
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { AppointmentService } from "@/services/appointments/appointment.service";
import { isAppointmentError } from "@/services/appointments";
import { validateCaseFileUpdate } from "@/services/appointments/case-file.contract";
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

/** Log prefix for case file errors */
const LOG_PREFIX = "Case File API";

/** Next.js App Router dynamic route params */
interface RouteParams {
  params: Promise<{ id: string }>;
}

// =============================================================================
// GET - Case File
// =============================================================================

/**
 * GET /api/v1/appointments/:id/case-file
 *
 * Retrieves the auto-generated case file for an appointment,
 * including pre-populated patient data and clinical notes.
 *
 * @route GET /api/v1/appointments/:id/case-file
 * @access Requires consultation:read permission
 * @returns Case file response
 *
 * @example
 * GET /api/v1/appointments/clx1234abcd/case-file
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
    const result = await AppointmentService.getCaseFile(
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
// PUT - Update Case File
// =============================================================================

/**
 * PUT /api/v1/appointments/:id/case-file
 *
 * Updates the case file with clinical documentation. All fields
 * are optional — doctors update sections incrementally during consultation.
 *
 * @route PUT /api/v1/appointments/:id/case-file
 * @access Requires consultation:update permission
 * @returns Updated case file response
 *
 * @example
 * PUT /api/v1/appointments/clx1234abcd/case-file
 * { "chiefComplaint": "Persistent headache for 3 days" }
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
    const result = await AppointmentService.updateCaseFile(
      auth.session.tenantId,
      id,
      data,
    );

    return successResponse(result);
  } catch (error) {
    return handleApiError(error, isAppointmentError, LOG_PREFIX);
  }
}

export const PUT = withRateLimit(
  handlePut as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.phiAccess,
);

// =============================================================================
// PRIVATE HELPERS
// =============================================================================

/**
 * Checks RBAC permission for consultation read access
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @returns Error response if denied, undefined if authorized
 */
async function checkReadPermission(
  session: AuthSession,
  request: Request,
): Promise<Response | undefined> {
  const authz = await requirePermission(Resource.MEDICAL_RECORD, Action.READ)(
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
 * Checks RBAC permission for consultation update access
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @returns Error response if denied, undefined if authorized
 */
async function checkUpdatePermission(
  session: AuthSession,
  request: Request,
): Promise<Response | undefined> {
  const authz = await requirePermission(Resource.MEDICAL_RECORD, Action.UPDATE)(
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
 * Sanitizes and validates the case file update request body
 *
 * @param request - Incoming HTTP request
 * @param session - Authenticated user session
 * @param appointmentId - Appointment ID from URL params
 * @returns Validated case file update data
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
    endpoint: `/api/v1/appointments/${appointmentId}/case-file`,
  });

  return validateCaseFileUpdate(sanitizedBody);
}
