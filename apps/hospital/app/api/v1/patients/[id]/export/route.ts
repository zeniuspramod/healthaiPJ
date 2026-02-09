/**
 * GET /api/v1/patients/:id/export
 *
 * Exports all patient data in machine-readable JSON format
 * for DPDP Act right-to-data-portability compliance.
 *
 * @route GET /api/v1/patients/:id/export
 * @access Requires authentication and patient:read permission
 * @returns {PatientDataExport} JSON export of patient data
 *
 * Requirements: 18.6
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { PatientRetentionService } from "@/services/patients/patient.retention";
import { isPatientError } from "@/services/patients";
import { requirePermission, Resource, Action } from "@/lib/security";
import {
  successResponse,
  errorResponse,
  verifyAuth,
  handleApiError,
} from "@/lib/api-helpers";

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
 * Handles GET request for patient data export
 *
 * @param request - Incoming HTTP request
 * @param context - Route context with patient ID
 * @returns Patient data export JSON
 */
async function handleGet(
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
    const exportData = await PatientRetentionService.exportData(
      session.tenantId,
      id,
    );
    return successResponse(exportData);
  } catch (error) {
    return handleApiError(error, isPatientError, "Patient Export API");
  }
}

// =============================================================================
// PERMISSION HELPER
// =============================================================================

/**
 * Checks patient:read permission
 *
 * @param session - Authenticated session
 * @param request - HTTP request for audit context
 * @returns Error response if denied, undefined if allowed
 */
async function checkPermission(
  session: Parameters<ReturnType<typeof requirePermission>>[0],
  request: Request,
): Promise<Response | undefined> {
  const authz = await requirePermission(Resource.PATIENT, Action.READ)(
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

export const GET = withRateLimit(
  handleGet as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.phiAccess,
);
