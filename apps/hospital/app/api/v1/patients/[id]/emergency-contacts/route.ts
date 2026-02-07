/**
 * Emergency Contacts API Routes (List & Create)
 * Location: apps/hospital/app/api/v1/patients/[id]/emergency-contacts/route.ts
 *
 * GET  - List all emergency contacts for a patient (ordered by priority)
 * POST - Create a new emergency contact for a patient
 *
 * Security: RBAC (patient:read / patient:update), rate limiting (PHI preset),
 * audit logging (DISHA), input sanitization (OWASP)
 *
 * @route GET /api/v1/patients/:id/emergency-contacts
 * @route POST /api/v1/patients/:id/emergency-contacts
 * @access Requires authentication and appropriate patient permissions
 *
 * Requirements: 2.3
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { EmergencyContactService } from "@/services/emergency-contacts/emergency-contact.service";
import { validateCreateEmergencyContact } from "@/services/emergency-contacts";
import {
  handleEmergencyContactError,
  EC_ENDPOINT_BASE,
} from "@/services/emergency-contacts/emergency-contact.helpers";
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
// GET - List Emergency Contacts
// =============================================================================

/**
 * GET /api/v1/patients/:id/emergency-contacts
 *
 * Retrieves all active emergency contacts for a patient,
 * ordered by priority ascending (priority 1 first).
 *
 * @route GET /api/v1/patients/:id/emergency-contacts
 * @access Requires patient:read permission
 * @returns Emergency contact list with total count
 *
 * @example
 * GET /api/v1/patients/clx1234abcd/emergency-contacts
 */
async function handleGet(
  request: Request,
  { params }: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkPermission(Action.READ, auth.session, request);
  if (authz) return authz;

  try {
    const { id } = await params;
    const result = await EmergencyContactService.list(
      auth.session.tenantId,
      id,
    );

    return successResponse(result);
  } catch (error) {
    return handleEmergencyContactError(error);
  }
}

export const GET = withRateLimit(
  handleGet as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.phiAccess,
);

// =============================================================================
// POST - Create Emergency Contact
// =============================================================================

/**
 * POST /api/v1/patients/:id/emergency-contacts
 *
 * Creates a new emergency contact for the specified patient.
 * Validates phone format (India), enforces max contact limit,
 * and sanitizes all input fields.
 *
 * @route POST /api/v1/patients/:id/emergency-contacts
 * @access Requires patient:update permission
 * @returns Created emergency contact (201)
 *
 * @example
 * POST /api/v1/patients/clx1234abcd/emergency-contacts
 * { "name": "Priya Sharma", "relationship": "spouse", "phone": "9876543210", "priority": 1 }
 */
async function handlePost(
  request: Request,
  { params }: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkPermission(Action.UPDATE, auth.session, request);
  if (authz) return authz;

  try {
    const { id } = await params;
    const data = await parseAndSanitizeBody(request, auth.session, id);
    const contact = await EmergencyContactService.create(
      auth.session.tenantId,
      id,
      data,
    );

    return successResponse(contact, 201);
  } catch (error) {
    return handleEmergencyContactError(error);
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
 * Checks RBAC permission and returns an error response if denied
 *
 * @param action - Action being performed (READ or UPDATE)
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @returns Error response if permission denied, undefined if authorized
 */
async function checkPermission(
  action: Action,
  session: AuthSession,
  request: Request,
): Promise<Response | undefined> {
  const authz = await requirePermission(Resource.PATIENT, action)(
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
 * Sanitizes and validates the request body for emergency contact creation
 *
 * @param request - Incoming HTTP request
 * @param session - Authenticated user session
 * @param patientId - Patient ID the contact belongs to
 * @returns Validated emergency contact creation data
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
    endpoint: `${EC_ENDPOINT_BASE}/${patientId}/emergency-contacts`,
  });

  return validateCreateEmergencyContact(sanitizedBody);
}
