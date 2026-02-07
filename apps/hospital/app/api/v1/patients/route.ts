/**
 * Patient API Routes
 * Location: apps/hospital/app/api/v1/patients/route.ts
 *
 * GET  - List patients with pagination, filtering, and sorting
 * POST - Create a new patient (quick, comprehensive, or emergency mode)
 *
 * Security: RBAC (patient:list / patient:create), rate limiting (PHI preset),
 * audit logging (DISHA), input sanitization (OWASP)
 *
 * @route GET /api/v1/patients
 * @route POST /api/v1/patients
 * @access Requires authentication and appropriate patient permissions
 *
 * Requirements: 1.1-1.6, 2.1-2.6, 4.1-4.5, 5.1-5.6
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { PatientService } from "@/services/patients/patient.service";
import {
  validateCreatePatientRequest,
  validateQueryPatientParams,
  isPatientError,
} from "@/services/patients";
import {
  AuditLogger,
  AuditResource,
  extractIpAddress,
  extractUserAgent,
  sanitizeRequestBody,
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
const ENDPOINT = "/api/v1/patients";

/** Error log prefix for this route */
const LOG_PREFIX = "Patient API";

// =============================================================================
// GET - List Patients
// =============================================================================

/**
 * GET /api/v1/patients
 *
 * Lists patients with pagination, filtering by status/type, and sorting.
 * Supports search by free text, phone, registration number, and Aadhaar.
 *
 * @route GET /api/v1/patients
 * @access Requires patient:list permission
 * @returns {PatientListResponse} Paginated patient list with metadata
 *
 * @example
 * GET /api/v1/patients?page=1&pageSize=20&sortBy=createdAt&sortOrder=desc
 * GET /api/v1/patients?phone=9876543210&patientType=vip
 */
async function handleGet(request: Request): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await requirePermission(Resource.PATIENT, Action.LIST)(
    auth.session as Parameters<ReturnType<typeof requirePermission>>[0],
    request,
  );
  if (!authz.authorized) {
    return errorResponse(authz.error.code, authz.error.message, 403, {
      requiredPermission: authz.error.requiredPermission,
    });
  }

  try {
    const params = parseQueryParams(request);
    const result = await PatientService.search(auth.session.tenantId, params);

    await logListAccess(auth.session, request, result.data.length);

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
// POST - Create Patient
// =============================================================================

/**
 * POST /api/v1/patients
 *
 * Creates a new patient record. Supports three registration modes:
 * - quick: Essential fields only, defaults WhatsApp consent to true
 * - comprehensive: All fields for IPD admission
 * - emergency: Minimal fields, generates ER- prefix registration number
 *
 * @route POST /api/v1/patients
 * @access Requires patient:create permission
 * @returns {PatientResponse} Created patient with 201 status
 *
 * @example
 * POST /api/v1/patients
 * { "firstName": "Rahul", "lastName": "Sharma", "phone": "9876543210",
 *   "registrationMode": "quick", ... }
 */
async function handlePost(request: Request): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await requirePermission(Resource.PATIENT, Action.CREATE)(
    auth.session as Parameters<ReturnType<typeof requirePermission>>[0],
    request,
  );
  if (!authz.authorized) {
    return errorResponse(authz.error.code, authz.error.message, 403, {
      requiredPermission: authz.error.requiredPermission,
    });
  }

  try {
    const data = await parseAndSanitizeBody(request, auth.session);
    const result = await PatientService.create(auth.session.tenantId, data);

    await logCreate(auth.session, request, result);

    return successResponse(result, 201);
  } catch (error) {
    return handleApiError(error, isPatientError, LOG_PREFIX);
  }
}

export const POST = withRateLimit(
  handlePost as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.phiAccess,
);

// =============================================================================
// PRIVATE HELPERS
// =============================================================================

/**
 * Parses and validates query parameters from the request URL
 *
 * @param request - Incoming HTTP request
 * @returns Validated query parameters with defaults applied
 */
function parseQueryParams(request: Request) {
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
 * Sanitizes and validates the request body for patient creation
 *
 * @param request - Incoming HTTP request
 * @param session - Authenticated user session
 * @returns Validated patient creation request data
 */
async function parseAndSanitizeBody(
  request: Request,
  session: { tenantId: string; userId: string },
) {
  const rawBody = await request.json();
  const sanitizedBody = await sanitizeRequestBody(rawBody, {
    tenantId: session.tenantId,
    userId: session.userId,
    ipAddress: extractIpAddress(request),
    endpoint: ENDPOINT,
  });

  return validateCreatePatientRequest(sanitizedBody);
}

/**
 * Logs patient list access for DISHA audit compliance
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @param resultCount - Number of patients returned
 */
async function logListAccess(
  session: { tenantId: string; userId: string },
  request: Request,
  resultCount: number,
): Promise<void> {
  await AuditLogger.logPhiRead({
    tenantId: session.tenantId,
    userId: session.userId,
    resource: AuditResource.PATIENT,
    endpoint: ENDPOINT,
    method: "GET",
    ipAddress: extractIpAddress(request),
    userAgent: extractUserAgent(request),
    description: `Listed patients with ${resultCount} results`,
  });
}

/**
 * Logs patient creation for DISHA audit compliance
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @param result - Created patient response (no PII in log)
 */
async function logCreate(
  session: { tenantId: string; userId: string },
  request: Request,
  result: { id: string; registrationNumber: string | null },
): Promise<void> {
  await AuditLogger.logPhiWrite({
    tenantId: session.tenantId,
    userId: session.userId,
    resource: AuditResource.PATIENT,
    resourceId: result.id,
    operation: "create",
    endpoint: ENDPOINT,
    ipAddress: extractIpAddress(request),
    userAgent: extractUserAgent(request),
    newValues: { registrationNumber: result.registrationNumber },
    description: `Created patient: ${result.registrationNumber}`,
  });
}
