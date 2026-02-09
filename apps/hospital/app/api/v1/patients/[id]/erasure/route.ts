/**
 * POST /api/v1/patients/:id/erasure
 *
 * Requests erasure of a patient record (DPDP Act compliance).
 * Validates no active appointments exist before marking INACTIVE.
 *
 * @route POST /api/v1/patients/:id/erasure
 * @access Requires authentication and patient:delete permission
 * @returns 204 No Content on success
 *
 * Requirements: 18.1-18.2
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { PatientRetentionService } from "@/services/patients/patient.retention";
import { isPatientError } from "@/services/patients";
import { requirePermission, Resource, Action } from "@/lib/security";
import { errorResponse, verifyAuth, handleApiError } from "@/lib/api-helpers";

// =============================================================================
// TYPES
// =============================================================================

/** Route context with patient ID parameter */
interface RouteContext {
  params: Promise<{ id: string }>;
}

// =============================================================================
// HANDLER
// =============================================================================

/**
 * Handles POST request for patient erasure
 *
 * @param request - Incoming HTTP request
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

  try {
    await PatientRetentionService.requestErasure(session.tenantId, id);
    return new Response(null, { status: 204 });
  } catch (error) {
    return handleApiError(error, isPatientError, "Patient Erasure API");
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
