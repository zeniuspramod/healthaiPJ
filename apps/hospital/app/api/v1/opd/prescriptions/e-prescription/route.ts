/**
 * OPD E-Prescription Generation API Route
 * Location: apps/hospital/app/api/v1/opd/prescriptions/e-prescription/route.ts
 *
 * POST — Generate a formatted e-prescription document from prescription IDs
 *
 * Security: RBAC (appointment:read), rate limiting (OPD queue preset)
 *
 * @route POST /api/v1/opd/prescriptions/e-prescription
 * @access Requires authentication and appointment:read permission
 *
 * Requirements: 4.7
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

/** Log prefix for e-prescription API errors */
const LOG_PREFIX = "OPD E-Prescription API";

// =============================================================================
// VALIDATION
// =============================================================================

/**
 * Request body schema for e-prescription generation
 *
 * @schema
 */
const generateEPrescriptionSchema = z.object({
  prescriptionIds: z
    .array(z.string().min(1))
    .min(1, "At least one prescription ID is required"),
});

// =============================================================================
// POST — Generate E-Prescription
// =============================================================================

/**
 * POST /api/v1/opd/prescriptions/e-prescription
 *
 * Generates a structured e-prescription document containing patient details,
 * provider details with registration number, all medications with dosage
 * instructions, drug schedule warnings, and a digital signature placeholder.
 *
 * @route POST /api/v1/opd/prescriptions/e-prescription
 * @access Requires authentication and appointment:read permission
 * @returns {EPrescription} Structured e-prescription document
 *
 * @example
 * POST /api/v1/opd/prescriptions/e-prescription
 * { "prescriptionIds": ["rx_001", "rx_002"] }
 */
async function handlePost(request: NextRequest): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkReadPermission(auth.session, request);
  if (authz) return authz;

  try {
    const body = await request.json();
    const data = generateEPrescriptionSchema.parse(body);

    const document = await PrescriptionService.generateEPrescription(
      auth.session.tenantId,
      data.prescriptionIds,
    );

    return successResponse(document);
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
 * Checks RBAC permission for e-prescription generation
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
