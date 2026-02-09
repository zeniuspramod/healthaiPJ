/**
 * Patient Profile Summary API Route
 * Location: apps/hospital/app/api/v1/patients/[id]/profile-summary/route.ts
 *
 * GET - Retrieve 360-degree patient profile summary
 *
 * @route GET /api/v1/patients/:id/profile-summary
 * @access Requires authentication and patient:read permission
 *
 * Requirements: 31.1-31.6, 32.1-32.6, 33.1-33.6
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

/** Log prefix for profile summary errors */
const LOG_PREFIX = "Patient Profile Summary API";

/** Next.js App Router dynamic route params */
interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/v1/patients/:id/profile-summary
 *
 * Retrieves the full 360-degree patient profile summary aggregating
 * latest vitals, insurance policies, recent diagnoses, prescriptions,
 * and social history risk factors.
 *
 * @route GET /api/v1/patients/:id/profile-summary
 * @access Requires patient:read permission
 * @returns Complete profile summary
 *
 * @example
 * GET /api/v1/patients/clx1234abcd/profile-summary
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
    const result = await PatientProfileService.getProfileSummary(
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
