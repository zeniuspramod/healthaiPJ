/**
 * Patient API Routes by ID
 * Location: apps/hospital/app/api/v1/patients/[id]/route.ts
 *
 * GET    - Get single patient by ID with contextual warnings
 * PUT    - Update patient with old/new audit trail
 * DELETE - Soft delete patient (sets status to INACTIVE)
 *
 * Security: RBAC (patient:read / patient:update / patient:delete),
 * rate limiting (PHI preset), audit logging (DISHA), input sanitization (OWASP)
 *
 * @route GET /api/v1/patients/:id
 * @route PUT /api/v1/patients/:id
 * @route DELETE /api/v1/patients/:id
 * @access Requires authentication and appropriate patient permissions
 *
 * Requirements: 3.1-3.5, 5.3, 29.1-29.6
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { PatientService } from "@/services/patients/patient.service";
import {
  validateUpdatePatientRequest,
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
  type AuthSession,
} from "@/lib/api-helpers";

// =============================================================================
// TYPES
// =============================================================================

/** Next.js App Router dynamic route params */
interface RouteParams {
  params: Promise<{ id: string }>;
}

// =============================================================================
// CONSTANTS
// =============================================================================

/** Base API endpoint path for audit logging */
const ENDPOINT_BASE = "/api/v1/patients";

/** Error log prefix for this route */
const LOG_PREFIX = "Patient [id] API";

// =============================================================================
// GET - Get Patient by ID
// =============================================================================

/**
 * GET /api/v1/patients/:id
 *
 * Retrieves a single patient by ID. Returns the patient record with
 * profile completeness metrics and contextual validation warnings
 * for all workflows with missing data.
 *
 * @route GET /api/v1/patients/:id
 * @access Requires patient:read permission
 * @returns Patient response with contextual warnings
 *
 * @example
 * GET /api/v1/patients/clx1234abcd
 */
async function handleGet(
  request: Request,
  { params }: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkPermission(
    Resource.PATIENT,
    Action.READ,
    auth.session,
    request,
  );
  if (authz) return authz;

  try {
    const { id } = await params;
    const patient = await PatientService.findById(auth.session.tenantId, id);

    await logPatientAccess(auth.session, request, id, "GET");

    return successResponse(patient);
  } catch (error) {
    return handleApiError(error, isPatientError, LOG_PREFIX);
  }
}

export const GET = withRateLimit(
  handleGet as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.phiAccess,
);

// =============================================================================
// PUT - Update Patient
// =============================================================================

/**
 * PUT /api/v1/patients/:id
 *
 * Updates a patient record with partial data. Logs old/new values
 * in the audit trail for DISHA compliance. Returns the updated patient
 * with contextual validation warnings.
 *
 * @route PUT /api/v1/patients/:id
 * @access Requires patient:update permission
 * @returns Updated patient response with contextual warnings
 *
 * @example
 * PUT /api/v1/patients/clx1234abcd
 * { "allergies": "Penicillin", "chronicConditions": "Type 2 Diabetes" }
 */
async function handlePut(
  request: Request,
  { params }: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkPermission(
    Resource.PATIENT,
    Action.UPDATE,
    auth.session,
    request,
  );
  if (authz) return authz;

  try {
    const { id } = await params;
    const data = await parseAndSanitizeBody(request, auth.session, id);
    const { patient, warnings } = await PatientService.update(
      auth.session.tenantId,
      id,
      data,
    );

    await logPatientAccess(auth.session, request, id, "PUT", "update");

    return successResponse({ ...patient, warnings });
  } catch (error) {
    return handleApiError(error, isPatientError, LOG_PREFIX);
  }
}

export const PUT = withRateLimit(
  handlePut as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.phiAccess,
);

// =============================================================================
// DELETE - Soft Delete Patient
// =============================================================================

/**
 * DELETE /api/v1/patients/:id
 *
 * Soft-deletes a patient by setting status to INACTIVE.
 * The record is retained for audit and compliance purposes.
 *
 * @route DELETE /api/v1/patients/:id
 * @access Requires patient:delete permission
 * @returns Success message confirming soft deletion
 *
 * @example
 * DELETE /api/v1/patients/clx1234abcd
 */
async function handleDelete(
  request: Request,
  { params }: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkPermission(
    Resource.PATIENT,
    Action.DELETE,
    auth.session,
    request,
  );
  if (authz) return authz;

  try {
    const { id } = await params;
    await PatientService.softDelete(auth.session.tenantId, id);

    await logPatientAccess(auth.session, request, id, "DELETE", "delete");

    return successResponse({ message: "Patient record deactivated" });
  } catch (error) {
    return handleApiError(error, isPatientError, LOG_PREFIX);
  }
}

export const DELETE = withRateLimit(
  handleDelete as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.phiAccess,
);

// =============================================================================
// PRIVATE HELPERS
// =============================================================================

/**
 * Checks RBAC permission and returns an error response if denied
 *
 * @param resource - Resource being accessed
 * @param action - Action being performed
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @returns Error response if permission denied, undefined if authorized
 */
async function checkPermission(
  resource: Resource,
  action: Action,
  session: AuthSession,
  request: Request,
): Promise<Response | undefined> {
  const authz = await requirePermission(resource, action)(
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

/**
 * Sanitizes and validates the request body for patient update
 *
 * @param request - Incoming HTTP request
 * @param session - Authenticated user session
 * @param patientId - Patient ID being updated
 * @returns Validated patient update request data
 */
async function parseAndSanitizeBody(
  request: Request,
  session: AuthSession,
  patientId: string,
) {
  const rawBody = await request.json();
  const sanitizedBody = await sanitizeRequestBody(rawBody, {
    tenantId: session.tenantId,
    userId: session.userId,
    ipAddress: extractIpAddress(request),
    endpoint: `${ENDPOINT_BASE}/${patientId}`,
  });

  return validateUpdatePatientRequest(sanitizedBody);
}

/**
 * Builds the endpoint path for a specific patient ID
 *
 * @param patientId - Patient ID
 * @returns Full endpoint path string
 */
function buildEndpoint(patientId: string): string {
  return `${ENDPOINT_BASE}/${patientId}`;
}

/**
 * Logs a patient operation for DISHA audit compliance
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @param patientId - Patient ID being accessed
 * @param method - HTTP method ('GET' for read, 'PUT'/'DELETE' for write)
 * @param operation - Write operation type (required for PUT/DELETE)
 */
async function logPatientAccess(
  session: AuthSession,
  request: Request,
  patientId: string,
  method: "GET" | "PUT" | "DELETE",
  operation?: "update" | "delete",
): Promise<void> {
  const baseParams = {
    tenantId: session.tenantId,
    userId: session.userId,
    resource: AuditResource.PATIENT,
    resourceId: patientId,
    endpoint: buildEndpoint(patientId),
    ipAddress: extractIpAddress(request),
    userAgent: extractUserAgent(request),
  };

  if (method === "GET") {
    await AuditLogger.logPhiRead({
      ...baseParams,
      method: "GET",
      description: `Retrieved patient profile: ${patientId}`,
    });
    return;
  }

  await AuditLogger.logPhiWrite({
    ...baseParams,
    operation: operation ?? "update",
    description: `${operation === "delete" ? "Soft-deleted" : "Updated"} patient: ${patientId}`,
  });
}
