/**
 * Patient Search API Route
 * Location: apps/hospital/app/api/v1/patients/search/route.ts
 *
 * GET - Search patients by phone, name, Aadhaar, or registration number
 *
 * Security: RBAC (patient:read), rate limiting (PHI preset),
 * audit logging (DISHA), input sanitization (OWASP)
 *
 * @route GET /api/v1/patients/search
 * @access Requires authentication and patient:read permission
 *
 * Requirements: 5.1-5.6
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { PatientService } from "@/services/patients/patient.service";
import {
  validateQueryPatientParams,
  isPatientError,
} from "@/services/patients";
import {
  AuditLogger,
  AuditResource,
  extractIpAddress,
  extractUserAgent,
  requirePermission,
  Resource,
  Action,
} from "@/lib/security";
import {
  successResponse,
  errorResponse,
  verifyAuth,
  handleApiError,
} from "@/lib/api-helpers";

// =============================================================================
// CONSTANTS
// =============================================================================

/** API endpoint path for audit logging */
const ENDPOINT = "/api/v1/patients/search";

/** Error log prefix for this route */
const LOG_PREFIX = "Patient Search API";

// =============================================================================
// GET - Search Patients
// =============================================================================

/**
 * GET /api/v1/patients/search
 *
 * Searches patients by phone, name, Aadhaar (via blind index), or
 * registration number. Returns paginated results sorted by relevance.
 * All search access is logged for DISHA audit compliance.
 *
 * @route GET /api/v1/patients/search
 * @access Requires patient:read permission
 * @returns {PatientListResponse} Paginated search results with metadata
 *
 * @example
 * GET /api/v1/patients/search?phone=9876543210
 * GET /api/v1/patients/search?search=Rahul+Sharma&page=1&pageSize=20
 * GET /api/v1/patients/search?registrationNumber=REG-2025-0001
 * GET /api/v1/patients/search?aadhaarNumber=123456789012
 */
async function handleGet(request: Request): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await requirePermission(Resource.PATIENT, Action.READ)(
    auth.session as Parameters<ReturnType<typeof requirePermission>>[0],
    request,
  );
  if (!authz.authorized) {
    return errorResponse(authz.error.code, authz.error.message, 403, {
      requiredPermission: authz.error.requiredPermission,
    });
  }

  try {
    const params = parseSearchParams(request);
    const result = await PatientService.search(auth.session.tenantId, params);

    await logSearchAccess(auth.session, request, params, result.data.length);

    return successResponse(result);
  } catch (error) {
    return handleApiError(error, isPatientError, LOG_PREFIX);
  }
}

export const GET = withRateLimit(
  handleGet as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.phiAccess,
);

// =============================================================================
// PRIVATE HELPERS
// =============================================================================

/**
 * Parses and validates search query parameters from the request URL
 *
 * @param request - Incoming HTTP request
 * @returns Validated query parameters with defaults applied
 */
function parseSearchParams(request: Request) {
  const { searchParams } = new URL(request.url);

  return validateQueryPatientParams({
    search: searchParams.get("search") || undefined,
    phone: searchParams.get("phone") || undefined,
    registrationNumber: searchParams.get("registrationNumber") || undefined,
    aadhaarNumber: searchParams.get("aadhaarNumber") || undefined,
    patientType: searchParams.get("patientType") || undefined,
    status: searchParams.get("status") || undefined,
    page: searchParams.get("page") || 1,
    pageSize: searchParams.get("pageSize") || 20,
    sortBy: searchParams.get("sortBy") || "createdAt",
    sortOrder: searchParams.get("sortOrder") || "desc",
  });
}

/**
 * Logs patient search access for DISHA audit compliance
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @param params - Search parameters used (no PII in log)
 * @param resultCount - Number of patients returned
 */
async function logSearchAccess(
  session: { tenantId: string; userId: string },
  request: Request,
  params: { search?: string; phone?: string; registrationNumber?: string },
  resultCount: number,
): Promise<void> {
  const searchType = params.phone
    ? "phone"
    : params.registrationNumber
      ? "registrationNumber"
      : params.search
        ? "name"
        : "general";

  await AuditLogger.logPhiRead({
    tenantId: session.tenantId,
    userId: session.userId,
    resource: AuditResource.PATIENT,
    endpoint: ENDPOINT,
    method: "GET",
    ipAddress: extractIpAddress(request),
    userAgent: extractUserAgent(request),
    description: `Patient search (${searchType}) returned ${resultCount} results`,
  });
}
