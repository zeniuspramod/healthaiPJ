/**
 * Patient Duplicate Check API Route
 * Location: apps/hospital/app/api/v1/patients/check-duplicate/route.ts
 *
 * POST - Check if a patient with the given phone number already exists
 *
 * Security: RBAC (patient:read), rate limiting (PHI preset),
 * audit logging (DISHA), input sanitization (OWASP)
 *
 * @route POST /api/v1/patients/check-duplicate
 * @access Requires authentication and patient:read permission
 *
 * Requirements: 5.1-5.6
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { PatientService } from "@/services/patients/patient.service";
import {
  validateCheckDuplicateRequest,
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
} from "@/lib/api-helpers";

// =============================================================================
// CONSTANTS
// =============================================================================

/** API endpoint path for audit logging */
const ENDPOINT = "/api/v1/patients/check-duplicate";

/** Error log prefix for this route */
const LOG_PREFIX = "Patient Duplicate Check API";

// =============================================================================
// POST - Check Duplicate
// =============================================================================

/**
 * POST /api/v1/patients/check-duplicate
 *
 * Checks if a patient with the given phone number already exists.
 * Returns the existing patient details if found, or null if no match.
 * Used before patient creation to prevent duplicate registrations.
 *
 * @route POST /api/v1/patients/check-duplicate
 * @access Requires patient:read permission
 * @returns {{ isDuplicate: boolean, existingPatient: PatientResponse | null }}
 *
 * @example
 * POST /api/v1/patients/check-duplicate
 * { "phone": "9876543210" }
 *
 * // Response when duplicate found:
 * { "success": true, "data": { "isDuplicate": true, "existingPatient": { ... } } }
 *
 * // Response when no duplicate:
 * { "success": true, "data": { "isDuplicate": false, "existingPatient": null } }
 */
async function handlePost(request: Request): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await requirePermission(Resource.PATIENT, Action.READ)(
    auth.session as Parameters<ReturnType<typeof requirePermission>>[0],
    request,
  );
  if (!authz.authorized) {
    return errorResponse(authz.error.code, authz.error.message, 403, {
      requiredPermission: authz.error.requiredPermission,
    });
  }

  try {
    const { phone } = await parseAndSanitizeBody(request, auth.session);
    const existingPatient = await PatientService.checkDuplicate(
      auth.session.tenantId,
      phone,
    );

    await logDuplicateCheck(auth.session, request, !!existingPatient);

    return successResponse({
      isDuplicate: existingPatient !== null,
      existingPatient,
    });
  } catch (error) {
    return handleApiError(error, isPatientError, LOG_PREFIX);
  }
}

export const POST = withRateLimit(
  handlePost as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.phiAccess,
);

// =============================================================================
// PRIVATE HELPERS
// =============================================================================

/**
 * Sanitizes and validates the request body for duplicate check
 *
 * @param request - Incoming HTTP request
 * @param session - Authenticated user session
 * @returns Validated duplicate check request with phone number
 */
async function parseAndSanitizeBody(
  request: Request,
  session: { tenantId: string; userId: string },
) {
  const rawBody = await request.json();
  const sanitizedBody = await sanitizeRequestBody(rawBody, {
    tenantId: session.tenantId,
    userId: session.userId,
    ipAddress: extractIpAddress(request),
    endpoint: ENDPOINT,
  });

  return validateCheckDuplicateRequest(sanitizedBody);
}

/**
 * Logs duplicate check access for DISHA audit compliance
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @param duplicateFound - Whether a duplicate was found
 */
async function logDuplicateCheck(
  session: { tenantId: string; userId: string },
  request: Request,
  duplicateFound: boolean,
): Promise<void> {
  await AuditLogger.logPhiRead({
    tenantId: session.tenantId,
    userId: session.userId,
    resource: AuditResource.PATIENT,
    endpoint: ENDPOINT,
    method: "POST",
    ipAddress: extractIpAddress(request),
    userAgent: extractUserAgent(request),
    description: `Duplicate check performed, match ${duplicateFound ? "found" : "not found"}`,
  });
}
