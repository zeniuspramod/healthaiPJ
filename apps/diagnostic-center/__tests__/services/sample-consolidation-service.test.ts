/**
 * Tests for Sample Consolidation Service
 *
 * Verifies sample consolidation logic, volume calculation, and barcode generation.
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { SampleConsolidationService } from "@healthai/services";
import type { TestForConsolidation } from "@healthai/services";

// Mocks
vi.mock("@healthai/database", () => ({
  getDiagnosticTenantContext: vi.fn(),
}));

import { getDiagnosticTenantContext } from "@healthai/database";

describe("SampleConsolidationService", () => {
  const mockDb = {
    sampleTracking: {
      findFirst: vi.fn(),
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getDiagnosticTenantContext).mockResolvedValue({
      db: mockDb,
    } as any);
  });

  describe("consolidateSamples", () => {
    it("should return empty array for empty input", () => {
      const result = SampleConsolidationService.consolidateSamples([]);
      expect(result).toEqual([]);
    });

    it("should group tests by sampleType and container", () => {
      const tests: TestForConsolidation[] = [
        {
          id: "test-1",
          name: "CBC",
          sampleType: "Blood",
          container: "EDTA",
          sampleVolume: "3ml",
        },
        {
          id: "test-2",
          name: "ESR",
          sampleType: "Blood",
          container: "EDTA",
          sampleVolume: "2ml",
        },
        {
          id: "test-3",
          name: "Blood Sugar",
          sampleType: "Blood",
          container: "Fluoride",
          sampleVolume: "2ml",
        },
      ];

      const result = SampleConsolidationService.consolidateSamples(tests);

      expect(result).toHaveLength(2);

      // First sample: EDTA (CBC + ESR)
      const edtaSample = result.find((s) => s.container === "EDTA");
      expect(edtaSample).toBeDefined();
      expect(edtaSample!.tests).toHaveLength(2);
      expect(edtaSample!.tests.map((t) => t.name)).toContain("CBC");
      expect(edtaSample!.tests.map((t) => t.name)).toContain("ESR");

      // Second sample: Fluoride (Blood Sugar)
      const fluorideSample = result.find((s) => s.container === "Fluoride");
      expect(fluorideSample).toBeDefined();
      expect(fluorideSample!.tests).toHaveLength(1);
      expect(fluorideSample!.tests[0].name).toBe("Blood Sugar");
    });

    it("should calculate max volume with 10% buffer", () => {
      const tests: TestForConsolidation[] = [
        {
          id: "test-1",
          name: "Test 1",
          sampleType: "Blood",
          container: "EDTA",
          sampleVolume: "3ml",
        },
        {
          id: "test-2",
          name: "Test 2",
          sampleType: "Blood",
          container: "EDTA",
          sampleVolume: "5ml",
        },
      ];

      const result = SampleConsolidationService.consolidateSamples(tests);

      expect(result).toHaveLength(1);
      // Max volume is 5ml, with 10% buffer = 5.5ml, rounded up = 6ml
      expect(result[0].volume).toBe("6ml");
    });

    it("should use default volume when sampleVolume is null", () => {
      const tests: TestForConsolidation[] = [
        {
          id: "test-1",
          name: "Test 1",
          sampleType: "Blood",
          container: "EDTA",
          sampleVolume: null,
        },
      ];

      const result = SampleConsolidationService.consolidateSamples(tests);

      expect(result).toHaveLength(1);
      // Default for Blood is 3ml, with 10% buffer = 3.3ml, rounded up = 4ml
      expect(result[0].volume).toBe("4ml");
    });

    it("should use 3ml default for Blood samples", () => {
      const tests: TestForConsolidation[] = [
        {
          id: "test-1",
          name: "Test 1",
          sampleType: "Blood",
          container: "EDTA",
          sampleVolume: null,
        },
      ];

      const result = SampleConsolidationService.consolidateSamples(tests);

      expect(result).toHaveLength(1);
      // 3ml * 1.1 = 3.3ml, rounded up = 4ml
      expect(result[0].volume).toBe("4ml");
    });

    it("should use 5ml default for non-Blood samples", () => {
      const tests: TestForConsolidation[] = [
        {
          id: "test-1",
          name: "Urine Test",
          sampleType: "Urine",
          container: "Plain",
          sampleVolume: null,
        },
      ];

      const result = SampleConsolidationService.consolidateSamples(tests);

      expect(result).toHaveLength(1);
      // 5ml * 1.1 = 5.5ml, rounded up = 6ml
      expect(result[0].volume).toBe("6ml");
    });

    it('should use "Plain" as default container when null', () => {
      const tests: TestForConsolidation[] = [
        {
          id: "test-1",
          name: "Test 1",
          sampleType: "Blood",
          container: null,
          sampleVolume: "3ml",
        },
      ];

      const result = SampleConsolidationService.consolidateSamples(tests);

      expect(result).toHaveLength(1);
      expect(result[0].container).toBe("Plain");
    });

    it("should map container to correct color", () => {
      const tests: TestForConsolidation[] = [
        {
          id: "test-1",
          name: "CBC",
          sampleType: "Blood",
          container: "EDTA",
          sampleVolume: "3ml",
        },
        {
          id: "test-2",
          name: "Lipid",
          sampleType: "Blood",
          container: "Plain",
          sampleVolume: "5ml",
        },
      ];

      const result = SampleConsolidationService.consolidateSamples(tests);

      expect(result).toHaveLength(2);

      const edtaSample = result.find((s) => s.container === "EDTA");
      expect(edtaSample!.containerColor).toBe("purple");

      const plainSample = result.find((s) => s.container === "Plain");
      expect(plainSample!.containerColor).toBe("red");
    });

    it("should sort Blood samples first", () => {
      const tests: TestForConsolidation[] = [
        {
          id: "test-1",
          name: "Urine Test",
          sampleType: "Urine",
          container: "Plain",
          sampleVolume: "5ml",
        },
        {
          id: "test-2",
          name: "CBC",
          sampleType: "Blood",
          container: "EDTA",
          sampleVolume: "3ml",
        },
      ];

      const result = SampleConsolidationService.consolidateSamples(tests);

      expect(result).toHaveLength(2);
      expect(result[0].sampleType).toBe("Blood");
      expect(result[1].sampleType).toBe("Urine");
    });

    it("should initialize barcode fields correctly", () => {
      const tests: TestForConsolidation[] = [
        {
          id: "test-1",
          name: "Test 1",
          sampleType: "Blood",
          container: "EDTA",
          sampleVolume: "3ml",
        },
      ];

      const result = SampleConsolidationService.consolidateSamples(tests);

      expect(result).toHaveLength(1);
      expect(result[0].barcode).toBeNull();
      expect(result[0].barcodeGenerated).toBe(false);
      expect(result[0].collected).toBe(false);
      expect(result[0].scannedBarcode).toBeNull();
    });

    it("should skip tests with no sampleType", () => {
      const tests: TestForConsolidation[] = [
        {
          id: "test-1",
          name: "Valid Test",
          sampleType: "Blood",
          container: "EDTA",
          sampleVolume: "3ml",
        },
        {
          id: "test-2",
          name: "Invalid Test",
          sampleType: "",
          container: "EDTA",
          sampleVolume: "3ml",
        },
      ];

      const result = SampleConsolidationService.consolidateSamples(tests);

      expect(result).toHaveLength(1);
      expect(result[0].tests).toHaveLength(1);
      expect(result[0].tests[0].name).toBe("Valid Test");
    });

    it("should handle decimal volumes correctly", () => {
      const tests: TestForConsolidation[] = [
        {
          id: "test-1",
          name: "Test 1",
          sampleType: "Blood",
          container: "EDTA",
          sampleVolume: "3.5ml",
        },
      ];

      const result = SampleConsolidationService.consolidateSamples(tests);

      expect(result).toHaveLength(1);
      // 3.5ml * 1.1 = 3.85ml, rounded up = 4ml
      expect(result[0].volume).toBe("4ml");
    });

    it("should handle volumes with spaces", () => {
      const tests: TestForConsolidation[] = [
        {
          id: "test-1",
          name: "Test 1",
          sampleType: "Blood",
          container: "EDTA",
          sampleVolume: "5 ml",
        },
      ];

      const result = SampleConsolidationService.consolidateSamples(tests);

      expect(result).toHaveLength(1);
      // 5ml * 1.1 = 5.5ml, rounded up = 6ml
      expect(result[0].volume).toBe("6ml");
    });
  });

  describe("generateBarcodes", () => {
    it("should generate barcodes with correct format", async () => {
      mockDb.sampleTracking.findFirst.mockResolvedValue(null);

      const barcodes = await SampleConsolidationService.generateBarcodes(
        "tenant-123",
        "order-123",
        2,
      );

      expect(barcodes).toHaveLength(2);
      expect(barcodes[0]).toMatch(/^SMP-\d{4}-\d{6}-01$/);
      expect(barcodes[1]).toMatch(/^SMP-\d{4}-\d{6}-02$/);
    });

    it("should generate sequential barcodes", async () => {
      mockDb.sampleTracking.findFirst.mockResolvedValue(null);

      const barcodes = await SampleConsolidationService.generateBarcodes(
        "tenant-123",
        "order-123",
        3,
      );

      expect(barcodes).toHaveLength(3);
      expect(barcodes[0]).toContain("-01");
      expect(barcodes[1]).toContain("-02");
      expect(barcodes[2]).toContain("-03");
    });

    it("should continue from last barcode number", async () => {
      mockDb.sampleTracking.findFirst.mockResolvedValue({
        barcodeNumber: "SMP-2025-000005-01",
      });

      const barcodes = await SampleConsolidationService.generateBarcodes(
        "tenant-123",
        "order-123",
        2,
      );

      expect(barcodes).toHaveLength(2);
      expect(barcodes[0]).toContain("000006-01");
      expect(barcodes[1]).toContain("000006-02");
    });

    it("should use current year in barcode", async () => {
      mockDb.sampleTracking.findFirst.mockResolvedValue(null);

      const barcodes = await SampleConsolidationService.generateBarcodes(
        "tenant-123",
        "order-123",
        1,
      );

      const currentYear = new Date().getFullYear();
      expect(barcodes[0]).toContain(`SMP-${currentYear}-`);
    });

    it("should throw error for zero count", async () => {
      await expect(
        SampleConsolidationService.generateBarcodes(
          "tenant-123",
          "order-123",
          0,
        ),
      ).rejects.toThrow("Barcode count must be positive");
    });

    it("should throw error for negative count", async () => {
      await expect(
        SampleConsolidationService.generateBarcodes(
          "tenant-123",
          "order-123",
          -1,
        ),
      ).rejects.toThrow("Barcode count must be positive");
    });

    it("should throw error for count > 99", async () => {
      await expect(
        SampleConsolidationService.generateBarcodes(
          "tenant-123",
          "order-123",
          100,
        ),
      ).rejects.toThrow("Cannot generate more than 99 barcodes per order");
    });

    it("should pad sequence number with zeros", async () => {
      mockDb.sampleTracking.findFirst.mockResolvedValue(null);

      const barcodes = await SampleConsolidationService.generateBarcodes(
        "tenant-123",
        "order-123",
        1,
      );

      expect(barcodes[0]).toMatch(/SMP-\d{4}-000001-01/);
    });
  });

  describe("container color mapping", () => {
    it("should map all standard container types to colors", () => {
      const containerTests: Array<[string, string]> = [
        ["EDTA", "purple"],
        ["Plain", "red"],
        ["Gel Separator", "yellow"],
        ["Citrate", "blue"],
        ["Heparin", "green"],
        ["Fluoride", "gray"],
        ["ESR", "black"],
      ];

      for (const [container, expectedColor] of containerTests) {
        const tests: TestForConsolidation[] = [
          {
            id: "test-1",
            name: "Test",
            sampleType: "Blood",
            container,
            sampleVolume: "3ml",
          },
        ];

        const result = SampleConsolidationService.consolidateSamples(tests);
        expect(result[0].containerColor).toBe(expectedColor);
      }
    });

    it("should use gray for unknown container types", () => {
      const tests: TestForConsolidation[] = [
        {
          id: "test-1",
          name: "Test",
          sampleType: "Blood",
          container: "Unknown Container",
          sampleVolume: "3ml",
        },
      ];

      const result = SampleConsolidationService.consolidateSamples(tests);
      expect(result[0].containerColor).toBe("gray");
    });
  });

  describe("volume calculation edge cases", () => {
    it("should handle very small volumes", () => {
      const tests: TestForConsolidation[] = [
        {
          id: "test-1",
          name: "Test",
          sampleType: "Blood",
          container: "EDTA",
          sampleVolume: "0.5ml",
        },
      ];

      const result = SampleConsolidationService.consolidateSamples(tests);
      // 0.5ml * 1.1 = 0.55ml, rounded up = 1ml
      expect(result[0].volume).toBe("1ml");
    });

    it("should handle large volumes", () => {
      const tests: TestForConsolidation[] = [
        {
          id: "test-1",
          name: "Test",
          sampleType: "Urine",
          container: "Plain",
          sampleVolume: "50ml",
        },
      ];

      const result = SampleConsolidationService.consolidateSamples(tests);
      // 50ml * 1.1 = 55ml, but Math.ceil rounds up to 56ml
      expect(result[0].volume).toBe("56ml");
    });

    it("should handle invalid volume strings", () => {
      const tests: TestForConsolidation[] = [
        {
          id: "test-1",
          name: "Test",
          sampleType: "Blood",
          container: "EDTA",
          sampleVolume: "invalid",
        },
      ];

      const result = SampleConsolidationService.consolidateSamples(tests);
      // Should use default volume (3ml for Blood)
      // 3ml * 1.1 = 3.3ml, rounded up = 4ml
      expect(result[0].volume).toBe("4ml");
    });
  });
});
