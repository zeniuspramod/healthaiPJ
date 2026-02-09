/**
 * Document Service Unit Tests
 * Location: apps/hospital/services/documents/document.service.test.ts
 *
 * Tests for DocumentService: upload validation, auto-categorization,
 * sensitive document marking, OCR stubs, verification, and listing.
 *
 * @module DocumentServiceTests
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { DocumentService } from "./document.service";
import type { UploadFileInfo } from "./document.service";
import { DocumentRepository } from "./document.repository";
import type { DocumentRecord } from "./document.repository";
import { PatientRepository } from "@/services/patients/patient.repository";
import { DocumentErrorCodes } from "./document.errors";
import type { DocumentUploadRequest } from "./document.contract";

// =============================================================================
// MOCKS
// =============================================================================

vi.mock("./document.repository");
vi.mock("@/services/patients/patient.repository");
vi.mock("@/lib/security", () => ({
  AuditLogger: {
    logPhiRead: vi.fn().mockResolvedValue(undefined),
    logPhiWrite: vi.fn().mockResolvedValue(undefined),
  },
  AuditResource: { DOCUMENT: "document", PATIENT: "patient" },
}));

// =============================================================================
// TEST CONSTANTS
// =============================================================================

const TENANT_ID = "tenant-1";
const PATIENT_ID = "patient-1";
const DOCUMENT_ID = "doc-1";
const USER_ID = "user-1";

const MOCK_PATIENT = { id: PATIENT_ID, tenantId: TENANT_ID, firstName: "Test" };

/** Creates a valid UploadFileInfo for testing */
function createFileInfo(overrides?: Partial<UploadFileInfo>): UploadFileInfo {
  return {
    name: "test-document.pdf",
    size: 1024 * 1024,
    mimeType: "application/pdf",
    url: "https://storage.example.com/test-document.pdf",
    ...overrides,
  };
}

/** Creates a valid DocumentUploadRequest for testing */
function createUploadMeta(
  overrides?: Partial<DocumentUploadRequest>,
): DocumentUploadRequest {
  return {
    patientId: PATIENT_ID,
    documentType: "lab_report",
    documentName: "Blood Test Report",
    category: "medical",
    ...overrides,
  };
}

/** Creates a mock DocumentRecord from the database */
function createMockRecord(overrides?: Partial<DocumentRecord>): DocumentRecord {
  return {
    id: DOCUMENT_ID,
    tenantId: TENANT_ID,
    patientId: PATIENT_ID,
    documentType: "lab_report",
    documentName: "Blood Test Report",
    documentNumber: null,
    issueDate: null,
    expiryDate: null,
    issuingAuthority: null,
    fileUrl: "https://storage.example.com/test-document.pdf",
    fileName: "test-document.pdf",
    fileSize: 1024 * 1024,
    mimeType: "application/pdf",
    thumbnailUrl: null,
    isVerified: false,
    verifiedBy: null,
    verifiedAt: null,
    verificationNotes: null,
    extractedData: null,
    ocrConfidence: null,
    category: "medical",
    isActive: true,
    isPrimary: false,
    isSensitive: false,
    accessLog: null,
    uploadedBy: null,
    createdAt: new Date("2025-01-01"),
    updatedAt: new Date("2025-01-01"),
    ...overrides,
  };
}

// =============================================================================
// TESTS
// =============================================================================

describe("DocumentService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(PatientRepository.findById).mockResolvedValue(
      MOCK_PATIENT as never,
    );
  });

  // ---------------------------------------------------------------------------
  // upload()
  // ---------------------------------------------------------------------------

  describe("upload", () => {
    it("should create a document with auto-categorized category", async () => {
      const mockRecord = createMockRecord();
      vi.mocked(DocumentRepository.create).mockResolvedValue(mockRecord);

      const result = await DocumentService.upload(
        TENANT_ID,
        PATIENT_ID,
        createFileInfo(),
        createUploadMeta({ documentType: "lab_report" }),
      );

      expect(result.id).toBe(DOCUMENT_ID);
      expect(result.category).toBe("medical");
      expect(result.isSensitive).toBe(false);

      expect(DocumentRepository.create).toHaveBeenCalledWith(
        TENANT_ID,
        expect.objectContaining({
          patientId: PATIENT_ID,
          documentType: "lab_report",
          category: "medical",
          isSensitive: false,
        }),
      );
    });

    it("should mark Aadhaar documents as sensitive", async () => {
      const mockRecord = createMockRecord({
        documentType: "aadhaar",
        category: "identity",
        isSensitive: true,
      });
      vi.mocked(DocumentRepository.create).mockResolvedValue(mockRecord);

      const result = await DocumentService.upload(
        TENANT_ID,
        PATIENT_ID,
        createFileInfo({ mimeType: "image/jpeg", name: "aadhaar.jpg" }),
        createUploadMeta({
          documentType: "aadhaar",
          documentName: "Aadhaar Card",
        }),
      );

      expect(result.isSensitive).toBe(true);
      expect(DocumentRepository.create).toHaveBeenCalledWith(
        TENANT_ID,
        expect.objectContaining({ isSensitive: true, category: "identity" }),
      );
    });

    it("should mark PAN documents as sensitive", async () => {
      const mockRecord = createMockRecord({
        documentType: "pan",
        category: "identity",
        isSensitive: true,
      });
      vi.mocked(DocumentRepository.create).mockResolvedValue(mockRecord);

      await DocumentService.upload(
        TENANT_ID,
        PATIENT_ID,
        createFileInfo({ mimeType: "image/png", name: "pan.png" }),
        createUploadMeta({ documentType: "pan", documentName: "PAN Card" }),
      );

      expect(DocumentRepository.create).toHaveBeenCalledWith(
        TENANT_ID,
        expect.objectContaining({ isSensitive: true }),
      );
    });

    it("should reject invalid MIME types", async () => {
      const file = createFileInfo({ mimeType: "image/gif" });

      await expect(
        DocumentService.upload(TENANT_ID, PATIENT_ID, file, createUploadMeta()),
      ).rejects.toMatchObject({
        code: DocumentErrorCodes.VAL_INVALID_FILE_TYPE,
      });
    });

    it("should reject files exceeding 10MB", async () => {
      const file = createFileInfo({ size: 11 * 1024 * 1024 });

      await expect(
        DocumentService.upload(TENANT_ID, PATIENT_ID, file, createUploadMeta()),
      ).rejects.toMatchObject({
        code: DocumentErrorCodes.VAL_FILE_TOO_LARGE,
      });
    });

    it("should reject zero-byte files", async () => {
      const file = createFileInfo({ size: 0 });

      await expect(
        DocumentService.upload(TENANT_ID, PATIENT_ID, file, createUploadMeta()),
      ).rejects.toMatchObject({
        code: DocumentErrorCodes.VAL_FILE_TOO_LARGE,
      });
    });

    it("should throw if patient does not exist", async () => {
      vi.mocked(PatientRepository.findById).mockResolvedValue(null);

      await expect(
        DocumentService.upload(
          TENANT_ID,
          PATIENT_ID,
          createFileInfo(),
          createUploadMeta(),
        ),
      ).rejects.toMatchObject({
        code: DocumentErrorCodes.NF_PATIENT_NOT_FOUND,
      });
    });

    it("should auto-categorize identity documents", async () => {
      const mockRecord = createMockRecord({
        documentType: "passport",
        category: "identity",
      });
      vi.mocked(DocumentRepository.create).mockResolvedValue(mockRecord);

      await DocumentService.upload(
        TENANT_ID,
        PATIENT_ID,
        createFileInfo(),
        createUploadMeta({ documentType: "passport" }),
      );

      expect(DocumentRepository.create).toHaveBeenCalledWith(
        TENANT_ID,
        expect.objectContaining({ category: "identity" }),
      );
    });

    it("should auto-categorize insurance documents", async () => {
      const mockRecord = createMockRecord({
        documentType: "insurance_card",
        category: "insurance",
      });
      vi.mocked(DocumentRepository.create).mockResolvedValue(mockRecord);

      await DocumentService.upload(
        TENANT_ID,
        PATIENT_ID,
        createFileInfo(),
        createUploadMeta({ documentType: "insurance_card" }),
      );

      expect(DocumentRepository.create).toHaveBeenCalledWith(
        TENANT_ID,
        expect.objectContaining({ category: "insurance" }),
      );
    });
  });

  // ---------------------------------------------------------------------------
  // OCR extraction stubs
  // ---------------------------------------------------------------------------

  describe("extractAadhaarData", () => {
    it("should return stub result with zero confidence", async () => {
      const result = await DocumentService.extractAadhaarData(
        "https://example.com/aadhaar.jpg",
      );

      expect(result.confidence).toBe(0);
      expect(result.name).toBeNull();
      expect(result.dateOfBirth).toBeNull();
      expect(result.gender).toBeNull();
      expect(result.aadhaarNumber).toBeNull();
      expect(result.address).toBeNull();
    });
  });

  describe("extractLabReportData", () => {
    it("should return stub result with zero confidence", async () => {
      const result = await DocumentService.extractLabReportData(
        "https://example.com/report.jpg",
      );

      expect(result.confidence).toBe(0);
      expect(result.testResults).toEqual([]);
      expect(result.labName).toBeNull();
      expect(result.reportDate).toBeNull();
    });
  });

  // ---------------------------------------------------------------------------
  // verify()
  // ---------------------------------------------------------------------------

  describe("verify", () => {
    it("should mark document as verified with timestamp", async () => {
      const existing = createMockRecord();
      const verified = createMockRecord({
        isVerified: true,
        verifiedBy: USER_ID,
        verifiedAt: new Date(),
        verificationNotes: "Verified against original",
      });

      vi.mocked(DocumentRepository.findById).mockResolvedValue(existing);
      vi.mocked(DocumentRepository.update).mockResolvedValue(verified);

      const result = await DocumentService.verify(
        TENANT_ID,
        DOCUMENT_ID,
        USER_ID,
        "Verified against original",
      );

      expect(result.isVerified).toBe(true);
      expect(result.verifiedBy).toBe(USER_ID);
      expect(result.verificationNotes).toBe("Verified against original");

      expect(DocumentRepository.update).toHaveBeenCalledWith(
        TENANT_ID,
        DOCUMENT_ID,
        expect.objectContaining({
          isVerified: true,
          verifiedBy: USER_ID,
          verifiedAt: expect.any(Date),
          verificationNotes: "Verified against original",
        }),
      );
    });

    it("should throw if document does not exist", async () => {
      vi.mocked(DocumentRepository.findById).mockResolvedValue(null);

      await expect(
        DocumentService.verify(TENANT_ID, DOCUMENT_ID, USER_ID),
      ).rejects.toMatchObject({
        code: DocumentErrorCodes.NF_NOT_FOUND,
      });
    });
  });

  // ---------------------------------------------------------------------------
  // listByPatient()
  // ---------------------------------------------------------------------------

  describe("listByPatient", () => {
    it("should return mapped document responses", async () => {
      const records = [
        createMockRecord({ id: "doc-1" }),
        createMockRecord({
          id: "doc-2",
          documentType: "aadhaar",
          isSensitive: true,
        }),
      ];
      vi.mocked(DocumentRepository.findByPatientId).mockResolvedValue(records);

      const result = await DocumentService.listByPatient(TENANT_ID, PATIENT_ID);

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe("doc-1");
      expect(result[1].id).toBe("doc-2");
    });

    it("should throw if patient does not exist", async () => {
      vi.mocked(PatientRepository.findById).mockResolvedValue(null);

      await expect(
        DocumentService.listByPatient(TENANT_ID, PATIENT_ID),
      ).rejects.toMatchObject({
        code: DocumentErrorCodes.NF_PATIENT_NOT_FOUND,
      });
    });

    it("should return empty array when patient has no documents", async () => {
      vi.mocked(DocumentRepository.findByPatientId).mockResolvedValue([]);

      const result = await DocumentService.listByPatient(TENANT_ID, PATIENT_ID);

      expect(result).toEqual([]);
    });
  });
});
