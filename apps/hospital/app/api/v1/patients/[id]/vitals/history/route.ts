/**
 * Patient Vitals History API Route
 * Location: apps/hospital/app/api/v1/patients/[id]/vitals/history/route.ts
 *
 * GET - Retrieve vitals trend history for a patient
 *
 * @route GET /api/v1/patients/:id/vitals/history
 * @access Requires authentication and patient:read permission
 *
 * Requirements: 31.1-31.6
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

/** Log prefix for vitals history errors */
const LOG_PREFIX = "Patient Vitals History API";

/** Next.js App Router dynamic route params */
interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/v1/patients/:id/vitals/history
 *
 * Retrieves vitals history for trend analysis. Supports optional
 * `limit` query parameter (default: 50).
 *
 * @route GET /api/v1/patients/:id/vitals/history
 * @access Requires patient:read permission
 * @returns Vitals history with total count
 *
 * @example
 * GET /api/v1/patients/clx1234abcd/vitals/history?limit=20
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
    const limit = parseLimitParam(request);
    const result = await PatientProfileService.getVitalsHistory(
      auth.session.tenantId,
      id,
      limit,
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
 * Parses the optional `limit` query parameter
 *
 * @param request - Incoming HTTP request
 * @returns Parsed limit or undefined for default
 */
function parseLimitParam(request: Request): number | undefined {
  const url = new URL(request.url);
  const raw = url.searchParams.get("limit");
  if (!raw) return undefined;

  const parsed = parseInt(raw, 10);
  return isNaN(parsed) ? undefined : Math.min(Math.max(parsed, 1), 100);
}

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
