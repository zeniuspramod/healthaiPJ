/**
 * POST /api/v1/patients/:id/anonymize
 *
 * Anonymizes all PHI/PII on a patient record while retaining the
 * record shell for statistical purposes. Audit logs are preserved.
 *
 * @route POST /api/v1/patients/:id/anonymize
 * @access Requires authentication and patient:delete permission
 * @returns 204 No Content on success
 *
 * Requirements: 18.3-18.5
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { PatientRetentionService } from "@/services/patients/patient.retention";
import { isPatientError } from "@/services/patients";
import { requirePermission, Resource, Action } from "@/lib/security";
import { extractIpAddress, sanitizeRequestBody } from "@/lib/security";
import { errorResponse, verifyAuth, handleApiError } from "@/lib/api-helpers";
import { z } from "zod";

// =============================================================================
// TYPES & SCHEMAS
// =============================================================================

/** Route context with patient ID parameter */
interface RouteContext {
  params: Promise<{ id: string }>;
}

/** Request body schema for anonymization */
const anonymizeRequestSchema = z.object({
  reason: z.string().min(1).max(500),
});

// =============================================================================
// HANDLER
// =============================================================================

/**
 * Handles POST request for patient anonymization
 *
 * @param request - Incoming HTTP request with reason in body
 * @param context - Route context with patient ID
 * @returns 204 on success, error response on failure
 */
async function handlePost(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const { session } = auth;
  const authzError = await checkPermission(session, request);
  if (authzError) return authzError;

  const { id } = await context.params;
  const rawBody = await request.json();
  const validated = anonymizeRequestSchema.parse(rawBody);
  const sanitized = await sanitizeRequestBody(validated, {
    tenantId: session.tenantId,
    userId: session.userId,
    ipAddress: extractIpAddress(request),
    endpoint: `/api/v1/patients/${id}/anonymize`,
  });

  try {
    await PatientRetentionService.anonymize(
      session.tenantId,
      id,
      sanitized.reason,
    );
    return new Response(null, { status: 204 });
  } catch (error) {
    return handleApiError(error, isPatientError, "Patient Anonymize API");
  }
}

// =============================================================================
// PERMISSION HELPER
// =============================================================================

/**
 * Checks patient:delete permission
 *
 * @param session - Authenticated session
 * @param request - HTTP request for audit context
 * @returns Error response if denied, undefined if allowed
 */
async function checkPermission(
  session: Parameters<ReturnType<typeof requirePermission>>[0],
  request: Request,
): Promise<Response | undefined> {
  const authz = await requirePermission(Resource.PATIENT, Action.DELETE)(
    session,
    request,
  );
  if (!authz.authorized) {
    return errorResponse(authz.error.code, authz.error.message, 403);
  }
  return undefined;
}

// =============================================================================
// EXPORT
// =============================================================================

export const POST = withRateLimit(
  handlePost as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.phiAccess,
);
