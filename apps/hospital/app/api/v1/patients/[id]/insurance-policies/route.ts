/**
 * Patient Insurance Policies API Route
 * Location: apps/hospital/app/api/v1/patients/[id]/insurance-policies/route.ts
 *
 * GET - Retrieve all insurance policies for a patient with expiry warnings
 *
 * @route GET /api/v1/patients/:id/insurance-policies
 * @access Requires authentication and patient:read permission
 *
 * Requirements: 32.1-32.6
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { PatientProfileService } from "@/services/patient-profile/profile.service";
import { isProfileError } from "@/services/patient-profile";
import { requirePermission, Resource, Action } from "@/lib/security";
import {
  successResponse,
  errorResponse,
  verifyAuth,
  handleApiError,
  type AuthSession,
} from "@/lib/api-helpers";

/** Log prefix for insurance policies errors */
const LOG_PREFIX = "Patient Insurance API";

/** Next.js App Router dynamic route params */
interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/v1/patients/:id/insurance-policies
 *
 * Retrieves all insurance policies for a patient, ordered by
 * active status then expiry date. Includes expiry warning flags.
 *
 * @route GET /api/v1/patients/:id/insurance-policies
 * @access Requires patient:read permission
 * @returns Array of insurance policy summaries
 *
 * @example
 * GET /api/v1/patients/clx1234abcd/insurance-policies
 */
async function handleGet(
  request: Request,
  { params }: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkReadPermission(auth.session, request);
  if (authz) return authz;

  try {
    const { id } = await params;
    const result = await PatientProfileService.getInsurancePolicies(
      auth.session.tenantId,
      id,
    );

    return successResponse(result);
  } catch (error) {
    return handleApiError(error, isProfileError, LOG_PREFIX);
  }
}

export const GET = withRateLimit(
  handleGet as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.phiAccess,
);

/**
 * Checks RBAC permission for patient read access
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @returns Error response if denied, undefined if authorized
 */
async function checkReadPermission(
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
