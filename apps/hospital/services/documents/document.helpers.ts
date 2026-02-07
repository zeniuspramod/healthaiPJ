/**
 * Document Helpers
 * Location: apps/hospital/services/documents/document.helpers.ts
 *
 * Shared response mapping, OCR extraction stubs, thumbnail generation,
 * and audit logging utilities for the Document Management domain.
 * Extracted to keep service and route files under size limits.
 *
 * @module DocumentHelpers
 */

import { AuditLogger, AuditResource } from "@/lib/security";
import { ZodError } from "zod";
import { isDocumentError } from "./document.errors";
import type { DocumentRecord } from "./document.repository";
import type { DocumentResponse } from "./document.contract";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Error log prefix for document API routes */
export const DOC_LOG_PREFIX = "Document API";

/** Fields accessed when reading documents (for audit logging) */
const DOCUMENT_FIELDS = ["document"] as const;

/** Fields accessed when reading sensitive documents (for audit logging) */
const SENSITIVE_DOCUMENT_FIELDS = ["document", "sensitiveDocument"] as const;

// =============================================================================
// OCR EXTRACTION TYPES
// =============================================================================

/**
 * Result of Aadhaar card OCR extraction
 *
 * Contains structured data extracted from an Aadhaar card image.
 * Phase 2 will integrate actual OCR; Phase 1 returns stub data.
 */
export interface AadhaarExtractionResult {
  name: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  aadhaarNumber: string | null;
  address: string | null;
  confidence: number;
}

/**
 * Result of lab report OCR extraction
 *
 * Contains structured data extracted from a lab report image.
 * Phase 2 will integrate actual OCR; Phase 1 returns stub data.
 */
export interface LabReportExtractionResult {
  testResults: LabTestResult[];
  labName: string | null;
  reportDate: string | null;
  confidence: number;
}

/**
 * Individual lab test result extracted from OCR
 */
export interface LabTestResult {
  testName: string;
  value: string;
  unit: string | null;
  referenceRange: string | null;
}

// =============================================================================
// RESPONSE MAPPER
// =============================================================================

/**
 * Maps a database document record to the API response shape
 *
 * @param record - Document record from the database
 * @returns Formatted document response
 *
 * @example
 * ```typescript
 * const response = toDocumentResponse(dbRecord)
 * ```
 */
export function toDocumentResponse(record: DocumentRecord): DocumentResponse {
  return {
    id: record.id,
    tenantId: record.tenantId,
    patientId: record.patientId,
    documentType: record.documentType,
    documentName: record.documentName,
    fileUrl: record.fileUrl,
    fileName: record.fileName,
    fileSize: record.fileSize,
    mimeType: record.mimeType,
    thumbnailUrl: record.thumbnailUrl,
    extractedData: record.extractedData as Record<string, unknown> | null,
    ocrConfidence: record.ocrConfidence,
    isVerified: record.isVerified,
    verifiedBy: record.verifiedBy,
    verifiedAt: record.verifiedAt,
    verificationNotes: record.verificationNotes,
    isSensitive: record.isSensitive,
    category: record.category,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    uploadedBy: record.uploadedBy,
  };
}

// =============================================================================
// OCR EXTRACTION STUBS (Phase 2 integration)
// =============================================================================

/**
 * Extracts structured data from an Aadhaar card image using OCR
 *
 * Phase 1: Returns a stub result indicating OCR is not yet integrated.
 * Phase 2: Will integrate with Google Vision / AWS Textract / Azure Form Recognizer.
 *
 * @param _imageUrl - URL of the Aadhaar card image (unused in Phase 1)
 * @returns Stub extraction result with zero confidence
 *
 * @example
 * ```typescript
 * const result = await extractAadhaarData('https://storage.example.com/aadhaar.jpg')
 * if (result.confidence > 0.8) { // Phase 2: use extracted data }
 * ```
 */
export async function extractAadhaarData(
  _imageUrl: string,
): Promise<AadhaarExtractionResult> {
  return {
    name: null,
    dateOfBirth: null,
    gender: null,
    aadhaarNumber: null,
    address: null,
    confidence: 0,
  };
}

/**
 * Extracts structured data from a lab report image using OCR
 *
 * Phase 1: Returns a stub result indicating OCR is not yet integrated.
 * Phase 2: Will integrate with Google Vision / AWS Textract / Azure Form Recognizer.
 *
 * @param _imageUrl - URL of the lab report image (unused in Phase 1)
 * @returns Stub extraction result with zero confidence
 *
 * @example
 * ```typescript
 * const result = await extractLabReportData('https://storage.example.com/report.jpg')
 * if (result.confidence > 0.8) { // Phase 2: use extracted data }
 * ```
 */
export async function extractLabReportData(
  _imageUrl: string,
): Promise<LabReportExtractionResult> {
  return {
    testResults: [],
    labName: null,
    reportDate: null,
    confidence: 0,
  };
}

// =============================================================================
// THUMBNAIL GENERATION STUB (Phase 2 integration)
// =============================================================================

/**
 * Generates a thumbnail for an uploaded document
 *
 * Phase 1: Returns null — actual thumbnail generation depends on
 * an image processing library (e.g., sharp) to be integrated in Phase 2.
 *
 * @param _fileUrl - URL of the uploaded file (unused in Phase 1)
 * @param _mimeType - MIME type of the file (unused in Phase 1)
 * @returns null in Phase 1; thumbnail URL string in Phase 2
 *
 * @example
 * ```typescript
 * const thumbnailUrl = await generateThumbnail(fileUrl, 'image/jpeg')
 * ```
 */
export async function generateThumbnail(
  _fileUrl: string,
  _mimeType: string,
): Promise<string | null> {
  return null;
}

// =============================================================================
// AUDIT LOGGING
// =============================================================================

/**
 * Logs a read access to patient documents for DISHA audit compliance
 *
 * @param tenantId - Tenant identifier
 * @param patientId - Patient whose documents were accessed
 * @param isSensitive - Whether sensitive documents were accessed
 *
 * @example
 * ```typescript
 * await logDocumentRead('tenant-1', 'patient-1', false)
 * ```
 */
export async function logDocumentRead(
  tenantId: string,
  patientId: string,
  isSensitive: boolean,
): Promise<void> {
  await AuditLogger.logPhiRead({
    tenantId,
    resource: AuditResource.DOCUMENT,
    resourceId: patientId,
    fieldsAccessed: isSensitive
      ? [...SENSITIVE_DOCUMENT_FIELDS]
      : [...DOCUMENT_FIELDS],
    description: `Documents viewed for patient: ${patientId}`,
  });
}

/**
 * Logs a write operation on patient documents for DISHA audit compliance
 *
 * @param tenantId - Tenant identifier
 * @param patientId - Patient whose documents were modified
 * @param operation - Type of write operation performed
 * @param userId - User who performed the operation
 *
 * @example
 * ```typescript
 * await logDocumentWrite('tenant-1', 'patient-1', 'create', 'user-1')
 * ```
 */
export async function logDocumentWrite(
  tenantId: string,
  patientId: string,
  operation: "create" | "update" | "delete",
  userId?: string,
): Promise<void> {
  await AuditLogger.logPhiWrite({
    tenantId,
    userId,
    resource: AuditResource.DOCUMENT,
    resourceId: patientId,
    operation,
    description: `Document ${operation}d for patient: ${patientId}`,
  });
}

// =============================================================================
// API ERROR HANDLER
// =============================================================================

/**
 * Handles errors from the Document domain in API routes.
 * Returns domain-specific error responses for DocumentError instances,
 * Zod validation errors, and a generic 500 response for unexpected errors.
 *
 * @param error - Unknown error from try/catch
 * @returns Standardized error Response
 *
 * @example
 * ```typescript
 * catch (error) {
 *   return handleDocumentError(error)
 * }
 * ```
 */
export function handleDocumentError(error: unknown): Response {
  if (isDocumentError(error)) {
    return Response.json(error.toResponse(), { status: error.statusCode });
  }

  if (error instanceof ZodError) {
    return Response.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid input",
          details: error.errors,
          timestamp: new Date().toISOString(),
        },
      },
      { status: 400 },
    );
  }

  console.error(`${DOC_LOG_PREFIX} Error:`, error);
  return Response.json(
    {
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred",
        timestamp: new Date().toISOString(),
      },
    },
    { status: 500 },
  );
}
