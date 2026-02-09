/**
 * Patient Document API Routes (Upload & List)
 * Location: apps/hospital/app/api/v1/patients/[id]/documents/route.ts
 *
 * POST - Upload a document for a patient (with OCR extraction)
 * GET  - List all documents for a patient (with optional filters)
 *
 * Security: RBAC (patient:update / patient:read), rate limiting (PHI preset),
 * audit logging (DISHA), input sanitization (OWASP)
 *
 * @route POST /api/v1/patients/:id/documents
 * @route GET /api/v1/patients/:id/documents
 * @access Requires authentication and appropriate patient permissions
 *
 * Requirements: 8.1-8.6, 27.1-27.6
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { DocumentService } from "@/services/documents/document.service";
import type { UploadFileInfo } from "@/services/documents/document.service";
import {
  validateDocumentUploadRequest,
  validateDocumentQueryParams,
} from "@/services/documents";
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
  params: Promise<{ id: string }>;
}

// =============================================================================
// CONSTANTS
// =============================================================================

/** Base API endpoint path for audit logging */
const ENDPOINT_BASE = "/api/v1/patients";

/** Default file URL placeholder for multipart uploads (Phase 2: real storage) */
const PLACEHOLDER_FILE_URL = "/uploads/documents";

// =============================================================================
// POST - Upload Document
// =============================================================================

/**
 * POST /api/v1/patients/:id/documents
 *
 * Uploads a document for a patient. Accepts multipart form data with
 * file binary and metadata fields. Validates file type (PDF/JPEG/PNG)
 * and size (max 10MB). Auto-categorizes by document type.
 *
 * @route POST /api/v1/patients/:id/documents
 * @access Requires patient:update permission
 * @returns Created document response (201)
 *
 * @example
 * POST /api/v1/patients/clx1234abcd/documents
 * Content-Type: multipart/form-data
 * { file: <binary>, documentType: "aadhaar", documentName: "Aadhaar Card" }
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
    const { fileInfo, meta } = await parseMultipartUpload(
      request,
      auth.session,
      id,
    );
    const result = await DocumentService.upload(
      auth.session.tenantId,
      id,
      fileInfo,
      meta,
    );

    return successResponse(result, 201);
  } catch (error) {
    return handleDocumentError(error);
  }
}

export const POST = withRateLimit(
  handlePost as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.phiAccess,
);

// =============================================================================
// GET - List Patient Documents
// =============================================================================

/**
 * GET /api/v1/patients/:id/documents
 *
 * Lists all documents for a patient. Supports optional query filters
 * for category, documentType, and isVerified status.
 *
 * @route GET /api/v1/patients/:id/documents
 * @access Requires patient:read permission
 * @returns Document list with total count
 *
 * @example
 * GET /api/v1/patients/clx1234abcd/documents?category=identity&isVerified=true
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
    const filters = parseQueryFilters(request);
    const result = await DocumentService.listByPatient(
      auth.session.tenantId,
      id,
    );

    const filtered = applyFilters(result, filters);

    return successResponse({ data: filtered, total: filtered.length });
  } catch (error) {
    return handleDocumentError(error);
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
 * Parses multipart form data to extract file info and document metadata
 *
 * Extracts the file binary from the 'file' field and metadata from
 * remaining form fields. Sanitizes metadata before validation.
 *
 * @param request - Incoming HTTP request with multipart form data
 * @param session - Authenticated user session
 * @param patientId - Patient ID the document belongs to
 * @returns Parsed file info and validated document metadata
 */
async function parseMultipartUpload(
  request: Request,
  session: AuthSession,
  patientId: string,
): Promise<{
  fileInfo: UploadFileInfo;
  meta: ReturnType<typeof validateDocumentUploadRequest>;
}> {
  const formData = await request.formData();
  const file = formData.get("file") as File | null;

  const fileInfo = buildFileInfo(file);
  const rawMeta = buildRawMeta(formData, patientId);

  const sanitizedMeta = await sanitizeRequestBody(rawMeta, {
    tenantId: session.tenantId,
    userId: session.userId,
    ipAddress: extractIpAddress(request),
    endpoint: `${ENDPOINT_BASE}/${patientId}/documents`,
  });

  const meta = validateDocumentUploadRequest(sanitizedMeta);

  return { fileInfo, meta };
}

/**
 * Builds file info from the uploaded File object
 *
 * @param file - File from multipart form data (may be null)
 * @returns Structured file info for the DocumentService
 */
function buildFileInfo(file: File | null): UploadFileInfo {
  if (!file) {
    return {
      name: "unknown",
      size: 0,
      mimeType: "application/octet-stream",
      url: PLACEHOLDER_FILE_URL,
    };
  }

  return {
    name: file.name,
    size: file.size,
    mimeType: file.type,
    url: `${PLACEHOLDER_FILE_URL}/${file.name}`,
  };
}

/**
 * Extracts raw metadata fields from multipart form data
 *
 * @param formData - Parsed form data from the request
 * @param patientId - Patient ID from the URL path
 * @returns Raw metadata object for sanitization and validation
 */
function buildRawMeta(
  formData: FormData,
  patientId: string,
): Record<string, unknown> {
  return {
    patientId,
    documentType: formData.get("documentType") ?? undefined,
    documentName: formData.get("documentName") ?? undefined,
    category: formData.get("category") ?? undefined,
  };
}

/**
 * Parses optional query filter parameters from the request URL
 *
 * @param request - Incoming HTTP request
 * @returns Validated document query parameters
 */
function parseQueryFilters(
  request: Request,
): ReturnType<typeof validateDocumentQueryParams> {
  const { searchParams } = new URL(request.url);

  return validateDocumentQueryParams({
    category: searchParams.get("category") || undefined,
    documentType: searchParams.get("documentType") || undefined,
    isVerified: searchParams.get("isVerified") || undefined,
  });
}

/**
 * Applies client-side filters to the document list
 *
 * Filters are applied after retrieval since DocumentService.listByPatient
 * returns all documents. This keeps the service interface simple while
 * supporting query parameter filtering at the API layer.
 *
 * @param documents - Full document list from the service
 * @param filters - Validated query filter parameters
 * @returns Filtered document list
 */
function applyFilters(
  documents: Awaited<ReturnType<typeof DocumentService.listByPatient>>,
  filters: ReturnType<typeof validateDocumentQueryParams>,
): typeof documents {
  let result = documents;

  if (filters.category) {
    result = result.filter((d) => d.category === filters.category);
  }
  if (filters.documentType) {
    result = result.filter((d) => d.documentType === filters.documentType);
  }
  if (filters.isVerified !== undefined) {
    result = result.filter((d) => d.isVerified === filters.isVerified);
  }

  return result;
}
