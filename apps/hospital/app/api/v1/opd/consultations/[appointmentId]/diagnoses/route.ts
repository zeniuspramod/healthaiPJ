/**
 * OPD Consultation Diagnoses API Route
 * Location: apps/hospital/app/api/v1/opd/consultations/[appointmentId]/diagnoses/route.ts
 *
 * POST — Add a diagnosis to a consultation
 * GET  — List diagnoses for a consultation
 *
 * Security: RBAC (appointment:create/read), rate limiting (OPD queue preset),
 * input sanitization (OWASP)
 *
 * @route POST /api/v1/opd/consultations/:appointmentId/diagnoses
 * @route GET /api/v1/opd/consultations/:appointmentId/diagnoses
 * @access Requires authentication and appointment permissions
 *
 * Requirements: 3.5, 3.6
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { ConsultationService } from "@/services/opd/consultation/consultation.service";
import { ConsultationRepository } from "@/services/opd/consultation/consultation.repository";
import {
  validateAddDiagnosis,
  isOpdConsultationError,
} from "@/services/opd/consultation";
import {
  extractIpAddress,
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
// CONSTANTS
// =============================================================================

/** Log prefix for diagnoses API errors */
const LOG_PREFIX = "OPD Diagnoses API";

/** API endpoint base path for sanitization context */
const ENDPOINT_BASE = "/api/v1/opd/consultations";

/** Route params shape for this dynamic route */
interface RouteParams {
  params: Promise<{ appointmentId: string }>;
}

// =============================================================================
// POST — Add Diagnosis
// =============================================================================

/**
 * POST /api/v1/opd/consultations/:appointmentId/diagnoses
 *
 * Adds a diagnosis to the consultation with ICD-10 code, type, and severity.
 * Creates a Diagnosis record linked to the patient and medical record.
 * Updates the provider's diagnosis favorites (best-effort).
 *
 * @route POST /api/v1/opd/consultations/:appointmentId/diagnoses
 * @access Requires authentication and appointment:create permission
 * @returns {DiagnosisResponse} Created diagnosis record
 *
 * @example
 * POST /api/v1/opd/consultations/apt_123/diagnoses
 * { "icd10Code": "E11.9", "diagnosisName": "Type 2 DM", "diagnosisType": "primary" }
 */
async function handlePost(
  request: Request,
  context: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkCreatePermission(auth.session, request);
  if (authz) return authz;

  try {
    const { appointmentId } = await context.params;
    const data = await parseAndValidateDiagnosis(
      request,
      auth.session,
      appointmentId,
    );
    const result = await ConsultationService.addDiagnosis(
      auth.session.tenantId,
      appointmentId,
      data,
    );

    return successResponse(result, 201);
  } catch (error) {
    return handleApiError(error, isOpdConsultationError, LOG_PREFIX);
  }
}

export const POST = withRateLimit(
  handlePost as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.opdQueue,
);

// =============================================================================
// GET — List Diagnoses
// =============================================================================

/**
 * GET /api/v1/opd/consultations/:appointmentId/diagnoses
 *
 * Returns all diagnoses linked to the consultation's patient.
 * Results are ordered by creation date (most recent first).
 *
 * @route GET /api/v1/opd/consultations/:appointmentId/diagnoses
 * @access Requires authentication and appointment:read permission
 * @returns {DiagnosisResponse[]} Array of diagnosis records
 *
 * @example
 * GET /api/v1/opd/consultations/apt_123/diagnoses
 */
async function handleGet(
  request: Request,
  context: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkReadPermission(auth.session, request);
  if (authz) return authz;

  try {
    const { appointmentId } = await context.params;
    const consultation = await ConsultationService.getConsultation(
      auth.session.tenantId,
      appointmentId,
    );
    const diagnoses = await ConsultationRepository.findDiagnosesByAppointment(
      auth.session.tenantId,
      consultation.patientId,
    );

    return successResponse(diagnoses);
  } catch (error) {
    return handleApiError(error, isOpdConsultationError, LOG_PREFIX);
  }
}

export const GET = withRateLimit(
  handleGet as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.opdQueue,
);

// =============================================================================
// PRIVATE HELPERS
// =============================================================================

/**
 * Checks RBAC permission for diagnosis creation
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

/**
 * Checks RBAC permission for diagnosis read operations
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

/**
 * Sanitizes and validates the add diagnosis request body
 *
 * @param request - Incoming HTTP request
 * @param session - Authenticated user session
 * @param appointmentId - Appointment ID from route params
 * @returns Validated add diagnosis data
 */
async function parseAndValidateDiagnosis(
  request: Request,
  session: AuthSession,
  appointmentId: string,
) {
  const rawBody = await request.json();
  const sanitizedBody = await sanitizeRequestBody(rawBody, {
    tenantId: session.tenantId,
    userId: session.userId,
    ipAddress: extractIpAddress(request),
    endpoint: `${ENDPOINT_BASE}/${appointmentId}/diagnoses`,
  });

  return validateAddDiagnosis(sanitizedBody);
}
