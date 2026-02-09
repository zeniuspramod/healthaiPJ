/**
 * Template Engine Unit Tests
 * Location: apps/hospital/services/opd/shared/templates.test.ts
 *
 * Tests for TemplateEngine: getComplaintTemplates, getSoapTemplate,
 * getExaminationTemplates, getRxTemplates, getInvestigationCategories.
 *
 * @module TemplateEngineTests
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { TemplateEngine } from "./templates";

// =============================================================================
// MOCKS
// =============================================================================

const mockFindMany = vi.fn();
const mockFindFirst = vi.fn();

vi.mock("@healthai/database", () => ({
  getHospitalTenantContext: vi.fn().mockResolvedValue({
    db: {
      clinicalTemplate: {
        findMany: (...args: unknown[]) => mockFindMany(...args),
        findFirst: (...args: unknown[]) => mockFindFirst(...args),
      },
    },
  }),
}));

// =============================================================================
// TEST CONSTANTS
// =============================================================================

const TENANT_ID = "tenant-1";
const PROVIDER_ID = "doc_1";

/** Creates a mock raw ClinicalTemplate record */
function createMockRecord(overrides: Record<string, unknown> = {}) {
  return {
    id: "tmpl_1",
    name: "Test Template",
    code: "TEST",
    category: "General",
    content: {},
    ...overrides,
  };
}

// =============================================================================
// TESTS
// =============================================================================

describe("TemplateEngine", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ---------------------------------------------------------------------------
  // getComplaintTemplates()
  // ---------------------------------------------------------------------------

  describe("getComplaintTemplates", () => {
    it("should return complaint templates with typed content", async () => {
      const content = {
        subjective: "Duration of fever?",
        objective: "Check temperature",
        assessment: "Viral fever",
        plan: "Paracetamol 500mg",
        commonDiagnoses: [{ code: "R50.9", name: "Fever, unspecified" }],
      };
      mockFindMany.mockResolvedValue([
        createMockRecord({ name: "Fever", content }),
      ]);

      const result = await TemplateEngine.getComplaintTemplates(TENANT_ID);

      expect(result).toHaveLength(1);
      expect(result[0].name).toBe("Fever");
      expect(result[0].content.subjective).toBe("Duration of fever?");
      expect(result[0].content.commonDiagnoses).toHaveLength(1);
    });

    it("should filter by tenantId, complaint type, and active status", async () => {
      mockFindMany.mockResolvedValue([]);

      await TemplateEngine.getComplaintTemplates(TENANT_ID);

      expect(mockFindMany).toHaveBeenCalledWith({
        where: {
          tenantId: TENANT_ID,
          templateType: "complaint",
          isActive: true,
        },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      });
    });

    it("should return empty array when no templates exist", async () => {
      mockFindMany.mockResolvedValue([]);

      const result = await TemplateEngine.getComplaintTemplates(TENANT_ID);

      expect(result).toEqual([]);
    });

    it("should wrap database errors as TemplateEngineError", async () => {
      mockFindMany.mockRejectedValue(new Error("DB connection failed"));

      await expect(
        TemplateEngine.getComplaintTemplates(TENANT_ID),
      ).rejects.toMatchObject({ name: "TemplateEngineError" });
    });
  });

  // ---------------------------------------------------------------------------
  // getSoapTemplate()
  // ---------------------------------------------------------------------------

  describe("getSoapTemplate", () => {
    it("should extract SOAP fields from complaint template", async () => {
      const content = {
        subjective: "Ask about onset",
        objective: "Examine chest",
        assessment: "Possible pneumonia",
        plan: "Antibiotics course",
        commonDiagnoses: [{ code: "J18.9", name: "Pneumonia" }],
      };
      mockFindFirst.mockResolvedValue(
        createMockRecord({ id: "tmpl_cough", content }),
      );

      const result = await TemplateEngine.getSoapTemplate(
        TENANT_ID,
        "tmpl_cough",
      );

      expect(result.subjective).toBe("Ask about onset");
      expect(result.objective).toBe("Examine chest");
      expect(result.assessment).toBe("Possible pneumonia");
      expect(result.plan).toBe("Antibiotics course");
      expect(result.commonDiagnoses).toHaveLength(1);
      expect(result.commonDiagnoses[0].code).toBe("J18.9");
    });

    it("should return null for missing SOAP fields", async () => {
      mockFindFirst.mockResolvedValue(createMockRecord({ content: {} }));

      const result = await TemplateEngine.getSoapTemplate(TENANT_ID, "tmpl_1");

      expect(result.subjective).toBeNull();
      expect(result.objective).toBeNull();
      expect(result.assessment).toBeNull();
      expect(result.plan).toBeNull();
      expect(result.commonDiagnoses).toEqual([]);
    });

    it("should throw when template not found", async () => {
      mockFindFirst.mockResolvedValue(null);

      await expect(
        TemplateEngine.getSoapTemplate(TENANT_ID, "nonexistent"),
      ).rejects.toMatchObject({
        name: "TemplateEngineError",
        message: "Complaint template not found",
      });
    });

    it("should filter by id, tenantId, and active status", async () => {
      mockFindFirst.mockResolvedValue(createMockRecord({ content: {} }));

      await TemplateEngine.getSoapTemplate(TENANT_ID, "tmpl_1");

      expect(mockFindFirst).toHaveBeenCalledWith({
        where: { id: "tmpl_1", tenantId: TENANT_ID, isActive: true },
      });
    });
  });

  // ---------------------------------------------------------------------------
  // getExaminationTemplates()
  // ---------------------------------------------------------------------------

  describe("getExaminationTemplates", () => {
    it("should return examination templates filtered by system", async () => {
      const content = {
        system: "Cardiovascular",
        findings: [
          { name: "Heart Sounds", options: ["Normal S1 S2", "Murmur"] },
        ],
      };
      mockFindMany.mockResolvedValue([
        createMockRecord({ name: "Cardiovascular Exam", content }),
      ]);

      const result = await TemplateEngine.getExaminationTemplates(
        TENANT_ID,
        "Cardiovascular",
      );

      expect(result).toHaveLength(1);
      expect(result[0].content.system).toBe("Cardiovascular");
      expect(result[0].content.findings[0].options).toContain("Murmur");
    });

    it("should use case-insensitive category matching", async () => {
      mockFindMany.mockResolvedValue([]);

      await TemplateEngine.getExaminationTemplates(TENANT_ID, "cardiovascular");

      expect(mockFindMany).toHaveBeenCalledWith({
        where: {
          tenantId: TENANT_ID,
          templateType: "examination",
          isActive: true,
          category: { equals: "cardiovascular", mode: "insensitive" },
        },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      });
    });
  });

  // ---------------------------------------------------------------------------
  // getRxTemplates()
  // ---------------------------------------------------------------------------

  describe("getRxTemplates", () => {
    it("should return provider-specific and system templates", async () => {
      const content = {
        diagnosisCode: "E11.9",
        medications: [
          {
            name: "Metformin",
            dosage: "500mg",
            frequency: "BD",
            route: "oral",
            duration: "30 days",
          },
        ],
      };
      mockFindMany.mockResolvedValue([
        createMockRecord({ name: "Diabetes Rx", content }),
      ]);

      const result = await TemplateEngine.getRxTemplates(
        TENANT_ID,
        PROVIDER_ID,
      );

      expect(result).toHaveLength(1);
      expect(result[0].content.medications[0].name).toBe("Metformin");
    });

    it("should query with OR for providerId and null (system templates)", async () => {
      mockFindMany.mockResolvedValue([]);

      await TemplateEngine.getRxTemplates(TENANT_ID, PROVIDER_ID);

      expect(mockFindMany).toHaveBeenCalledWith({
        where: {
          tenantId: TENANT_ID,
          templateType: "rx_template",
          isActive: true,
          OR: [{ providerId: PROVIDER_ID }, { providerId: null }],
        },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      });
    });
  });

  // ---------------------------------------------------------------------------
  // getInvestigationCategories()
  // ---------------------------------------------------------------------------

  describe("getInvestigationCategories", () => {
    it("should return investigation panels with typed tests", async () => {
      const content = {
        category: "Common Labs",
        tests: [
          { name: "CBC", code: "CBC001", type: "lab" },
          { name: "LFT", code: "LFT001", type: "lab" },
        ],
      };
      mockFindMany.mockResolvedValue([
        createMockRecord({ name: "Common Labs", content }),
      ]);

      const result = await TemplateEngine.getInvestigationCategories(TENANT_ID);

      expect(result).toHaveLength(1);
      expect(result[0].content.tests).toHaveLength(2);
      expect(result[0].content.tests[0].name).toBe("CBC");
    });

    it("should filter by tenantId, investigation_panel type, and active status", async () => {
      mockFindMany.mockResolvedValue([]);

      await TemplateEngine.getInvestigationCategories(TENANT_ID);

      expect(mockFindMany).toHaveBeenCalledWith({
        where: {
          tenantId: TENANT_ID,
          templateType: "investigation_panel",
          isActive: true,
        },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      });
    });
  });
});
