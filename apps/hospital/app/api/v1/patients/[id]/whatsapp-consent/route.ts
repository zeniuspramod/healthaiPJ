/**
 * WhatsApp Consent API Route
 * Location: apps/hospital/app/api/v1/patients/[id]/whatsapp-consent/route.ts
 *
 * PUT - Update a patient's WhatsApp consent preference.
 *       Logs consent changes for DPDP Act compliance.
 *       Defaults WhatsApp number to phone when consent is enabled.
 *
 * Security: RBAC (patient:update), rate limiting (PHI preset),
 * audit logging (DPDP), input sanitization (OWASP)
 *
 * @route PUT /api/v1/patients/:id/whatsapp-consent
 * @access Requires authentication and patient:update permission
 *
 * Requirements: 6.1-6.6
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { PatientService } from "@/services/patients/patient.service";
import {
  validateWhatsAppConsentRequest,
  isPatientError,
} from "@/services/patients";
import {
  AuditLogger,
  AuditResource,
  extractIpAddress,
  extractUserAgent,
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
// TYPES
// =============================================================================

/** Next.js App Router dynamic route params */
interface RouteParams {
  params: Promise<{ id: string }>;
}

// =============================================================================
// CONSTANTS
// =============================================================================

/** Base API endpoint path for audit logging */
const ENDPOINT_BASE = "/api/v1/patients";

/** Error log prefix for this route */
const LOG_PREFIX = "Patient WhatsApp Consent API";

// =============================================================================
// PUT - Update WhatsApp Consent
// =============================================================================

/**
 * PUT /api/v1/patients/:id/whatsapp-consent
 *
 * Updates a patient's WhatsApp communication consent preference.
 * When consent is enabled, the WhatsApp number defaults to the
 * patient's phone number unless explicitly overridden.
 * All consent changes are logged for DPDP Act compliance.
 *
 * @route PUT /api/v1/patients/:id/whatsapp-consent
 * @access Requires patient:update permission
 * @returns Updated patient response with consent status
 *
 * @example
 * PUT /api/v1/patients/clx1234abcd/whatsapp-consent
 * { "allowWhatsApp": true }
 *
 * @example
 * PUT /api/v1/patients/clx1234abcd/whatsapp-consent
 * { "allowWhatsApp": true, "whatsappNumber": "9876543210" }
 */
async function handlePut(
  request: Request,
  { params }: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkPermission(auth.session, request);
  if (authz) return authz;

  try {
    const { id } = await params;
    const data = await parseAndSanitizeBody(request, auth.session, id);
    const patient = await PatientService.updateWhatsAppConsent(
      auth.session.tenantId,
      id,
      data,
    );

    await logConsentAccess(auth.session, request, id);

    return successResponse(patient);
  } catch (error) {
    return handleApiError(error, isPatientError, LOG_PREFIX);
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
 * Checks RBAC permission for patient:update and returns error if denied
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @returns Error response if permission denied, undefined if authorized
 */
async function checkPermission(
  session: AuthSession,
  request: Request,
): Promise<Response | undefined> {
  const authz = await requirePermission(Resource.PATIENT, Action.UPDATE)(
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
 * Sanitizes and validates the request body for WhatsApp consent update
 *
 * @param request - Incoming HTTP request
 * @param session - Authenticated user session
 * @param patientId - Patient ID being updated
 * @returns Validated WhatsApp consent request data
 */
async function parseAndSanitizeBody(
  request: Request,
  session: AuthSession,
  patientId: string,
) {
  const rawBody = await request.json();
  const sanitizedBody = await sanitizeRequestBody(rawBody, {
    tenantId: session.tenantId,
    userId: session.userId,
    ipAddress: extractIpAddress(request),
    endpoint: `${ENDPOINT_BASE}/${patientId}/whatsapp-consent`,
  });

  return validateWhatsAppConsentRequest(sanitizedBody);
}

/**
 * Logs WhatsApp consent update for DPDP Act audit compliance
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @param patientId - Patient ID whose consent was updated
 */
async function logConsentAccess(
  session: AuthSession,
  request: Request,
  patientId: string,
): Promise<void> {
  await AuditLogger.logPhiWrite({
    tenantId: session.tenantId,
    userId: session.userId,
    resource: AuditResource.PATIENT,
    resourceId: patientId,
    operation: "update",
    endpoint: `${ENDPOINT_BASE}/${patientId}/whatsapp-consent`,
    ipAddress: extractIpAddress(request),
    userAgent: extractUserAgent(request),
    description: `WhatsApp consent updated for patient: ${patientId}`,
  });
}
