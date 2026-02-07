/**
 * OPD Drug Interaction Check API Route
 * Location: apps/hospital/app/api/v1/opd/prescriptions/interactions/route.ts
 *
 * POST — Check drug-drug interactions for a set of medications
 *
 * Security: RBAC (appointment:read), rate limiting (OPD queue preset)
 *
 * @route POST /api/v1/opd/prescriptions/interactions
 * @access Requires authentication and appointment:read permission
 *
 * Requirements: 4.3
 */

import { type NextRequest } from "next/server";
import { z } from "zod";
import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { isOpdPrescriptionError } from "@/services/opd/prescription";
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

/** Log prefix for interaction check API errors */
const LOG_PREFIX = "OPD Drug Interaction API";

// =============================================================================
// VALIDATION
// =============================================================================

/**
 * Request body schema for drug interaction checking
 *
 * @schema
 */
const checkInteractionsSchema = z.object({
  medicationIds: z
    .array(z.string().min(1))
    .min(1, "At least one medication ID is required"),
  currentMedicationIds: z.array(z.string().min(1)).default([]),
});

// =============================================================================
// POST — Check Interactions
// =============================================================================

/**
 * POST /api/v1/opd/prescriptions/interactions
 *
 * Checks drug-drug interactions for a set of medication IDs against
 * each other and against the patient's current medications. Returns
 * interaction details with severity levels.
 *
 * @route POST /api/v1/opd/prescriptions/interactions
 * @access Requires authentication and appointment:read permission
 * @returns {InteractionCheckResult} Interaction check result with details
 *
 * @example
 * POST /api/v1/opd/prescriptions/interactions
 * { "medicationIds": ["med_1", "med_2"], "currentMedicationIds": ["med_3"] }
 */
async function handlePost(request: NextRequest): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkReadPermission(auth.session, request);
  if (authz) return authz;

  try {
    const body = await request.json();
    const data = checkInteractionsSchema.parse(body);

    const result = await PrescriptionService.checkInteractions(
      auth.session.tenantId,
      data.medicationIds,
      data.currentMedicationIds,
    );

    return successResponse(result);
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
 * Checks RBAC permission for interaction check operations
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
