/**
 * Admission Bridge Unit Tests
 * Location: apps/hospital/services/opd/shared/admission-bridge.test.ts
 *
 * Tests for AdmissionBridge.createAdmissionRequest: consultation loading,
 * clinical context pre-population, consultation note linkage, billing
 * carry-forward, and error handling.
 *
 * @module AdmissionBridgeTests
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

import { AdmissionBridge } from "./admission-bridge";

// =============================================================================
// MOCKS
// =============================================================================

const mockConsultationNoteFindFirst = vi.fn();
const mockConsultationNoteFindUnique = vi.fn();
const mockConsultationNoteUpdate = vi.fn();
const mockDiagnosisFindMany = vi.fn();
const mockInvoiceFindFirst = vi.fn();
const mockInvoiceUpdate = vi.fn();

vi.mock("@healthai/database", () => ({
  getHospitalTenantContext: vi.fn().mockResolvedValue({
    db: {
      consultationNote: {
        findFirst: (...args: unknown[]) =>
          mockConsultationNoteFindFirst(...args),
        findUnique: (...args: unknown[]) =>
          mockConsultationNoteFindUnique(...args),
        update: (...args: unknown[]) => mockConsultationNoteUpdate(...args),
      },
      diagnosis: {
        findMany: (...args: unknown[]) => mockDiagnosisFindMany(...args),
      },
      invoice: {
        findFirst: (...args: unknown[]) => mockInvoiceFindFirst(...args),
        update: (...args: unknown[]) => mockInvoiceUpdate(...args),
      },
    },
  }),
}));

// =============================================================================
// TEST CONSTANTS
// =============================================================================

const TENANT_ID = "tenant-1";
const APPOINTMENT_ID = "apt_123";
const NOTE_ID = "note_001";
const PATIENT_ID = "pat_001";
const PROVIDER_ID = "doc_001";

/** Creates a mock ConsultationNote record from Prisma */
function createMockNote(overrides: Record<string, unknown> = {}) {
  return {
    id: NOTE_ID,
    appointmentId: APPOINTMENT_ID,
    patientId: PATIENT_ID,
    providerId: PROVIDER_ID,
    chiefComplaint: "Severe chest pain radiating to left arm",
    historyOfPresentIllness: "Patient reports chest pain for 2 hours",
    generalExamination: "Diaphoretic, anxious",
    systemicExamination: "Tachycardia, elevated BP",
    provisionalDiagnosis: "Acute coronary syndrome",
    finalDiagnosis: "STEMI - Anterior wall MI",
    treatmentPlan: "IV heparin, aspirin, clopidogrel, PCI evaluation",
    investigationsOrdered: "Troponin, ECG, Echo",
    followUpAdvice: null,
    dietaryAdvice: null,
    lifestyleAdvice: null,
    vitals: null,
    isFinalized: false,
    finalizedAt: null,
    createdAt: new Date("2025-01-15T10:00:00Z"),
    updatedAt: new Date("2025-01-15T10:30:00Z"),
    appointment: { vitalsData: null },
    ...overrides,
  };
}

/** Sets up mocks for a consultation note that exists */
function setupExistingConsultation(
  overrides: Record<string, unknown> = {},
): void {
  mockConsultationNoteFindFirst.mockResolvedValue(createMockNote(overrides));
  mockDiagnosisFindMany.mockResolvedValue([
    {
      id: "diag_1",
      icd10Code: "I21.0",
      diagnosisName: "STEMI - Anterior wall MI",
      diagnosisType: "primary",
      severity: "critical",
      clinicalNotes: null,
      createdAt: new Date("2025-01-15T10:20:00Z"),
    },
  ]);
}

/** Sets up mocks for consultation note metadata update */
function setupMetadataUpdate(
  existingMetadata: Record<string, unknown> | null = null,
): void {
  mockConsultationNoteFindUnique.mockResolvedValue({
    metadata: existingMetadata,
  });
  mockConsultationNoteUpdate.mockResolvedValue({});
}

// =============================================================================
// TESTS — AdmissionBridge.createAdmissionRequest
// =============================================================================

describe("AdmissionBridge.createAdmissionRequest", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should create an admission request with clinical context from consultation", async () => {
    setupExistingConsultation();
    setupMetadataUpdate();
    mockInvoiceFindFirst.mockResolvedValue(null);

    const result = await AdmissionBridge.createAdmissionRequest(
      TENANT_ID,
      APPOINTMENT_ID,
      "General Ward",
      "semi_private",
    );

    expect(result.appointmentId).toBe(APPOINTMENT_ID);
    expect(result.patientId).toBe(PATIENT_ID);
    expect(result.providerId).toBe(PROVIDER_ID);
    expect(result.diagnosis).toBe("STEMI - Anterior wall MI");
    expect(result.treatmentPlan).toBe(
      "IV heparin, aspirin, clopidogrel, PCI evaluation",
    );
    expect(result.clinicalNotes).toBe(
      "Severe chest pain radiating to left arm",
    );
    expect(result.wardPreference).toBe("General Ward");
    expect(result.bedType).toBe("semi_private");
    expect(result.status).toBe("requested");
    expect(result.source).toBe("opd");
    expect(result.admissionId).toMatch(/^ADM-\d+$/);
    expect(result.requestedAt).toBeDefined();
  });

  it("should use provisional diagnosis when final diagnosis is absent", async () => {
    setupExistingConsultation({ finalDiagnosis: null });
    setupMetadataUpdate();
    mockInvoiceFindFirst.mockResolvedValue(null);

    const result = await AdmissionBridge.createAdmissionRequest(
      TENANT_ID,
      APPOINTMENT_ID,
    );

    expect(result.diagnosis).toBe("Acute coronary syndrome");
  });

  it("should set null for ward and bed type when not provided", async () => {
    setupExistingConsultation();
    setupMetadataUpdate();
    mockInvoiceFindFirst.mockResolvedValue(null);

    const result = await AdmissionBridge.createAdmissionRequest(
      TENANT_ID,
      APPOINTMENT_ID,
    );

    expect(result.wardPreference).toBeNull();
    expect(result.bedType).toBeNull();
  });

  it("should link admission ID to consultation note metadata", async () => {
    setupExistingConsultation();
    setupMetadataUpdate();
    mockInvoiceFindFirst.mockResolvedValue(null);

    const result = await AdmissionBridge.createAdmissionRequest(
      TENANT_ID,
      APPOINTMENT_ID,
    );

    expect(mockConsultationNoteUpdate).toHaveBeenCalledWith({
      where: { id: NOTE_ID },
      data: { metadata: { admissionRequestId: result.admissionId } },
    });
  });

  it("should preserve existing metadata when linking admission", async () => {
    setupExistingConsultation();
    setupMetadataUpdate({ existingKey: "existingValue" });
    mockInvoiceFindFirst.mockResolvedValue(null);

    const result = await AdmissionBridge.createAdmissionRequest(
      TENANT_ID,
      APPOINTMENT_ID,
    );

    expect(mockConsultationNoteUpdate).toHaveBeenCalledWith({
      where: { id: NOTE_ID },
      data: {
        metadata: {
          existingKey: "existingValue",
          admissionRequestId: result.admissionId,
        },
      },
    });
  });

  it("should carry forward billing to IPD when draft invoice exists", async () => {
    setupExistingConsultation();
    setupMetadataUpdate();
    mockInvoiceFindFirst.mockResolvedValue({ id: "inv_001" });
    mockInvoiceUpdate.mockResolvedValue({});

    const result = await AdmissionBridge.createAdmissionRequest(
      TENANT_ID,
      APPOINTMENT_ID,
      "ICU",
      "icu",
    );

    expect(mockInvoiceUpdate).toHaveBeenCalledWith({
      where: { id: "inv_001" },
      data: { referenceId: result.admissionId, invoiceType: "ipd" },
    });
  });

  it("should succeed even when billing carry-forward fails", async () => {
    setupExistingConsultation();
    setupMetadataUpdate();
    mockInvoiceFindFirst.mockRejectedValue(new Error("DB connection lost"));

    const result = await AdmissionBridge.createAdmissionRequest(
      TENANT_ID,
      APPOINTMENT_ID,
    );

    expect(result.admissionId).toMatch(/^ADM-\d+$/);
    expect(result.patientId).toBe(PATIENT_ID);
  });

  it("should throw when consultation note is not found", async () => {
    mockConsultationNoteFindFirst.mockResolvedValue(null);
    mockDiagnosisFindMany.mockResolvedValue([]);

    await expect(
      AdmissionBridge.createAdmissionRequest(TENANT_ID, APPOINTMENT_ID),
    ).rejects.toMatchObject({
      name: "OpdConsultationError",
      code: "HOSP_OPD_CONSULTATION_NF_NOT_FOUND",
    });
  });

  it("should return null diagnosis when both final and provisional are absent", async () => {
    setupExistingConsultation({
      finalDiagnosis: null,
      provisionalDiagnosis: null,
    });
    setupMetadataUpdate();
    mockInvoiceFindFirst.mockResolvedValue(null);

    const result = await AdmissionBridge.createAdmissionRequest(
      TENANT_ID,
      APPOINTMENT_ID,
    );

    expect(result.diagnosis).toBeNull();
  });
});
