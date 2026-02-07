/**
 * OPD Prescription API Route
 * Location: apps/hospital/app/api/v1/opd/prescriptions/route.ts
 *
 * POST — Create a prescription with medications, interaction checking,
 * drug schedule validation, and billing integration.
 *
 * Security: RBAC (appointment:write), rate limiting (OPD queue preset)
 *
 * @route POST /api/v1/opd/prescriptions
 * @access Requires authentication and appointment:write permission
 *
 * Requirements: 4.1, 4.3, 4.6
 */

import { type NextRequest } from "next/server";
import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { isOpdPrescriptionError } from "@/services/opd/prescription";
import { validateCreatePrescription } from "@/services/opd/prescription";
import { PrescriptionService } from "@/services/opd/prescription/prescription.service";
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

/** Log prefix for prescription API errors */
const LOG_PREFIX = "OPD Prescription API";

// =============================================================================
// POST — Create Prescription
// =============================================================================

/**
 * POST /api/v1/opd/prescriptions
 *
 * Creates a prescription with one or more medications. Performs drug
 * interaction checking, drug schedule validation, creates Prescription
 * records, and triggers billing. Provider favorites are updated
 * best-effort.
 *
 * @route POST /api/v1/opd/prescriptions
 * @access Requires authentication and appointment:write permission
 * @returns {PrescriptionResponse[]} Array of created prescription records
 *
 * @example
 * POST /api/v1/opd/prescriptions
 * {
 *   "appointmentId": "apt_123",
 *   "patientId": "pat_456",
 *   "medications": [{ "medicationName": "Paracetamol", "dosage": "500mg", ... }]
 * }
 */
async function handlePost(request: NextRequest): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkCreatePermission(auth.session, request);
  if (authz) return authz;

  try {
    const body = await request.json();
    const data = validateCreatePrescription(body);

    const records = await PrescriptionService.createPrescription(
      auth.session.tenantId,
      auth.session.userId,
      data,
    );

    return successResponse(records, 201);
  } catch (error) {
    return handleApiError(error, isOpdPrescriptionError, LOG_PREFIX);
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
 * Checks RBAC permission for prescription create operations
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
