/**
 * Consultation Helpers & Favorites Unit Tests
 * Location: apps/hospital/services/opd/consultation/consultation.helpers.test.ts
 *
 * Tests for pure helper functions: buildDiagnosisData, validateNotFinalized,
 * validateFinalizationRequirements, buildAdmissionResponse, enrichWithFavorites.
 *
 * @module ConsultationHelpersTests
 */

import { describe, it, expect } from "vitest";
import {
  buildDiagnosisData,
  validateNotFinalized,
  validateFinalizationRequirements,
  buildAdmissionResponse,
} from "./consultation.helpers";
import { enrichWithFavorites } from "./consultation.favorites";
import { OpdConsultationErrorCodes } from "./consultation.errors";
import type {
  ConsultationResponse,
  Icd10SearchResult,
} from "./consultation.contract";

// =============================================================================
// TEST CONSTANTS
// =============================================================================

const TENANT_ID = "tenant-1";

/** Creates a mock ConsultationResponse for helper tests */
function createMockNote(
  overrides?: Partial<ConsultationResponse>,
): ConsultationResponse {
  return {
    id: "note_1",
    appointmentId: "apt_1",
    patientId: "p1",
    providerId: "doc_1",
    chiefComplaint: "Fever",
    historyOfPresentIllness: null,
    generalExamination: null,
    systemicExamination: null,
    provisionalDiagnosis: "Suspected malaria",
    finalDiagnosis: "Confirmed malaria",
    treatmentPlan: "Antimalarial therapy",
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

// =============================================================================
// TESTS — buildDiagnosisData
// =============================================================================

describe("buildDiagnosisData", () => {
  it("should build diagnosis data from note and input", () => {
    const note = createMockNote();
    const result = buildDiagnosisData(TENANT_ID, note, {
      icd10Code: "B50.9",
      diagnosisName: "Malaria",
      diagnosisType: "primary",
      severity: "moderate",
    });

    expect(result.tenantId).toBe(TENANT_ID);
    expect(result.patientId).toBe("p1");
    expect(result.icd10Code).toBe("B50.9");
    expect(result.diagnosisType).toBe("primary");
    expect(result.isPrimary).toBe(true);
    expect(result.severity).toBe("moderate");
    expect(result.diagnosedBy).toBe("doc_1");
  });

  it("should set isPrimary to false for secondary diagnosis", () => {
    const note = createMockNote();
    const result = buildDiagnosisData(TENANT_ID, note, {
      icd10Code: "D64.9",
      diagnosisName: "Anemia",
      diagnosisType: "secondary",
    });

    expect(result.isPrimary).toBe(false);
  });

  it("should handle missing optional fields", () => {
    const note = createMockNote();
    const result = buildDiagnosisData(TENANT_ID, note, {
      icd10Code: "J06.9",
      diagnosisName: "URTI",
      diagnosisType: "provisional",
    });

    expect(result.severity).toBeNull();
    expect(result.clinicalNotes).toBeNull();
  });
});

// =============================================================================
// TESTS — validateNotFinalized
// =============================================================================

describe("validateNotFinalized", () => {
  it("should not throw for draft consultation", () => {
    const note = createMockNote({ isFinalized: false });
    expect(() => validateNotFinalized(note, "apt_1")).not.toThrow();
  });

  it("should throw for finalized consultation", () => {
    const note = createMockNote({ isFinalized: true });
    expect(() => validateNotFinalized(note, "apt_1")).toThrow(
      expect.objectContaining({
        code: OpdConsultationErrorCodes.CONF_ALREADY_FINALIZED,
      }),
    );
  });
});

// =============================================================================
// TESTS — validateFinalizationRequirements
// =============================================================================

describe("validateFinalizationRequirements", () => {
  it("should not throw when chief complaint and diagnoses exist", () => {
    const note = createMockNote({
      chiefComplaint: "Fever",
      diagnoses: [
        {
          id: "d1",
          icd10Code: "B50.9",
          diagnosisName: "Malaria",
          diagnosisType: "primary",
          severity: null,
          notes: null,
          createdAt: new Date(),
        },
      ],
    });
    expect(() => validateFinalizationRequirements(note)).not.toThrow();
  });

  it("should throw when chief complaint is null", () => {
    const note = createMockNote({
      chiefComplaint: null,
      diagnoses: [
        {
          id: "d1",
          icd10Code: "B50.9",
          diagnosisName: "Malaria",
          diagnosisType: "primary",
          severity: null,
          notes: null,
          createdAt: new Date(),
        },
      ],
    });
    expect(() => validateFinalizationRequirements(note)).toThrow(
      expect.objectContaining({
        code: OpdConsultationErrorCodes.BIZ_MISSING_CHIEF_COMPLAINT,
      }),
    );
  });

  it("should throw when chief complaint is whitespace only", () => {
    const note = createMockNote({
      chiefComplaint: "   ",
      diagnoses: [
        {
          id: "d1",
          icd10Code: "B50.9",
          diagnosisName: "Malaria",
          diagnosisType: "primary",
          severity: null,
          notes: null,
          createdAt: new Date(),
        },
      ],
    });
    expect(() => validateFinalizationRequirements(note)).toThrow(
      expect.objectContaining({
        code: OpdConsultationErrorCodes.BIZ_MISSING_CHIEF_COMPLAINT,
      }),
    );
  });

  it("should throw when diagnoses array is empty", () => {
    const note = createMockNote({ chiefComplaint: "Fever", diagnoses: [] });
    expect(() => validateFinalizationRequirements(note)).toThrow(
      expect.objectContaining({
        code: OpdConsultationErrorCodes.BIZ_MISSING_DIAGNOSIS,
      }),
    );
  });
});

// =============================================================================
// TESTS — buildAdmissionResponse
// =============================================================================

describe("buildAdmissionResponse", () => {
  it("should build response with final diagnosis", () => {
    const note = createMockNote({ finalDiagnosis: "Confirmed malaria" });
    const result = buildAdmissionResponse(note, "apt_1", {
      bedType: "general",
      admissionReason: "Severe malaria",
    });

    expect(result.appointmentId).toBe("apt_1");
    expect(result.patientId).toBe("p1");
    expect(result.diagnosis).toBe("Confirmed malaria");
    expect(result.bedType).toBe("general");
    expect(result.admissionReason).toBe("Severe malaria");
    expect(result.requestedAt).toBeDefined();
  });

  it("should fall back to provisional diagnosis when final is null", () => {
    const note = createMockNote({
      finalDiagnosis: null,
      provisionalDiagnosis: "Suspected malaria",
    });
    const result = buildAdmissionResponse(note, "apt_1", {});

    expect(result.diagnosis).toBe("Suspected malaria");
  });

  it("should handle all null optional fields", () => {
    const note = createMockNote({
      finalDiagnosis: null,
      provisionalDiagnosis: null,
      treatmentPlan: null,
    });
    const result = buildAdmissionResponse(note, "apt_1", {});

    expect(result.diagnosis).toBeNull();
    expect(result.treatmentPlan).toBeNull();
    expect(result.wardPreference).toBeNull();
    expect(result.bedType).toBeNull();
  });
});

// =============================================================================
// TESTS — enrichWithFavorites
// =============================================================================

describe("enrichWithFavorites", () => {
  const baseResults: Icd10SearchResult[] = [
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
    {
      code: "J06.9",
      name: "URTI",
      category: "J06",
      chapter: null,
      isFavorite: false,
    },
  ];

  it("should mark favorites and sort them first", () => {
    const favCodes = new Set(["I10"]);
    const results = enrichWithFavorites(baseResults, favCodes);

    expect(results[0].code).toBe("I10");
    expect(results[0].isFavorite).toBe(true);
    expect(results[1].isFavorite).toBe(false);
    expect(results[2].isFavorite).toBe(false);
  });

  it("should handle empty favorites set", () => {
    const results = enrichWithFavorites(baseResults, new Set());

    expect(results.every((r) => !r.isFavorite)).toBe(true);
    expect(results[0].code).toBe("E11.9");
  });

  it("should handle all results being favorites", () => {
    const favCodes = new Set(["E11.9", "I10", "J06.9"]);
    const results = enrichWithFavorites(baseResults, favCodes);

    expect(results.every((r) => r.isFavorite)).toBe(true);
  });

  it("should preserve order within favorite and non-favorite groups", () => {
    const favCodes = new Set(["J06.9"]);
    const results = enrichWithFavorites(baseResults, favCodes);

    expect(results[0].code).toBe("J06.9");
    expect(results[1].code).toBe("E11.9");
    expect(results[2].code).toBe("I10");
  });

  it("should handle empty results array", () => {
    const results = enrichWithFavorites([], new Set(["I10"]));
    expect(results).toEqual([]);
  });
});
