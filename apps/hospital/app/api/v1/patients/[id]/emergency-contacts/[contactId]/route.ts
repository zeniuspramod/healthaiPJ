/**
 * Emergency Contact API Routes by ID (Get, Update, Delete)
 * Location: apps/hospital/app/api/v1/patients/[id]/emergency-contacts/[contactId]/route.ts
 *
 * GET    - Get a single emergency contact by ID
 * PUT    - Update an emergency contact
 * DELETE - Soft-delete an emergency contact (validates priority-1 retention)
 *
 * Security: RBAC (patient:read / patient:update / patient:delete),
 * rate limiting (PHI preset), audit logging (DISHA), input sanitization (OWASP)
 *
 * @route GET /api/v1/patients/:id/emergency-contacts/:contactId
 * @route PUT /api/v1/patients/:id/emergency-contacts/:contactId
 * @route DELETE /api/v1/patients/:id/emergency-contacts/:contactId
 * @access Requires authentication and appropriate patient permissions
 *
 * Requirements: 2.3
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { EmergencyContactService } from "@/services/emergency-contacts/emergency-contact.service";
import { validateUpdateEmergencyContact } from "@/services/emergency-contacts";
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
  params: Promise<{ id: string; contactId: string }>;
}

// =============================================================================
// GET - Get Emergency Contact by ID
// =============================================================================

/**
 * GET /api/v1/patients/:id/emergency-contacts/:contactId
 *
 * Retrieves a single emergency contact by its unique identifier.
 *
 * @route GET /api/v1/patients/:id/emergency-contacts/:contactId
 * @access Requires patient:read permission
 * @returns Single emergency contact response
 *
 * @example
 * GET /api/v1/patients/clx1234abcd/emergency-contacts/clx5678efgh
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
    const { contactId } = await params;
    const contact = await EmergencyContactService.findById(
      auth.session.tenantId,
      contactId,
    );

    return successResponse(contact);
  } catch (error) {
    return handleEmergencyContactError(error);
  }
}

export const GET = withRateLimit(
  handleGet as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.phiAccess,
);

// =============================================================================
// PUT - Update Emergency Contact
// =============================================================================

/**
 * PUT /api/v1/patients/:id/emergency-contacts/:contactId
 *
 * Updates an existing emergency contact with partial data.
 * Validates phone format (India) and sanitizes all input fields.
 *
 * @route PUT /api/v1/patients/:id/emergency-contacts/:contactId
 * @access Requires patient:update permission
 * @returns Updated emergency contact response
 *
 * @example
 * PUT /api/v1/patients/clx1234abcd/emergency-contacts/clx5678efgh
 * { "phone": "9876543211" }
 */
async function handlePut(
  request: Request,
  { params }: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkPermission(Action.UPDATE, auth.session, request);
  if (authz) return authz;

  try {
    const { id, contactId } = await params;
    const data = await parseAndSanitizeBody(
      request,
      auth.session,
      id,
      contactId,
    );
    const contact = await EmergencyContactService.update(
      auth.session.tenantId,
      contactId,
      data,
    );

    return successResponse(contact);
  } catch (error) {
    return handleEmergencyContactError(error);
  }
}

export const PUT = withRateLimit(
  handlePut as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.phiAccess,
);

// =============================================================================
// DELETE - Soft Delete Emergency Contact
// =============================================================================

/**
 * DELETE /api/v1/patients/:id/emergency-contacts/:contactId
 *
 * Soft-deletes an emergency contact by setting isActive to false.
 * Validates that deleting this contact does not remove the last
 * priority-1 contact (required for IPD workflow).
 *
 * @route DELETE /api/v1/patients/:id/emergency-contacts/:contactId
 * @access Requires patient:delete permission
 * @returns Success message confirming soft deletion
 *
 * @example
 * DELETE /api/v1/patients/clx1234abcd/emergency-contacts/clx5678efgh
 */
async function handleDelete(
  request: Request,
  { params }: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkPermission(Action.DELETE, auth.session, request);
  if (authz) return authz;

  try {
    const { contactId } = await params;
    await EmergencyContactService.delete(auth.session.tenantId, contactId);

    return successResponse({ message: "Emergency contact deactivated" });
  } catch (error) {
    return handleEmergencyContactError(error);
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
 * @param action - Action being performed (READ, UPDATE, or DELETE)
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
 * Sanitizes and validates the request body for emergency contact update
 *
 * @param request - Incoming HTTP request
 * @param session - Authenticated user session
 * @param patientId - Patient ID the contact belongs to
 * @param contactId - Contact ID being updated
 * @returns Validated emergency contact update data
 */
async function parseAndSanitizeBody(
  request: Request,
  session: AuthSession,
  patientId: string,
  contactId: string,
) {
  const rawBody = await request.json();
  const sanitizedBody = await sanitizeRequestBody(rawBody, {
    tenantId: session.tenantId,
    userId: session.userId,
    ipAddress: extractIpAddress(request),
    endpoint: `${EC_ENDPOINT_BASE}/${patientId}/emergency-contacts/${contactId}`,
  });

  return validateUpdateEmergencyContact(sanitizedBody);
}
