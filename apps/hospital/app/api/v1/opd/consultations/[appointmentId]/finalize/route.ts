/**
 * OPD Consultation Finalize API Route
 * Location: apps/hospital/app/api/v1/opd/consultations/[appointmentId]/finalize/route.ts
 *
 * POST — Finalize a consultation (validates required fields, marks complete)
 *
 * Security: RBAC (appointment:update), rate limiting (OPD queue preset)
 *
 * @route POST /api/v1/opd/consultations/:appointmentId/finalize
 * @access Requires authentication and appointment:update permission
 *
 * Requirements: 3.8, 3.10
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { ConsultationService } from "@/services/opd/consultation/consultation.service";
import { isOpdConsultationError } from "@/services/opd/consultation";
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

/** Log prefix for finalize API errors */
const LOG_PREFIX = "OPD Consultation Finalize API";

/** Route params shape for this dynamic route */
interface RouteParams {
  params: Promise<{ appointmentId: string }>;
}

// =============================================================================
// POST — Finalize Consultation
// =============================================================================

/**
 * POST /api/v1/opd/consultations/:appointmentId/finalize
 *
 * Finalizes a consultation after validating that it has a chief complaint
 * and at least one diagnosis. Marks the ConsultationNote as finalized,
 * updates the Appointment status to COMPLETED, and marks the QueueToken
 * as completed.
 *
 * @route POST /api/v1/opd/consultations/:appointmentId/finalize
 * @access Requires authentication and appointment:update permission
 * @returns {ConsultationResponse} Finalized consultation note
 *
 * @example
 * POST /api/v1/opd/consultations/apt_123/finalize
 */
async function handlePost(
  request: Request,
  context: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkUpdatePermission(auth.session, request);
  if (authz) return authz;

  try {
    const { appointmentId } = await context.params;
    const result = await ConsultationService.finalizeConsultation(
      auth.session.tenantId,
      appointmentId,
    );

    return successResponse(result);
  } catch (error) {
    return handleApiError(error, isOpdConsultationError, LOG_PREFIX);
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
 * Checks RBAC permission for consultation finalization (update operation)
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @returns Error response if denied, undefined if authorized
 */
async function checkUpdatePermission(
  session: AuthSession,
  request: Request,
): Promise<Response | undefined> {
  const authz = await requirePermission(Resource.APPOINTMENT, Action.UPDATE)(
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
