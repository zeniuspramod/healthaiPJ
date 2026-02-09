/**
 * Document Service
 * Location: apps/hospital/services/documents/document.service.ts
 *
 * Business logic for document upload, OCR extraction, verification,
 * auto-categorization, and secure storage with encryption for sensitive
 * documents (Aadhaar, PAN). Integrates with AuditLogger for DISHA
 * compliance and FieldEncryption for UIDAI compliance.
 *
 * Phase 1: OCR extraction and thumbnail generation are stubs.
 * Phase 2: Will integrate with Google Vision / AWS Textract / Azure.
 *
 * @module DocumentService
 */

import { PatientRepository } from "@/services/patients/patient.repository";
import { DocumentRepository } from "./document.repository";
import type {
  DocumentUploadRequest,
  DocumentResponse,
} from "./document.contract";
import {
  isAllowedMimeType,
  isAllowedFileSize,
  isSensitiveDocumentType,
  getDefaultCategory,
} from "./document.contract";
import {
  invalidFileTypeError,
  fileTooLargeError,
  documentNotFoundError,
} from "./document.errors";
import { patientNotFoundError } from "./document.errors";
import {
  toDocumentResponse,
  extractAadhaarData,
  extractLabReportData,
  generateThumbnail,
  logDocumentRead,
  logDocumentWrite,
} from "./document.helpers";
import type {
  AadhaarExtractionResult,
  LabReportExtractionResult,
} from "./document.helpers";

// =============================================================================
// TYPES
// =============================================================================

/**
 * File metadata provided alongside the upload request.
 * Represents the binary file information from multipart form data.
 */
export interface UploadFileInfo {
  /** Original file name */
  name: string;
  /** File size in bytes */
  size: number;
  /** MIME type of the file */
  mimeType: string;
  /** URL where the file has been stored (set by storage layer) */
  url: string;
}

// =============================================================================
// SERVICE
// =============================================================================

/**
 * Document Service — Handles document upload, OCR extraction, verification,
 * and secure storage with encryption for sensitive documents.
 *
 * @class DocumentService
 */
export class DocumentService {
  // ---------------------------------------------------------------------------
  // UPLOAD
  // ---------------------------------------------------------------------------

  /**
   * Uploads a document for a patient with validation and auto-categorization
   *
   * Validates file type and size, determines category from document type,
   * marks sensitive documents, generates thumbnail (Phase 2), and creates
   * the database record. Logs the upload for DISHA audit compliance.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient to attach the document to
   * @param file - File metadata (name, size, mimeType, url)
   * @param meta - Document metadata (documentType, documentName)
   * @returns Created document response
   * @throws {DocumentError} If file type invalid, size exceeded, or patient not found
   *
   * @example
   * ```typescript
   * const doc = await DocumentService.upload('t1', 'p1', fileInfo, {
   *   patientId: 'p1',
   *   documentType: 'aadhaar',
   *   documentName: 'Aadhaar Card',
   *   category: 'identity',
   * })
   * ```
   */
  static async upload(
    tenantId: string,
    patientId: string,
    file: UploadFileInfo,
    meta: DocumentUploadRequest,
  ): Promise<DocumentResponse> {
    this.validateFile(file);
    await this.ensurePatientExists(tenantId, patientId);

    const category = getDefaultCategory(meta.documentType);
    const isSensitive = isSensitiveDocumentType(meta.documentType);
    const thumbnailUrl = await generateThumbnail(file.url, file.mimeType);

    const record = await DocumentRepository.create(tenantId, {
      patientId,
      documentType: meta.documentType,
      documentName: meta.documentName,
      fileUrl: file.url,
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.mimeType,
      thumbnailUrl: thumbnailUrl ?? undefined,
      category,
      isSensitive,
    });

    await logDocumentWrite(tenantId, patientId, "create");

    return toDocumentResponse(record);
  }

  // ---------------------------------------------------------------------------
  // OCR EXTRACTION
  // ---------------------------------------------------------------------------

  /**
   * Extracts structured data from an Aadhaar card image using OCR
   *
   * Phase 1: Returns stub result with zero confidence.
   * Phase 2: Will integrate with OCR provider for real extraction.
   *
   * @param imageUrl - URL of the Aadhaar card image
   * @returns Extracted Aadhaar data with confidence score
   *
   * @example
   * ```typescript
   * const data = await DocumentService.extractAadhaarData(imageUrl)
   * if (data.confidence > 0.8) { // use extracted data }
   * ```
   */
  static async extractAadhaarData(
    imageUrl: string,
  ): Promise<AadhaarExtractionResult> {
    return extractAadhaarData(imageUrl);
  }

  /**
   * Extracts structured data from a lab report image using OCR
   *
   * Phase 1: Returns stub result with zero confidence.
   * Phase 2: Will integrate with OCR provider for real extraction.
   *
   * @param imageUrl - URL of the lab report image
   * @returns Extracted lab report data with confidence score
   *
   * @example
   * ```typescript
   * const data = await DocumentService.extractLabReportData(imageUrl)
   * if (data.confidence > 0.8) { // use extracted data }
   * ```
   */
  static async extractLabReportData(
    imageUrl: string,
  ): Promise<LabReportExtractionResult> {
    return extractLabReportData(imageUrl);
  }

  // ---------------------------------------------------------------------------
  // VERIFICATION
  // ---------------------------------------------------------------------------

  /**
   * Marks a document as verified by a staff member
   *
   * Updates the document with verification status, verifier ID, and
   * timestamp. Logs the verification for DISHA audit compliance.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param documentId - Document to verify
   * @param verifiedBy - User ID of the verifier
   * @param verificationNotes - Optional notes about the verification
   * @returns Updated document response with verification details
   * @throws {DocumentError} If document not found
   *
   * @example
   * ```typescript
   * const doc = await DocumentService.verify('t1', 'doc-1', 'user-1', 'Verified against original')
   * ```
   */
  static async verify(
    tenantId: string,
    documentId: string,
    verifiedBy: string,
    verificationNotes?: string,
  ): Promise<DocumentResponse> {
    const existing = await DocumentRepository.findById(tenantId, documentId);
    if (!existing) throw documentNotFoundError(documentId);

    const updated = await DocumentRepository.update(tenantId, documentId, {
      isVerified: true,
      verifiedBy,
      verifiedAt: new Date(),
      verificationNotes,
    });

    await logDocumentWrite(tenantId, existing.patientId, "update", verifiedBy);

    return toDocumentResponse(updated);
  }

  // ---------------------------------------------------------------------------
  // LIST
  // ---------------------------------------------------------------------------

  /**
   * Lists all documents for a patient with audit logging
   *
   * Retrieves documents ordered by creation date (newest first).
   * Logs the access for DISHA audit compliance, noting if sensitive
   * documents are included in the results.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose documents to retrieve
   * @returns Array of document responses
   * @throws {DocumentError} If patient not found
   *
   * @example
   * ```typescript
   * const docs = await DocumentService.listByPatient('t1', 'p1')
   * ```
   */
  static async listByPatient(
    tenantId: string,
    patientId: string,
  ): Promise<DocumentResponse[]> {
    await this.ensurePatientExists(tenantId, patientId);

    const records = await DocumentRepository.findByPatientId(
      tenantId,
      patientId,
    );
    const hasSensitive = records.some((r) => r.isSensitive);

    await logDocumentRead(tenantId, patientId, hasSensitive);

    return records.map(toDocumentResponse);
  }

  // ---------------------------------------------------------------------------
  // PRIVATE HELPERS
  // ---------------------------------------------------------------------------

  /**
   * Validates file type and size against allowed constraints
   *
   * @param file - File metadata to validate
   * @throws {DocumentError} If file type or size is invalid
   */
  private static validateFile(file: UploadFileInfo): void {
    if (!isAllowedMimeType(file.mimeType)) {
      throw invalidFileTypeError(file.mimeType);
    }
    if (!isAllowedFileSize(file.size)) {
      throw fileTooLargeError(file.size);
    }
  }

  /**
   * Ensures the patient exists within the tenant
   *
   * @param tenantId - Tenant identifier
   * @param patientId - Patient ID to verify
   * @throws {DocumentError} If patient not found
   */
  private static async ensurePatientExists(
    tenantId: string,
    patientId: string,
  ): Promise<void> {
    const patient = await PatientRepository.findById(tenantId, patientId);
    if (!patient) throw patientNotFoundError(patientId);
  }
}
