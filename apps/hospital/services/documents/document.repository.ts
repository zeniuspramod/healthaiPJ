/**
 * Document Repository
 * Location: apps/hospital/services/documents/document.repository.ts
 *
 * Data access layer for the Document Management domain.
 * Manages PatientDocument records with CRUD operations.
 * CRUD only — no business logic. Tenant isolation enforced on all queries.
 *
 * @module DocumentRepository
 */

import { getHospitalTenantContext } from "@healthai/database";
import type { DocumentQueryParams } from "./document.contract";
import { databaseError } from "./document.errors";

// =============================================================================
// TYPES
// =============================================================================

/** Document record as returned from the database */
export interface DocumentRecord {
  id: string;
  tenantId: string;
  patientId: string;
  documentType: string;
  documentName: string;
  documentNumber: string | null;
  issueDate: Date | null;
  expiryDate: Date | null;
  issuingAuthority: string | null;
  fileUrl: string;
  fileName: string;
  fileSize: number | null;
  mimeType: string | null;
  thumbnailUrl: string | null;
  isVerified: boolean;
  verifiedBy: string | null;
  verifiedAt: Date | null;
  verificationNotes: string | null;
  extractedData: Record<string, JsonValue> | null;
  ocrConfidence: number | null;
  category: string;
  isActive: boolean;
  isPrimary: boolean;
  isSensitive: boolean;
  accessLog: Record<string, JsonValue> | null;
  uploadedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * JSON-compatible value type for Prisma Json fields.
 * Mirrors Prisma's InputJsonValue without importing generated types directly.
 */
type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

/** Data shape for creating a new document record */
export interface CreateDocumentData {
  patientId: string;
  documentType: string;
  documentName: string;
  fileUrl: string;
  fileName: string;
  fileSize?: number;
  mimeType?: string;
  thumbnailUrl?: string;
  category: string;
  isSensitive?: boolean;
  extractedData?: Record<string, JsonValue>;
  ocrConfidence?: number;
  uploadedBy?: string;
}

/** Data shape for updating a document record */
export interface UpdateDocumentData {
  documentName?: string;
  documentType?: string;
  category?: string;
  thumbnailUrl?: string;
  extractedData?: Record<string, JsonValue>;
  ocrConfidence?: number;
  isVerified?: boolean;
  verifiedBy?: string;
  verifiedAt?: Date;
  verificationNotes?: string;
}

/** Category count result from groupBy query */
interface CategoryCount {
  category: string;
  _count: { id: number };
}

// =============================================================================
// REPOSITORY
// =============================================================================

/**
 * Document Repository — Data access layer for patient document operations
 *
 * Manages PatientDocument records with full CRUD, filtering by category
 * and type, and aggregation by category. Tenant isolation enforced on
 * all queries via tenantId filter.
 *
 * @class DocumentRepository
 */
export class DocumentRepository {
  // ---------------------------------------------------------------------------
  // CREATE
  // ---------------------------------------------------------------------------

  /**
   * Creates a new document record for a patient
   *
   * @param tenantId - Tenant identifier for isolation
   * @param data - Document creation data including file metadata
   * @returns Created document record
   * @throws {DocumentError} If database operation fails
   *
   * @example
   * ```typescript
   * const doc = await DocumentRepository.create('t1', {
   *   patientId: 'p1',
   *   documentType: 'aadhaar',
   *   documentName: 'Aadhaar Card',
   *   fileUrl: 'https://storage.example.com/doc.pdf',
   *   fileName: 'aadhaar.pdf',
   *   category: 'identity',
   * })
   * ```
   */
  static async create(
    tenantId: string,
    data: CreateDocumentData,
  ): Promise<DocumentRecord> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      return (await db.patientDocument.create({
        data: {
          tenantId,
          patientId: data.patientId,
          documentType: data.documentType,
          documentName: data.documentName,
          fileUrl: data.fileUrl,
          fileName: data.fileName,
          fileSize: data.fileSize ?? null,
          mimeType: data.mimeType ?? null,
          thumbnailUrl: data.thumbnailUrl ?? null,
          category: data.category,
          isSensitive: data.isSensitive ?? false,
          extractedData: data.extractedData ?? undefined,
          ocrConfidence: data.ocrConfidence ?? null,
          uploadedBy: data.uploadedBy ?? null,
        },
      })) as unknown as DocumentRecord;
    } catch (error) {
      throw databaseError("create");
    }
  }

  // ---------------------------------------------------------------------------
  // READ
  // ---------------------------------------------------------------------------

  /**
   * Finds a document by ID with tenant isolation
   *
   * @param tenantId - Tenant identifier for isolation
   * @param documentId - Document ID to look up
   * @returns Document record or null if not found
   * @throws {DocumentError} If database operation fails
   *
   * @example
   * ```typescript
   * const doc = await DocumentRepository.findById('t1', 'doc-123')
   * ```
   */
  static async findById(
    tenantId: string,
    documentId: string,
  ): Promise<DocumentRecord | null> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      return (await db.patientDocument.findFirst({
        where: { id: documentId, tenantId, isActive: true },
      })) as unknown as DocumentRecord | null;
    } catch (error) {
      throw databaseError("findById");
    }
  }

  /**
   * Finds all documents for a patient with optional filtering
   *
   * Returns documents ordered by creation date descending (newest first).
   * Supports filtering by category, document type, and verification status.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose documents to retrieve
   * @param filters - Optional query filters (category, documentType, isVerified)
   * @returns Array of document records matching the criteria
   * @throws {DocumentError} If database operation fails
   *
   * @example
   * ```typescript
   * const docs = await DocumentRepository.findByPatientId('t1', 'p1', {
   *   category: 'identity',
   * })
   * ```
   */
  static async findByPatientId(
    tenantId: string,
    patientId: string,
    filters?: DocumentQueryParams,
  ): Promise<DocumentRecord[]> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      const where: Record<string, unknown> = {
        tenantId,
        patientId,
        isActive: true,
      };

      if (filters?.category) {
        where.category = filters.category;
      }
      if (filters?.documentType) {
        where.documentType = filters.documentType;
      }
      if (filters?.isVerified !== undefined) {
        where.isVerified = filters.isVerified;
      }

      return (await db.patientDocument.findMany({
        where,
        orderBy: { createdAt: "desc" },
      })) as unknown as DocumentRecord[];
    } catch (error) {
      throw databaseError("findByPatientId");
    }
  }

  // ---------------------------------------------------------------------------
  // UPDATE
  // ---------------------------------------------------------------------------

  /**
   * Updates a document record with tenant isolation
   *
   * Only updates provided fields — omitted fields retain their current values.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param documentId - Document ID to update
   * @param data - Partial document data to update
   * @returns Updated document record
   * @throws {DocumentError} If database operation fails
   *
   * @example
   * ```typescript
   * const doc = await DocumentRepository.update('t1', 'doc-123', {
   *   isVerified: true,
   *   verifiedBy: 'user-456',
   *   verifiedAt: new Date(),
   * })
   * ```
   */
  static async update(
    tenantId: string,
    documentId: string,
    data: UpdateDocumentData,
  ): Promise<DocumentRecord> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      const { extractedData, ...rest } = data;
      const updatePayload: Record<string, unknown> = { ...rest };

      if (extractedData !== undefined) {
        updatePayload.extractedData = extractedData;
      }

      await db.patientDocument.updateMany({
        where: { id: documentId, tenantId },
        data: updatePayload,
      });

      return (await db.patientDocument.findFirst({
        where: { id: documentId, tenantId },
      })) as unknown as DocumentRecord;
    } catch (error) {
      throw databaseError("update");
    }
  }

  // ---------------------------------------------------------------------------
  // DELETE
  // ---------------------------------------------------------------------------

  /**
   * Soft-deletes a document by setting isActive to false
   *
   * Documents are never physically deleted to maintain audit trail.
   * Sets isActive to false so the document is excluded from queries.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param documentId - Document ID to soft-delete
   * @returns Soft-deleted document record
   * @throws {DocumentError} If database operation fails
   *
   * @example
   * ```typescript
   * const doc = await DocumentRepository.delete('t1', 'doc-123')
   * ```
   */
  static async delete(
    tenantId: string,
    documentId: string,
  ): Promise<DocumentRecord> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      await db.patientDocument.updateMany({
        where: { id: documentId, tenantId },
        data: { isActive: false },
      });

      return (await db.patientDocument.findFirst({
        where: { id: documentId, tenantId },
      })) as unknown as DocumentRecord;
    } catch (error) {
      throw databaseError("delete");
    }
  }

  // ---------------------------------------------------------------------------
  // AGGREGATION
  // ---------------------------------------------------------------------------

  /**
   * Counts documents by category for a patient
   *
   * Returns a record mapping category names to document counts.
   * Only counts active (non-deleted) documents.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose documents to count
   * @returns Record mapping category to count (e.g., { identity: 2, medical: 3 })
   * @throws {DocumentError} If database operation fails
   *
   * @example
   * ```typescript
   * const counts = await DocumentRepository.countByCategory('t1', 'p1')
   * // { identity: 2, medical: 3, insurance: 1 }
   * ```
   */
  static async countByCategory(
    tenantId: string,
    patientId: string,
  ): Promise<Record<string, number>> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      const groups = (await db.patientDocument.groupBy({
        by: ["category"],
        where: { tenantId, patientId, isActive: true },
        _count: { id: true },
      })) as unknown as CategoryCount[];

      const counts: Record<string, number> = {};
      for (const group of groups) {
        counts[group.category] = group._count.id;
      }

      return counts;
    } catch (error) {
      throw databaseError("countByCategory");
    }
  }
}
