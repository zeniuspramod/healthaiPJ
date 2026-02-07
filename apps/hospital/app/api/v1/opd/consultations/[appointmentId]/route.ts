/**
 * OPD Consultation Note API Route
 * Location: apps/hospital/app/api/v1/opd/consultations/[appointmentId]/route.ts
 *
 * GET — Fetch consultation note for an appointment
 * PUT — Auto-save consultation note update (draft mode)
 *
 * Security: RBAC (appointment:read/update), rate limiting (OPD queue preset),
 * input sanitization (OWASP)
 *
 * @route GET /api/v1/opd/consultations/:appointmentId
 * @route PUT /api/v1/opd/consultations/:appointmentId
 * @access Requires authentication and appointment permissions
 *
 * Requirements: 3.1, 3.4
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { ConsultationService } from "@/services/opd/consultation/consultation.service";
import {
  validateUpdateConsultation,
  isOpdConsultationError,
} from "@/services/opd/consultation";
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

/** Log prefix for consultation note API errors */
const LOG_PREFIX = "OPD Consultation Note API";

/** API endpoint base path for sanitization context */
const ENDPOINT_BASE = "/api/v1/opd/consultations";

/** Route params shape for this dynamic route */
interface RouteParams {
  params: Promise<{ appointmentId: string }>;
}

// =============================================================================
// GET — Consultation Note
// =============================================================================

/**
 * GET /api/v1/opd/consultations/:appointmentId
 *
 * Returns the consultation note for an appointment, pre-populated with
 * patient history, vitals, and linked diagnoses. Creates a new draft
 * note if none exists for the appointment.
 *
 * @route GET /api/v1/opd/consultations/:appointmentId
 * @access Requires authentication and appointment:read permission
 * @returns {ConsultationResponse} Consultation note with clinical data
 *
 * @example
 * GET /api/v1/opd/consultations/apt_123
 */
async function handleGet(
  request: Request,
  context: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkReadPermission(auth.session, request);
  if (authz) return authz;

  try {
    const { appointmentId } = await context.params;
    const consultation = await ConsultationService.getConsultation(
      auth.session.tenantId,
      appointmentId,
    );

    return successResponse(consultation);
  } catch (error) {
    return handleApiError(error, isOpdConsultationError, LOG_PREFIX);
  }
}

export const GET = withRateLimit(
  handleGet as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.opdQueue,
);

// =============================================================================
// PUT — Auto-Save Consultation Note
// =============================================================================

/**
 * PUT /api/v1/opd/consultations/:appointmentId
 *
 * Auto-saves consultation note sections as a draft. Only the provided
 * fields are updated — unchanged fields are preserved. Rejects updates
 * to finalized consultations.
 *
 * @route PUT /api/v1/opd/consultations/:appointmentId
 * @access Requires authentication and appointment:update permission
 * @returns {ConsultationResponse} Updated consultation note
 *
 * @example
 * PUT /api/v1/opd/consultations/apt_123
 * { "chiefComplaint": "Fever for 3 days", "subjective": "High fever with chills" }
 */
async function handlePut(
  request: Request,
  context: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkUpdatePermission(auth.session, request);
  if (authz) return authz;

  try {
    const { appointmentId } = await context.params;
    const data = await parseAndValidateUpdate(
      request,
      auth.session,
      appointmentId,
    );
    const result = await ConsultationService.updateConsultation(
      auth.session.tenantId,
      appointmentId,
      data,
    );

    return successResponse(result);
  } catch (error) {
    return handleApiError(error, isOpdConsultationError, LOG_PREFIX);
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
 * Checks RBAC permission for consultation read operations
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
 * Checks RBAC permission for consultation update operations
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
 * Sanitizes and validates the consultation update request body
 *
 * @param request - Incoming HTTP request
 * @param session - Authenticated user session
 * @param appointmentId - Appointment ID from route params
 * @returns Validated consultation update data
 */
async function parseAndValidateUpdate(
  request: Request,
  session: AuthSession,
  appointmentId: string,
) {
  const rawBody = await request.json();
  const sanitizedBody = await sanitizeRequestBody(rawBody, {
    tenantId: session.tenantId,
    userId: session.userId,
    ipAddress: extractIpAddress(request),
    endpoint: `${ENDPOINT_BASE}/${appointmentId}`,
  });

  return validateUpdateConsultation(sanitizedBody);
}
