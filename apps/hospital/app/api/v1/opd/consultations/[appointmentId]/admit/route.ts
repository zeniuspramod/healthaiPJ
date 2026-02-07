/**
 * OPD Consultation Admit API Route
 * Location: apps/hospital/app/api/v1/opd/consultations/[appointmentId]/admit/route.ts
 *
 * POST — Initiate IPD admission from OPD consultation
 *
 * Security: RBAC (appointment:create), rate limiting (OPD queue preset),
 * input sanitization (OWASP)
 *
 * @route POST /api/v1/opd/consultations/:appointmentId/admit
 * @access Requires authentication and appointment:create permission
 *
 * Requirements: 3.12
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { AdmissionBridge } from "@/services/opd/shared/admission-bridge";
import {
  validateInitiateAdmission,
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

/** Log prefix for admission API errors */
const LOG_PREFIX = "OPD Consultation Admit API";

/** API endpoint base path for sanitization context */
const ENDPOINT_BASE = "/api/v1/opd/consultations";

/** Route params shape for this dynamic route */
interface RouteParams {
  params: Promise<{ appointmentId: string }>;
}

// =============================================================================
// POST — Initiate IPD Admission
// =============================================================================

/**
 * POST /api/v1/opd/consultations/:appointmentId/admit
 *
 * Initiates an IPD admission from the OPD consultation. Creates an
 * admission request pre-populated with clinical context (diagnosis,
 * treatment plan, clinical notes) from the active consultation.
 * Only ward preference and bed type are required from the doctor.
 *
 * @route POST /api/v1/opd/consultations/:appointmentId/admit
 * @access Requires authentication and appointment:create permission
 * @returns {AdmissionRequest} Admission request with pre-populated clinical context
 *
 * @example
 * POST /api/v1/opd/consultations/apt_123/admit
 * { "bedType": "semi_private", "admissionReason": "Uncontrolled blood sugar" }
 */
async function handlePost(
  request: Request,
  context: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkCreatePermission(auth.session, request);
  if (authz) return authz;

  try {
    const { appointmentId } = await context.params;
    const data = await parseAndValidateAdmission(
      request,
      auth.session,
      appointmentId,
    );
    const result = await AdmissionBridge.createAdmissionRequest(
      auth.session.tenantId,
      appointmentId,
      data.wardPreference,
      data.bedType,
    );

    return successResponse(result, 201);
  } catch (error) {
    return handleApiError(error, isOpdConsultationError, LOG_PREFIX);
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
 * Checks RBAC permission for admission initiation (create operation)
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
 * Sanitizes and validates the admission initiation request body
 *
 * @param request - Incoming HTTP request
 * @param session - Authenticated user session
 * @param appointmentId - Appointment ID from route params
 * @returns Validated admission initiation data
 */
async function parseAndValidateAdmission(
  request: Request,
  session: AuthSession,
  appointmentId: string,
) {
  const rawBody = await request.json();
  const sanitizedBody = await sanitizeRequestBody(rawBody, {
    tenantId: session.tenantId,
    userId: session.userId,
    ipAddress: extractIpAddress(request),
    endpoint: `${ENDPOINT_BASE}/${appointmentId}/admit`,
  });

  return validateInitiateAdmission(sanitizedBody);
}
