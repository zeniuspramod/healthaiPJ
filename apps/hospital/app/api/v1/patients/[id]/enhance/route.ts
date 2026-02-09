/**
 * Patient Profile Enhancement API Route
 * Location: apps/hospital/app/api/v1/patients/[id]/enhance/route.ts
 *
 * POST - Progressively enhance a patient profile with additional data.
 *        Implements optimistic locking via `updatedAt` to prevent
 *        concurrent edit conflicts (409 Conflict on stale data).
 *
 * Security: RBAC (patient:update), rate limiting (PHI preset),
 * audit logging (DISHA), input sanitization (OWASP)
 *
 * @route POST /api/v1/patients/:id/enhance
 * @access Requires authentication and patient:update permission
 *
 * Requirements: 3.1-3.5, 10.1-10.5
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { PatientService } from "@/services/patients/patient.service";
import {
  validateEnhancePatientRequest,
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
const LOG_PREFIX = "Patient Enhance API";

// =============================================================================
// POST - Enhance Patient Profile
// =============================================================================

/**
 * POST /api/v1/patients/:id/enhance
 *
 * Progressively enhances a patient profile with additional clinical or
 * demographic data. Requires `updatedAt` in the request body for
 * optimistic locking — returns 409 Conflict if the record was modified
 * since the client last read it.
 *
 * Returns the updated patient with recalculated completeness metrics
 * and contextual validation warnings for all workflows.
 *
 * @route POST /api/v1/patients/:id/enhance
 * @access Requires patient:update permission
 * @returns Updated patient response with completeness and warnings
 *
 * @example
 * POST /api/v1/patients/clx1234abcd/enhance
 * { "allergies": "Penicillin", "updatedAt": "2024-06-01T10:00:00Z" }
 */
async function handlePost(
  request: Request,
  { params }: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkPermission(auth.session, request);
  if (authz) return authz;

  try {
    const { id } = await params;
    const { updatedAt, ...enhanceData } = await parseAndSanitizeBody(
      request,
      auth.session,
      id,
    );

    const { patient, warnings } = await PatientService.enhance(
      auth.session.tenantId,
      id,
      enhanceData,
      updatedAt,
    );

    await logEnhancement(auth.session, request, id);

    return successResponse({ ...patient, warnings });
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
 * Sanitizes and validates the request body for profile enhancement
 *
 * @param request - Incoming HTTP request
 * @param session - Authenticated user session
 * @param patientId - Patient ID being enhanced
 * @returns Validated enhancement request data including updatedAt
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
    endpoint: `${ENDPOINT_BASE}/${patientId}/enhance`,
  });

  return validateEnhancePatientRequest(sanitizedBody);
}

/**
 * Logs profile enhancement for DISHA audit compliance
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @param patientId - Patient ID being enhanced
 */
async function logEnhancement(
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
    endpoint: `${ENDPOINT_BASE}/${patientId}/enhance`,
    ipAddress: extractIpAddress(request),
    userAgent: extractUserAgent(request),
    description: `Profile enhanced for patient: ${patientId}`,
  });
}
