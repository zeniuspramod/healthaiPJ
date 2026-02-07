/**
 * OPD Vitals API Route
 * Location: apps/hospital/app/api/v1/opd/vitals/route.ts
 *
 * POST — Record patient vitals with triage evaluation
 *
 * Security: RBAC (appointment:create), rate limiting (OPD queue preset),
 * input sanitization (OWASP)
 *
 * @route POST /api/v1/opd/vitals
 * @access Requires authentication and appointment:create permission
 *
 * Requirements: 2.2, 2.7
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { VitalsService } from "@/services/opd/vitals/vitals.service";
import { validateRecordVitals, isOpdVitalsError } from "@/services/opd/vitals";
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

/** Log prefix for vitals API errors */
const LOG_PREFIX = "OPD Vitals API";

// =============================================================================
// POST — Record Vitals
// =============================================================================

/**
 * POST /api/v1/opd/vitals
 *
 * Records patient vitals, runs triage evaluation against clinical thresholds,
 * auto-calculates BMI when weight and height are present, updates the
 * appointment's vitalsRecorded flag, and auto-escalates queue token priority
 * if abnormal vitals are detected.
 *
 * @route POST /api/v1/opd/vitals
 * @access Requires authentication and appointment:create permission
 * @returns {VitalsResponse} Created vitals with triage flags and alert details
 *
 * @example
 * POST /api/v1/opd/vitals
 * { "patientId": "p1", "appointmentId": "a1", "bloodPressureSystolic": 120, "bloodPressureDiastolic": 80 }
 */
async function handlePost(request: Request): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkCreatePermission(auth.session, request);
  if (authz) return authz;

  try {
    const data = await parseAndValidateVitals(request, auth.session);
    const result = await VitalsService.recordVitals(
      auth.session.tenantId,
      data,
    );

    return successResponse(result, 201);
  } catch (error) {
    return handleApiError(error, isOpdVitalsError, LOG_PREFIX);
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
 * Checks RBAC permission for vitals recording (create operation)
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
 * Sanitizes and validates the vitals recording request body
 *
 * @param request - Incoming HTTP request
 * @param session - Authenticated user session
 * @returns Validated vitals recording data
 */
async function parseAndValidateVitals(request: Request, session: AuthSession) {
  const rawBody = await request.json();
  const sanitizedBody = await sanitizeRequestBody(rawBody, {
    tenantId: session.tenantId,
    userId: session.userId,
    ipAddress: extractIpAddress(request),
    endpoint: "/api/v1/opd/vitals",
  });

  return validateRecordVitals(sanitizedBody);
}
