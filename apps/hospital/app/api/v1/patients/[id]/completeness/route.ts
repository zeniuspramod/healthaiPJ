/**
 * Patient Profile Completeness API Route
 * Location: apps/hospital/app/api/v1/patients/[id]/completeness/route.ts
 *
 * GET - Returns profile completeness percentages and missing fields
 *       for all workflows (quick, opd, ipd, emergency, billing).
 *
 * Security: RBAC (patient:read), rate limiting (PHI preset),
 * audit logging (DISHA)
 *
 * @route GET /api/v1/patients/:id/completeness
 * @access Requires authentication and patient:read permission
 *
 * Requirements: 10.1-10.5
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { PatientService } from "@/services/patients/patient.service";
import { isPatientError } from "@/services/patients";
import {
  AuditLogger,
  AuditResource,
  extractIpAddress,
  extractUserAgent,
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
const LOG_PREFIX = "Patient Completeness API";

// =============================================================================
// GET - Get Profile Completeness
// =============================================================================

/**
 * GET /api/v1/patients/:id/completeness
 *
 * Returns profile completeness percentages and missing required fields
 * for every workflow: quick, opd, ipd, emergency, and billing.
 * Enables the UI to show which fields are still needed per workflow.
 *
 * @route GET /api/v1/patients/:id/completeness
 * @access Requires patient:read permission
 * @returns Completeness percentages and missing fields per workflow
 *
 * @example
 * GET /api/v1/patients/clx1234abcd/completeness
 * // { workflows: { quick: { percentage: 100, missingFields: [] }, ... } }
 */
async function handleGet(
  request: Request,
  { params }: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkPermission(auth.session, request);
  if (authz) return authz;

  try {
    const { id } = await params;
    const completeness = await PatientService.getCompleteness(
      auth.session.tenantId,
      id,
    );

    await logCompletenessAccess(auth.session, request, id);

    return successResponse(completeness);
  } catch (error) {
    return handleApiError(error, isPatientError, LOG_PREFIX);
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
 * Checks RBAC permission for patient:read and returns error if denied
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @returns Error response if permission denied, undefined if authorized
 */
async function checkPermission(
  session: AuthSession,
  request: Request,
): Promise<Response | undefined> {
  const authz = await requirePermission(Resource.PATIENT, Action.READ)(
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
 * Logs completeness access for DISHA audit compliance
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @param patientId - Patient ID being accessed
 */
async function logCompletenessAccess(
  session: AuthSession,
  request: Request,
  patientId: string,
): Promise<void> {
  await AuditLogger.logPhiRead({
    tenantId: session.tenantId,
    userId: session.userId,
    resource: AuditResource.PATIENT,
    resourceId: patientId,
    endpoint: `${ENDPOINT_BASE}/${patientId}/completeness`,
    method: "GET",
    ipAddress: extractIpAddress(request),
    userAgent: extractUserAgent(request),
    description: `Profile completeness viewed for patient: ${patientId}`,
  });
}
