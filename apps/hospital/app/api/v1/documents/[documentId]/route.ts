/**
 * Document Detail API Routes (Get & Delete)
 * Location: apps/hospital/app/api/v1/documents/[documentId]/route.ts
 *
 * GET    - Get document details by ID
 * DELETE - Soft-delete a document (sets isActive to false)
 *
 * Security: RBAC (patient:read / patient:delete), rate limiting (PHI preset),
 * audit logging (DISHA)
 *
 * @route GET /api/v1/documents/:documentId
 * @route DELETE /api/v1/documents/:documentId
 * @access Requires authentication and appropriate patient permissions
 *
 * Requirements: 8.1-8.6, 27.1-27.6
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { DocumentRepository } from "@/services/documents/document.repository";
import { documentNotFoundError } from "@/services/documents/document.errors";
import {
  toDocumentResponse,
  logDocumentRead,
  logDocumentWrite,
  handleDocumentError,
} from "@/services/documents/document.helpers";
import { requirePermission, Resource, Action } from "@/lib/security";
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
// GET - Get Document Details
// =============================================================================

/**
 * GET /api/v1/documents/:documentId
 *
 * Retrieves a single document by ID with full metadata, verification
 * status, and OCR extraction results. Logs access for DISHA compliance.
 *
 * @route GET /api/v1/documents/:documentId
 * @access Requires patient:read permission
 * @returns Document response with full details
 *
 * @example
 * GET /api/v1/documents/doc-abc123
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
    const { documentId } = await params;
    const record = await DocumentRepository.findById(
      auth.session.tenantId,
      documentId,
    );
    if (!record) throw documentNotFoundError(documentId);

    await logDocumentRead(
      auth.session.tenantId,
      record.patientId,
      record.isSensitive,
    );

    return successResponse(toDocumentResponse(record));
  } catch (error) {
    return handleDocumentError(error);
  }
}

export const GET = withRateLimit(
  handleGet as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.phiAccess,
);

// =============================================================================
// DELETE - Soft Delete Document
// =============================================================================

/**
 * DELETE /api/v1/documents/:documentId
 *
 * Soft-deletes a document by setting isActive to false.
 * The record is retained for audit and compliance purposes.
 * Logs the deletion for DISHA audit compliance.
 *
 * @route DELETE /api/v1/documents/:documentId
 * @access Requires patient:delete permission
 * @returns Success message confirming soft deletion
 *
 * @example
 * DELETE /api/v1/documents/doc-abc123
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
    const { documentId } = await params;
    const existing = await DocumentRepository.findById(
      auth.session.tenantId,
      documentId,
    );
    if (!existing) throw documentNotFoundError(documentId);

    await DocumentRepository.delete(auth.session.tenantId, documentId);
    await logDocumentWrite(
      auth.session.tenantId,
      existing.patientId,
      "delete",
      auth.session.userId,
    );

    return successResponse({ message: "Document deleted" });
  } catch (error) {
    return handleDocumentError(error);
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
 * @param action - Action being performed (READ or DELETE)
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
