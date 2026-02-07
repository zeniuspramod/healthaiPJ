/**
 * Consultation Service Unit Tests
 * Location: apps/hospital/services/opd/consultation/consultation.service.test.ts
 *
 * Tests for ConsultationService: getConsultation, updateConsultation,
 * addDiagnosis, searchIcd10, finalizeConsultation, initiateAdmission.
 *
 * @module ConsultationServiceTests
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { ConsultationService } from "./consultation.service";
import { ConsultationRepository } from "./consultation.repository";
import { OpdConsultationErrorCodes } from "./consultation.errors";
import type {
  ConsultationResponse,
  DiagnosisResponse,
} from "./consultation.contract";

// =============================================================================
// MOCKS
// =============================================================================

vi.mock("./consultation.repository");
vi.mock("@healthai/database", () => ({
  getHospitalTenantContext: vi.fn().mockResolvedValue({
    db: {
      appointment: {
        findFirst: vi.fn().mockResolvedValue({
          id: "apt_1",
          patientId: "p1",
          providerId: "doc_1",
          queueTokenId: "tok_1",
        }),
        update: vi.fn().mockResolvedValue({}),
      },
      consultationNote: { create: vi.fn().mockResolvedValue({ id: "note_1" }) },
      queueToken: { update: vi.fn().mockResolvedValue({}) },
      providerFavorite: {
        upsert: vi.fn().mockResolvedValue({}),
        findMany: vi.fn().mockResolvedValue([]),
      },
    },
  }),
}));

// =============================================================================
// TEST CONSTANTS
// =============================================================================

const TENANT_ID = "tenant-1";
const APPOINTMENT_ID = "apt_1";
const PROVIDER_ID = "doc_1";
const NOTE_ID = "note_1";

/** Creates a mock ConsultationResponse */
function createMockNote(
  overrides?: Partial<ConsultationResponse>,
): ConsultationResponse {
  return {
    id: NOTE_ID,
    appointmentId: APPOINTMENT_ID,
    patientId: "p1",
    providerId: PROVIDER_ID,
    chiefComplaint: "Fever for 3 days",
    historyOfPresentIllness: null,
    generalExamination: null,
    systemicExamination: null,
    provisionalDiagnosis: null,
    finalDiagnosis: null,
    treatmentPlan: null,
    investigationsOrdered: null,
    followUpAdvice: null,
    dietaryAdvice: null,
    lifestyleAdvice: null,
    subjective: null,
    objective: null,
    assessment: null,
    plan: null,
    vitals: null,
    diagnoses: [],
    isFinalized: false,
    finalizedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

/** Creates a mock DiagnosisResponse */
function createMockDiagnosis(
  overrides?: Partial<DiagnosisResponse>,
): DiagnosisResponse {
  return {
    id: "diag_1",
    icd10Code: "E11.9",
    diagnosisName: "Type 2 diabetes mellitus",
    diagnosisType: "primary",
    severity: "moderate",
    notes: null,
    createdAt: new Date(),
    ...overrides,
  };
}

// =============================================================================
// TESTS
// =============================================================================

describe("ConsultationService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ---------------------------------------------------------------------------
  // getConsultation()
  // ---------------------------------------------------------------------------

  describe("getConsultation", () => {
    it("should return existing consultation note", async () => {
      const mockNote = createMockNote();
      vi.mocked(ConsultationRepository.findByAppointmentId).mockResolvedValue(
        mockNote,
      );

      const result = await ConsultationService.getConsultation(
        TENANT_ID,
        APPOINTMENT_ID,
      );

      expect(result.id).toBe(NOTE_ID);
      expect(ConsultationRepository.findByAppointmentId).toHaveBeenCalledWith(
        TENANT_ID,
        APPOINTMENT_ID,
      );
    });

    it("should create new note when none exists", async () => {
      const mockNote = createMockNote();
      vi.mocked(ConsultationRepository.findByAppointmentId)
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(mockNote);

      const result = await ConsultationService.getConsultation(
        TENANT_ID,
        APPOINTMENT_ID,
      );

      expect(result.id).toBe(NOTE_ID);
    });

    it("should throw when appointment does not exist", async () => {
      vi.mocked(ConsultationRepository.findByAppointmentId).mockResolvedValue(
        null,
      );
      const { getHospitalTenantContext } = await import("@healthai/database");
      vi.mocked(getHospitalTenantContext).mockResolvedValueOnce({
        db: { appointment: { findFirst: vi.fn().mockResolvedValue(null) } },
      } as never);

      await expect(
        ConsultationService.getConsultation(TENANT_ID, "nonexistent"),
      ).rejects.toMatchObject({
        code: OpdConsultationErrorCodes.NF_APPOINTMENT_NOT_FOUND,
      });
    });
  });

  // ---------------------------------------------------------------------------
  // updateConsultation()
  // ---------------------------------------------------------------------------

  describe("updateConsultation", () => {
    it("should update draft consultation note", async () => {
      const mockNote = createMockNote();
      const updated = createMockNote({ chiefComplaint: "Updated complaint" });
      vi.mocked(ConsultationRepository.findByAppointmentId).mockResolvedValue(
        mockNote,
      );
      vi.mocked(ConsultationRepository.updateNote).mockResolvedValue(updated);

      const result = await ConsultationService.updateConsultation(
        TENANT_ID,
        APPOINTMENT_ID,
        { chiefComplaint: "Updated complaint" },
      );

      expect(result.chiefComplaint).toBe("Updated complaint");
      expect(ConsultationRepository.updateNote).toHaveBeenCalledWith(
        TENANT_ID,
        NOTE_ID,
        {
          chiefComplaint: "Updated complaint",
        },
      );
    });

    it("should throw when consultation not found", async () => {
      vi.mocked(ConsultationRepository.findByAppointmentId).mockResolvedValue(
        null,
      );

      await expect(
        ConsultationService.updateConsultation(TENANT_ID, APPOINTMENT_ID, {
          chiefComplaint: "test",
        }),
      ).rejects.toMatchObject({ code: OpdConsultationErrorCodes.NF_NOT_FOUND });
    });

    it("should throw when consultation is already finalized", async () => {
      const finalized = createMockNote({ isFinalized: true });
      vi.mocked(ConsultationRepository.findByAppointmentId).mockResolvedValue(
        finalized,
      );

      await expect(
        ConsultationService.updateConsultation(TENANT_ID, APPOINTMENT_ID, {
          chiefComplaint: "test",
        }),
      ).rejects.toMatchObject({
        code: OpdConsultationErrorCodes.CONF_ALREADY_FINALIZED,
      });
    });
  });

  // ---------------------------------------------------------------------------
  // addDiagnosis()
  // ---------------------------------------------------------------------------

  describe("addDiagnosis", () => {
    it("should add diagnosis and return response", async () => {
      const mockNote = createMockNote();
      const mockDiag = createMockDiagnosis();
      vi.mocked(ConsultationRepository.findByAppointmentId).mockResolvedValue(
        mockNote,
      );
      vi.mocked(ConsultationRepository.addDiagnosis).mockResolvedValue(
        mockDiag,
      );

      const result = await ConsultationService.addDiagnosis(
        TENANT_ID,
        APPOINTMENT_ID,
        {
          icd10Code: "E11.9",
          diagnosisName: "Type 2 diabetes mellitus",
          diagnosisType: "primary",
          severity: "moderate",
        },
      );

      expect(result.icd10Code).toBe("E11.9");
      expect(ConsultationRepository.addDiagnosis).toHaveBeenCalledWith(
        TENANT_ID,
        expect.objectContaining({ icd10Code: "E11.9", isPrimary: true }),
      );
    });

    it("should throw when consultation not found", async () => {
      vi.mocked(ConsultationRepository.findByAppointmentId).mockResolvedValue(
        null,
      );

      await expect(
        ConsultationService.addDiagnosis(TENANT_ID, APPOINTMENT_ID, {
          icd10Code: "E11.9",
          diagnosisName: "Diabetes",
          diagnosisType: "primary",
        }),
      ).rejects.toMatchObject({ code: OpdConsultationErrorCodes.NF_NOT_FOUND });
    });
  });

  // ---------------------------------------------------------------------------
  // searchIcd10()
  // ---------------------------------------------------------------------------

  describe("searchIcd10", () => {
    it("should return enriched results with favorites first", async () => {
      vi.mocked(ConsultationRepository.searchIcd10).mockResolvedValue([
        {
          code: "E11.9",
          name: "Type 2 diabetes",
          category: "E11",
          chapter: null,
          isFavorite: false,
        },
        {
          code: "I10",
          name: "Essential hypertension",
          category: "I10",
          chapter: null,
          isFavorite: false,
        },
      ]);
      const { getHospitalTenantContext } = await import("@healthai/database");
      vi.mocked(getHospitalTenantContext).mockResolvedValueOnce({
        db: {
          providerFavorite: {
            findMany: vi.fn().mockResolvedValue([{ referenceCode: "I10" }]),
          },
        },
      } as never);

      const results = await ConsultationService.searchIcd10(
        TENANT_ID,
        "diabetes",
        PROVIDER_ID,
      );

      expect(results[0].code).toBe("I10");
      expect(results[0].isFavorite).toBe(true);
      expect(results[1].code).toBe("E11.9");
      expect(results[1].isFavorite).toBe(false);
    });
  });

  // ---------------------------------------------------------------------------
  // finalizeConsultation()
  // ---------------------------------------------------------------------------

  describe("finalizeConsultation", () => {
    it("should finalize consultation with valid data", async () => {
      const mockNote = createMockNote({
        chiefComplaint: "Fever",
        diagnoses: [createMockDiagnosis()],
      });
      const finalized = createMockNote({
        isFinalized: true,
        finalizedAt: new Date(),
      });
      vi.mocked(ConsultationRepository.findByAppointmentId).mockResolvedValue(
        mockNote,
      );
      vi.mocked(ConsultationRepository.markFinalized).mockResolvedValue(
        finalized,
      );

      const result = await ConsultationService.finalizeConsultation(
        TENANT_ID,
        APPOINTMENT_ID,
      );

      expect(result.isFinalized).toBe(true);
      expect(ConsultationRepository.markFinalized).toHaveBeenCalledWith(
        TENANT_ID,
        NOTE_ID,
      );
    });

    it("should throw when chief complaint is missing", async () => {
      const mockNote = createMockNote({
        chiefComplaint: null,
        diagnoses: [createMockDiagnosis()],
      });
      vi.mocked(ConsultationRepository.findByAppointmentId).mockResolvedValue(
        mockNote,
      );

      await expect(
        ConsultationService.finalizeConsultation(TENANT_ID, APPOINTMENT_ID),
      ).rejects.toMatchObject({
        code: OpdConsultationErrorCodes.BIZ_MISSING_CHIEF_COMPLAINT,
      });
    });

    it("should throw when no diagnoses exist", async () => {
      const mockNote = createMockNote({
        chiefComplaint: "Fever",
        diagnoses: [],
      });
      vi.mocked(ConsultationRepository.findByAppointmentId).mockResolvedValue(
        mockNote,
      );

      await expect(
        ConsultationService.finalizeConsultation(TENANT_ID, APPOINTMENT_ID),
      ).rejects.toMatchObject({
        code: OpdConsultationErrorCodes.BIZ_MISSING_DIAGNOSIS,
      });
    });

    it("should throw when consultation is already finalized", async () => {
      const finalized = createMockNote({ isFinalized: true });
      vi.mocked(ConsultationRepository.findByAppointmentId).mockResolvedValue(
        finalized,
      );

      await expect(
        ConsultationService.finalizeConsultation(TENANT_ID, APPOINTMENT_ID),
      ).rejects.toMatchObject({
        code: OpdConsultationErrorCodes.CONF_ALREADY_FINALIZED,
      });
    });
  });

  // ---------------------------------------------------------------------------
  // initiateAdmission()
  // ---------------------------------------------------------------------------

  describe("initiateAdmission", () => {
    it("should return admission response with clinical context", async () => {
      const mockNote = createMockNote({
        finalDiagnosis: "Type 2 DM",
        treatmentPlan: "Insulin therapy",
      });
      vi.mocked(ConsultationRepository.findByAppointmentId).mockResolvedValue(
        mockNote,
      );

      const result = await ConsultationService.initiateAdmission(
        TENANT_ID,
        APPOINTMENT_ID,
        {
          bedType: "semi_private",
          admissionReason: "Uncontrolled blood sugar",
        },
      );

      expect(result.patientId).toBe("p1");
      expect(result.diagnosis).toBe("Type 2 DM");
      expect(result.treatmentPlan).toBe("Insulin therapy");
      expect(result.bedType).toBe("semi_private");
      expect(result.admissionReason).toBe("Uncontrolled blood sugar");
      expect(result.requestedAt).toBeDefined();
    });

    it("should fall back to provisional diagnosis when final is null", async () => {
      const mockNote = createMockNote({
        finalDiagnosis: null,
        provisionalDiagnosis: "Suspected DM",
      });
      vi.mocked(ConsultationRepository.findByAppointmentId).mockResolvedValue(
        mockNote,
      );

      const result = await ConsultationService.initiateAdmission(
        TENANT_ID,
        APPOINTMENT_ID,
        {},
      );

      expect(result.diagnosis).toBe("Suspected DM");
    });

    it("should throw when consultation not found", async () => {
      vi.mocked(ConsultationRepository.findByAppointmentId).mockResolvedValue(
        null,
      );

      await expect(
        ConsultationService.initiateAdmission(TENANT_ID, APPOINTMENT_ID, {}),
      ).rejects.toMatchObject({ code: OpdConsultationErrorCodes.NF_NOT_FOUND });
    });
  });
});
