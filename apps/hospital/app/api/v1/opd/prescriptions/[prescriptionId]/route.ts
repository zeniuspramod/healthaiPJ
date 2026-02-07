/**
 * OPD Prescription Detail API Route
 * Location: apps/hospital/app/api/v1/opd/prescriptions/[prescriptionId]/route.ts
 *
 * GET — Fetch prescription details by prescription ID
 *
 * Security: RBAC (appointment:read), rate limiting (OPD queue preset)
 *
 * @route GET /api/v1/opd/prescriptions/:prescriptionId
 * @access Requires authentication and appointment:read permission
 *
 * Requirements: 4.6
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { isOpdPrescriptionError } from "@/services/opd/prescription";
import { PrescriptionRepository } from "@/services/opd/prescription/prescription.repository";
import { requirePermission, Resource, Action } from "@/lib/security";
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

/** Log prefix for prescription detail API errors */
const LOG_PREFIX = "OPD Prescription Detail API";

/** Route params shape for this dynamic route */
interface RouteParams {
  params: Promise<{ prescriptionId: string }>;
}

// =============================================================================
// GET — Prescription Detail
// =============================================================================

/**
 * GET /api/v1/opd/prescriptions/:prescriptionId
 *
 * Returns prescription records matching the given prescription ID.
 * Uses findByIds to fetch the record with tenant isolation.
 *
 * @route GET /api/v1/opd/prescriptions/:prescriptionId
 * @access Requires authentication and appointment:read permission
 * @returns {PrescriptionResponse[]} Prescription records for the given ID
 *
 * @example
 * GET /api/v1/opd/prescriptions/rx_001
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
    const { prescriptionId } = await context.params;
    const records = await PrescriptionRepository.findByIds(
      auth.session.tenantId,
      [prescriptionId],
    );

    if (records.length === 0) {
      return errorResponse(
        "HOSP_OPD_RX_NF_PRESCRIPTION_NOT_FOUND",
        "Prescription not found",
        404,
      );
    }

    return successResponse(records[0]);
  } catch (error) {
    return handleApiError(error, isOpdPrescriptionError, LOG_PREFIX);
  }
}

export const GET = withRateLimit(
  handleGet as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.opdQueue,
);

// =============================================================================
// PRIVATE HELPERS
// =============================================================================

/**
 * Checks RBAC permission for prescription read operations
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
