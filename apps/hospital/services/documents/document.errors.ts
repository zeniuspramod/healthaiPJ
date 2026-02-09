/**
 * Document Errors
 * Location: apps/hospital/services/documents/document.errors.ts
 *
 * Standardized error codes, messages, and error class for the Document domain.
 * Follows DISHA compliance: no PII in error messages.
 *
 * Error Code Pattern: HOSP_DOCUMENT_{CATEGORY}_{SPECIFIC}
 *
 * Categories:
 * - VAL_ (400): Validation errors
 * - NF_  (404): Not found errors
 * - AUTH_ (403): Authorization errors
 * - SYS_ (500): System errors
 *
 * @module DocumentErrors
 */

// =============================================================================
// ERROR CODES
// =============================================================================

export const DocumentErrorCodes = {
  // Validation (400)
  VAL_INVALID_INPUT: "HOSP_DOCUMENT_VAL_INVALID_INPUT",
  VAL_INVALID_FILE_TYPE: "HOSP_DOCUMENT_VAL_INVALID_FILE_TYPE",
  VAL_FILE_TOO_LARGE: "HOSP_DOCUMENT_VAL_FILE_TOO_LARGE",

  // Not Found (404)
  NF_NOT_FOUND: "HOSP_DOCUMENT_NF_NOT_FOUND",
  NF_PATIENT_NOT_FOUND: "HOSP_DOCUMENT_NF_PATIENT_NOT_FOUND",

  // Authorization (403)
  AUTH_PERMISSION_DENIED: "HOSP_DOCUMENT_AUTH_PERMISSION_DENIED",

  // System (500)
  SYS_OCR_FAILED: "HOSP_DOCUMENT_SYS_OCR_FAILED",
  SYS_ENCRYPTION_FAILED: "HOSP_DOCUMENT_SYS_ENCRYPTION_FAILED",
  SYS_THUMBNAIL_FAILED: "HOSP_DOCUMENT_SYS_THUMBNAIL_FAILED",
  SYS_UPLOAD_FAILED: "HOSP_DOCUMENT_SYS_UPLOAD_FAILED",
  SYS_DATABASE_ERROR: "HOSP_DOCUMENT_SYS_DATABASE_ERROR",
} as const;

export type DocumentErrorCode =
  (typeof DocumentErrorCodes)[keyof typeof DocumentErrorCodes];

// =============================================================================
// ERROR MESSAGES (NO PII — DISHA Compliance)
// =============================================================================

export const DocumentErrorMessages: Record<DocumentErrorCode, string> = {
  [DocumentErrorCodes.VAL_INVALID_INPUT]: "Invalid input provided",
  [DocumentErrorCodes.VAL_INVALID_FILE_TYPE]:
    "Invalid file type. Allowed types: PDF, JPEG, PNG",
  [DocumentErrorCodes.VAL_FILE_TOO_LARGE]:
    "File size exceeds the maximum limit of 10MB",
  [DocumentErrorCodes.NF_NOT_FOUND]: "Document not found",
  [DocumentErrorCodes.NF_PATIENT_NOT_FOUND]: "Patient not found",
  [DocumentErrorCodes.AUTH_PERMISSION_DENIED]:
    "Permission denied for document operation",
  [DocumentErrorCodes.SYS_OCR_FAILED]:
    "OCR extraction failed. Please try again or enter data manually",
  [DocumentErrorCodes.SYS_ENCRYPTION_FAILED]: "Document encryption failed",
  [DocumentErrorCodes.SYS_THUMBNAIL_FAILED]: "Thumbnail generation failed",
  [DocumentErrorCodes.SYS_UPLOAD_FAILED]:
    "Document upload failed. Please try again",
  [DocumentErrorCodes.SYS_DATABASE_ERROR]: "Database operation failed",
};

// =============================================================================
// ERROR CLASS
// =============================================================================

/**
 * Document domain error class
 *
 * Provides structured error information with HTTP status code derivation,
 * standard API response formatting, and optional detail metadata.
 *
 * @extends {Error}
 *
 * @example
 * ```typescript
 * throw new DocumentError(
 *   DocumentErrorCodes.NF_NOT_FOUND,
 *   'Document not found'
 * )
 * ```
 */
export class DocumentError extends Error {
  public readonly code: DocumentErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;
  public readonly timestamp: Date;

  /**
   * Creates a new DocumentError instance
   *
   * @param code - Structured error code from DocumentErrorCodes
   * @param message - Human-readable message (defaults to code's standard message)
   * @param details - Optional metadata for debugging (no PII)
   */
  constructor(
    code: DocumentErrorCode,
    message?: string,
    details?: Record<string, unknown>,
  ) {
    super(message || DocumentErrorMessages[code]);
    this.name = "DocumentError";
    this.code = code;
    this.statusCode = DocumentError.deriveStatusCode(code);
    this.details = details;
    this.timestamp = new Date();
    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * Derives HTTP status code from the error code prefix
   *
   * @param code - Document error code
   * @returns HTTP status code
   */
  private static deriveStatusCode(code: DocumentErrorCode): number {
    if (code.includes("_VAL_")) return 400;
    if (code.includes("_NF_")) return 404;
    if (code.includes("_AUTH_")) return 403;
    return 500;
  }

  /**
   * Converts the error to a standard API response format
   *
   * @returns Structured error response object
   */
  toResponse(): {
    success: false;
    error: {
      code: DocumentErrorCode;
      message: string;
      details?: Record<string, unknown>;
      timestamp: string;
    };
  } {
    return {
      success: false,
      error: {
        code: this.code,
        message: this.message,
        details: this.details,
        timestamp: this.timestamp.toISOString(),
      },
    };
  }
}

// =============================================================================
// FACTORY FUNCTIONS
// =============================================================================

/**
 * Creates a document-not-found error
 *
 * @param documentId - Document ID that was not found (safe — not PII)
 * @returns DocumentError with NF_NOT_FOUND code
 */
export function documentNotFoundError(documentId?: string): DocumentError {
  return new DocumentError(
    DocumentErrorCodes.NF_NOT_FOUND,
    "Document not found",
    documentId ? { documentId } : undefined,
  );
}

/**
 * Creates a patient-not-found error for the document context
 *
 * @param patientId - Patient ID that was not found (safe — not PII)
 * @returns DocumentError with NF_PATIENT_NOT_FOUND code
 */
export function patientNotFoundError(patientId?: string): DocumentError {
  return new DocumentError(
    DocumentErrorCodes.NF_PATIENT_NOT_FOUND,
    "Patient not found",
    patientId ? { patientId } : undefined,
  );
}

/**
 * Creates an invalid file type error
 *
 * @param mimeType - The rejected MIME type (safe — not PII)
 * @returns DocumentError with VAL_INVALID_FILE_TYPE code
 */
export function invalidFileTypeError(mimeType?: string): DocumentError {
  return new DocumentError(
    DocumentErrorCodes.VAL_INVALID_FILE_TYPE,
    "Invalid file type. Allowed types: PDF, JPEG, PNG",
    mimeType ? { mimeType } : undefined,
  );
}

/**
 * Creates a file too large error
 *
 * @param fileSize - The rejected file size in bytes (safe — not PII)
 * @returns DocumentError with VAL_FILE_TOO_LARGE code
 */
export function fileTooLargeError(fileSize?: number): DocumentError {
  return new DocumentError(
    DocumentErrorCodes.VAL_FILE_TOO_LARGE,
    "File size exceeds the maximum limit of 10MB",
    fileSize ? { fileSize } : undefined,
  );
}

/**
 * Creates an OCR failure error
 *
 * @param reason - Reason for OCR failure (safe — not PII)
 * @returns DocumentError with SYS_OCR_FAILED code
 */
export function ocrFailedError(reason?: string): DocumentError {
  return new DocumentError(
    DocumentErrorCodes.SYS_OCR_FAILED,
    "OCR extraction failed. Please try again or enter data manually",
    reason ? { reason } : undefined,
  );
}

/**
 * Creates an encryption failure error
 *
 * @param operation - The encryption operation that failed
 * @returns DocumentError with SYS_ENCRYPTION_FAILED code
 */
export function encryptionFailedError(operation?: string): DocumentError {
  return new DocumentError(
    DocumentErrorCodes.SYS_ENCRYPTION_FAILED,
    "Document encryption failed",
    operation ? { operation } : undefined,
  );
}

/**
 * Creates a database error
 *
 * @param operation - The database operation that failed
 * @returns DocumentError with SYS_DATABASE_ERROR code
 */
export function databaseError(operation?: string): DocumentError {
  return new DocumentError(
    DocumentErrorCodes.SYS_DATABASE_ERROR,
    "Database operation failed",
    operation ? { operation } : undefined,
  );
}

// =============================================================================
// TYPE GUARD
// =============================================================================

/**
 * Checks if an unknown error is a DocumentError instance
 *
 * @param error - Unknown error to check
 * @returns True if the error is a DocumentError
 *
 * @example
 * ```typescript
 * try { ... } catch (err) {
 *   if (isDocumentError(err)) {
 *     return NextResponse.json(err.toResponse(), { status: err.statusCode })
 *   }
 * }
 * ```
 */
export function isDocumentError(error: unknown): error is DocumentError {
  return error instanceof DocumentError;
}
