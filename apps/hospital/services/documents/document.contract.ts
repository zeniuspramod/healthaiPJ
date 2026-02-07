/**
 * Document Contract
 * Location: apps/hospital/services/documents/document.contract.ts
 *
 * Defines Zod schemas and TypeScript types for the Document Management domain.
 * Single source of truth for request/response shapes.
 * Supports document upload, OCR extraction, verification, and categorization.
 *
 * @module DocumentContract
 */

import { z } from "zod";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Maximum file size in bytes (10MB) */
export const MAX_FILE_SIZE = 10 * 1024 * 1024;

/** Allowed MIME types for document uploads */
export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
] as const;

/** Document type enum values */
export const DOCUMENT_TYPES = [
  "aadhaar",
  "pan",
  "driving_license",
  "passport",
  "insurance_card",
  "lab_report",
  "prescription",
  "other",
] as const;

/** Document category enum values */
export const DOCUMENT_CATEGORIES = [
  "identity",
  "address_proof",
  "insurance",
  "medical",
  "other",
] as const;

/**
 * Maps document types to their default categories for auto-categorization
 *
 * @example
 * ```typescript
 * const category = DOCUMENT_TYPE_CATEGORY_MAP['aadhaar'] // 'identity'
 * ```
 */
export const DOCUMENT_TYPE_CATEGORY_MAP: Record<string, string> = {
  aadhaar: "identity",
  pan: "identity",
  driving_license: "identity",
  passport: "identity",
  insurance_card: "insurance",
  lab_report: "medical",
  prescription: "medical",
  other: "other",
} as const;

/** Document types that contain sensitive information requiring encryption */
export const SENSITIVE_DOCUMENT_TYPES = ["aadhaar", "pan"] as const;

// =============================================================================
// ENUM SCHEMAS
// =============================================================================

/** Document type enum schema */
export const documentTypeEnum = z.enum(DOCUMENT_TYPES);

/** Document category enum schema */
export const documentCategoryEnum = z.enum(DOCUMENT_CATEGORIES);

/** Allowed MIME type enum schema */
export const mimeTypeEnum = z.enum(ALLOWED_MIME_TYPES);

// =============================================================================
// REQUEST SCHEMAS
// =============================================================================

/**
 * Document upload request schema
 *
 * Validates metadata for a document upload. File binary data is handled
 * separately via multipart form data in the API layer.
 *
 * @schema
 */
export const documentUploadRequestSchema = z.object({
  patientId: z.string().min(1, "Patient ID is required"),
  documentType: documentTypeEnum,
  documentName: z.string().min(1, "Document name is required").max(100),
  category: documentCategoryEnum.default("identity"),
});

/**
 * Document update request schema
 *
 * Supports partial updates to document metadata.
 * File URL and OCR data are updated via service methods, not directly.
 *
 * @schema
 */
export const documentUpdateRequestSchema = z.object({
  documentName: z.string().min(1).max(100).optional(),
  documentType: documentTypeEnum.optional(),
  category: documentCategoryEnum.optional(),
  isVerified: z.boolean().optional(),
  verifiedBy: z.string().optional(),
  verificationNotes: z.string().optional(),
});

/**
 * Document verification request schema
 *
 * Validates the payload for marking a document as verified.
 * Supports optional verification notes for audit trail.
 *
 * @schema
 */
export const documentVerifyRequestSchema = z.object({
  verificationNotes: z.string().max(500).optional(),
});

/**
 * Document query schema with filtering
 *
 * @schema
 */
export const documentQuerySchema = z.object({
  category: documentCategoryEnum.optional(),
  documentType: documentTypeEnum.optional(),
  isVerified: z.coerce.boolean().optional(),
});

// =============================================================================
// RESPONSE SCHEMAS
// =============================================================================

/**
 * Document response schema
 *
 * Represents a single patient document with metadata, verification status,
 * and OCR extraction results.
 *
 * @schema
 */
export const documentResponseSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  patientId: z.string(),
  documentType: z.string(),
  documentName: z.string(),
  fileUrl: z.string(),
  fileName: z.string(),
  fileSize: z.number().nullable(),
  mimeType: z.string().nullable(),
  thumbnailUrl: z.string().nullable(),
  extractedData: z.record(z.unknown()).nullable(),
  ocrConfidence: z.number().nullable(),
  isVerified: z.boolean(),
  verifiedBy: z.string().nullable(),
  verifiedAt: z.coerce.date().nullable(),
  verificationNotes: z.string().nullable(),
  isSensitive: z.boolean(),
  category: z.string(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  uploadedBy: z.string().nullable(),
});

/**
 * Document list response schema
 *
 * @schema
 */
export const documentListResponseSchema = z.object({
  data: z.array(documentResponseSchema),
  total: z.number(),
});

/**
 * Document count by category response schema
 *
 * @schema
 */
export const documentCountByCategorySchema = z.record(z.number());

// =============================================================================
// TYPE EXPORTS
// =============================================================================

export type DocumentUploadRequest = z.infer<typeof documentUploadRequestSchema>;
export type DocumentUpdateRequest = z.infer<typeof documentUpdateRequestSchema>;
export type DocumentVerifyRequest = z.infer<typeof documentVerifyRequestSchema>;
export type DocumentQueryParams = z.infer<typeof documentQuerySchema>;
export type DocumentResponse = z.infer<typeof documentResponseSchema>;
export type DocumentListResponse = z.infer<typeof documentListResponseSchema>;
export type DocumentCountByCategory = z.infer<
  typeof documentCountByCategorySchema
>;

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

/**
 * Validates and parses document upload request data
 *
 * @param data - Raw input data to validate
 * @returns Parsed and validated upload request
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const validated = validateDocumentUploadRequest(req.body)
 * ```
 */
export function validateDocumentUploadRequest(
  data: unknown,
): DocumentUploadRequest {
  return documentUploadRequestSchema.parse(data);
}

/**
 * Validates and parses document update request data
 *
 * @param data - Raw input data to validate
 * @returns Parsed and validated update request
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const validated = validateDocumentUpdateRequest(req.body)
 * ```
 */
export function validateDocumentUpdateRequest(
  data: unknown,
): DocumentUpdateRequest {
  return documentUpdateRequestSchema.parse(data);
}

/**
 * Validates and parses document verification request data
 *
 * @param data - Raw input data to validate
 * @returns Parsed and validated verify request
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const validated = validateDocumentVerifyRequest(req.body)
 * ```
 */
export function validateDocumentVerifyRequest(
  data: unknown,
): DocumentVerifyRequest {
  return documentVerifyRequestSchema.parse(data);
}

/**
 * Validates and parses document query parameters
 *
 * @param data - Raw query parameters to validate
 * @returns Parsed and validated query parameters
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const params = validateDocumentQueryParams(searchParams)
 * ```
 */
export function validateDocumentQueryParams(
  data: unknown,
): DocumentQueryParams {
  return documentQuerySchema.parse(data);
}

/**
 * Checks if a MIME type is allowed for document uploads
 *
 * @param mimeType - MIME type string to validate
 * @returns True if the MIME type is in the allowed list
 *
 * @example
 * ```typescript
 * if (!isAllowedMimeType('image/gif')) {
 *   throw new DocumentError(DocumentErrorCodes.VAL_INVALID_FILE_TYPE)
 * }
 * ```
 */
export function isAllowedMimeType(mimeType: string): boolean {
  return (ALLOWED_MIME_TYPES as readonly string[]).includes(mimeType);
}

/**
 * Checks if a file size is within the allowed limit
 *
 * @param sizeInBytes - File size in bytes
 * @returns True if the file size is within MAX_FILE_SIZE
 *
 * @example
 * ```typescript
 * if (!isAllowedFileSize(file.size)) {
 *   throw new DocumentError(DocumentErrorCodes.VAL_FILE_TOO_LARGE)
 * }
 * ```
 */
export function isAllowedFileSize(sizeInBytes: number): boolean {
  return sizeInBytes > 0 && sizeInBytes <= MAX_FILE_SIZE;
}

/**
 * Determines if a document type is sensitive and requires encryption
 *
 * @param documentType - Document type to check
 * @returns True if the document type is in the sensitive list
 *
 * @example
 * ```typescript
 * if (isSensitiveDocumentType('aadhaar')) {
 *   // Encrypt the document at rest
 * }
 * ```
 */
export function isSensitiveDocumentType(documentType: string): boolean {
  return (SENSITIVE_DOCUMENT_TYPES as readonly string[]).includes(documentType);
}

/**
 * Returns the default category for a given document type
 *
 * @param documentType - Document type to look up
 * @returns Default category string, or 'other' if not mapped
 *
 * @example
 * ```typescript
 * const category = getDefaultCategory('aadhaar') // 'identity'
 * ```
 */
export function getDefaultCategory(documentType: string): string {
  return DOCUMENT_TYPE_CATEGORY_MAP[documentType] ?? "other";
}
