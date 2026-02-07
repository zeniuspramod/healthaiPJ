/**
 * Document Verification API Route
 * Location: apps/hospital/app/api/v1/documents/[documentId]/verify/route.ts
 *
 * PUT - Mark a document as verified by a staff member
 *
 * Security: RBAC (patient:update), rate limiting (PHI preset),
 * audit logging (DISHA), input sanitization (OWASP)
 *
 * @route PUT /api/v1/documents/:documentId/verify
 * @access Requires authentication and patient:update permission
 *
 * Requirements: 8.6
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { DocumentService } from "@/services/documents/document.service";
import { validateDocumentVerifyRequest } from "@/services/documents";
import { handleDocumentError } from "@/services/documents/document.helpers";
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
  params: Promise<{ documentId: string }>;
}

// =============================================================================
// CONSTANTS
// =============================================================================

/** Base API endpoint path for audit logging */
const ENDPOINT_BASE = "/api/v1/documents";

// =============================================================================
// PUT - Verify Document
// =============================================================================

/**
 * PUT /api/v1/documents/:documentId/verify
 *
 * Marks a document as verified by the authenticated staff member.
 * Records the verifier's user ID, timestamp, and optional notes.
 * Logs the verification for DISHA audit compliance.
 *
 * @route PUT /api/v1/documents/:documentId/verify
 * @access Requires patient:update permission
 * @returns Updated document response with verification details
 *
 * @example
 * PUT /api/v1/documents/doc-abc123/verify
 * { "verificationNotes": "Verified against original Aadhaar card" }
 */
async function handlePut(
  request: Request,
  { params }: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkPermission(auth.session, request);
  if (authz) return authz;

  try {
    const { documentId } = await params;
    const data = await parseAndSanitizeBody(request, auth.session, documentId);
    const result = await DocumentService.verify(
      auth.session.tenantId,
      documentId,
      auth.session.userId,
      data.verificationNotes,
    );

    return successResponse(result);
  } catch (error) {
    return handleDocumentError(error);
  }
}

export const PUT = withRateLimit(
  handlePut as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.phiAccess,
);

// =============================================================================
// PRIVATE HELPERS
// =============================================================================

/**
 * Checks RBAC permission for document verification
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @returns Error response if permission denied, undefined if authorized
 */
async function checkPermission(
  session: AuthSession,
  request: Request,
): Promise<Response | undefined> {
  const authz = await requirePermission(Resource.PATIENT, Action.UPDATE)(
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
 * Sanitizes and validates the request body for document verification
 *
 * @param request - Incoming HTTP request
 * @param session - Authenticated user session
 * @param documentId - Document ID being verified
 * @returns Validated document verify request data
 */
async function parseAndSanitizeBody(
  request: Request,
  session: AuthSession,
  documentId: string,
): Promise<ReturnType<typeof validateDocumentVerifyRequest>> {
  const rawBody = await request.json();
  const sanitizedBody = await sanitizeRequestBody(rawBody, {
    tenantId: session.tenantId,
    userId: session.userId,
    ipAddress: extractIpAddress(request),
    endpoint: `${ENDPOINT_BASE}/${documentId}/verify`,
  });

  return validateDocumentVerifyRequest(sanitizedBody);
}
