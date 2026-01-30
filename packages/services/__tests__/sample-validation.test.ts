/**
 * Sample Validation Schemas Tests
 *
 * Tests for all Zod validation schemas in sample-validation.ts
 */

import { describe, it, expect } from "vitest";
import {
  BarcodeSchema,
  SampleTypeSchema,
  ContainerTypeSchema,
  CollectSampleSchema,
  CollectSamplesRequestSchema,
  SampleRequirementsQuerySchema,
  GenerateBarcodeSchema,
  RejectSampleSchema,
  RejectionReasonSchema,
  FastingStatusSchema,
  VerifyFastingSchema,
  VerifyPatientIdentitySchema,
  validateRequest,
  isValidBarcode,
  parseBarcodeComponents,
} from "../src/diagnostic/sample-validation";

describe("BarcodeSchema", () => {
  it("should validate correct barcode format", () => {
    const validBarcodes = [
      "SMP-2025-000001-01",
      "SMP-2024-123456-99",
      "SMP-2023-999999-50",
    ];

    validBarcodes.forEach((barcode) => {
      const result = BarcodeSchema.safeParse(barcode);
      expect(result.success).toBe(true);
    });
  });

  it("should reject invalid barcode formats", () => {
    const invalidBarcodes = [
      "SMP-2025-1234-01", // Too few digits in sequence
      "SMP-25-123456-01", // Too few digits in year
      "SMP-2025-123456-1", // Too few digits in suffix
      "SMP-2025-123456", // Missing suffix
      "ABC-2025-123456-01", // Wrong prefix
      "smp-2025-123456-01", // Lowercase
      "2025-123456-01", // Missing prefix
      "",
    ];

    invalidBarcodes.forEach((barcode) => {
      const result = BarcodeSchema.safeParse(barcode);
      expect(result.success).toBe(false);
    });
  });
});

describe("SampleTypeSchema", () => {
  it("should validate non-empty sample types", () => {
    const validTypes = ["Blood", "Urine", "Serum", "Plasma", "Stool"];

    validTypes.forEach((type) => {
      const result = SampleTypeSchema.safeParse(type);
      expect(result.success).toBe(true);
    });
  });

  it("should reject empty or too long sample types", () => {
    const invalidTypes = [
      "",
      "a".repeat(101), // Too long
    ];

    invalidTypes.forEach((type) => {
      const result = SampleTypeSchema.safeParse(type);
      expect(result.success).toBe(false);
    });
  });
});

describe("ContainerTypeSchema", () => {
  it("should validate non-empty container types", () => {
    const validTypes = ["EDTA", "Plain", "Gel Separator", "Citrate", "Heparin"];

    validTypes.forEach((type) => {
      const result = ContainerTypeSchema.safeParse(type);
      expect(result.success).toBe(true);
    });
  });

  it("should reject empty or too long container types", () => {
    const invalidTypes = [
      "",
      "a".repeat(101), // Too long
    ];

    invalidTypes.forEach((type) => {
      const result = ContainerTypeSchema.safeParse(type);
      expect(result.success).toBe(false);
    });
  });
});

describe("CollectSampleSchema", () => {
  it("should validate correct sample collection input", () => {
    const validInput = {
      sampleId: "sample-1",
      barcode: "SMP-2025-000001-01",
      sampleType: "Blood",
      containerType: "EDTA",
      testIds: ["test-1", "test-2"],
    };

    const result = CollectSampleSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("should reject invalid sample collection input", () => {
    const invalidInputs = [
      {
        // Missing sampleId
        barcode: "SMP-2025-000001-01",
        sampleType: "Blood",
        containerType: "EDTA",
        testIds: ["test-1"],
      },
      {
        // Invalid barcode format
        sampleId: "sample-1",
        barcode: "INVALID",
        sampleType: "Blood",
        containerType: "EDTA",
        testIds: ["test-1"],
      },
      {
        // Empty testIds array
        sampleId: "sample-1",
        barcode: "SMP-2025-000001-01",
        sampleType: "Blood",
        containerType: "EDTA",
        testIds: [],
      },
    ];

    invalidInputs.forEach((input) => {
      const result = CollectSampleSchema.safeParse(input);
      expect(result.success).toBe(false);
    });
  });
});

describe("CollectSamplesRequestSchema", () => {
  it("should validate correct samples array", () => {
    const validInput = {
      samples: [
        {
          sampleId: "sample-1",
          barcode: "SMP-2025-000001-01",
          sampleType: "Blood",
          containerType: "EDTA",
          testIds: ["test-1", "test-2"],
        },
        {
          sampleId: "sample-2",
          barcode: "SMP-2025-000001-02",
          sampleType: "Blood",
          containerType: "Plain",
          testIds: ["test-3"],
        },
      ],
    };

    const result = CollectSamplesRequestSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("should reject empty samples array", () => {
    const invalidInput = {
      samples: [],
    };

    const result = CollectSamplesRequestSchema.safeParse(invalidInput);
    expect(result.success).toBe(false);
  });

  it("should reject too many samples", () => {
    const invalidInput = {
      samples: Array(21).fill({
        sampleId: "sample-1",
        barcode: "SMP-2025-000001-01",
        sampleType: "Blood",
        containerType: "EDTA",
        testIds: ["test-1"],
      }),
    };

    const result = CollectSamplesRequestSchema.safeParse(invalidInput);
    expect(result.success).toBe(false);
  });
});

describe("SampleRequirementsQuerySchema", () => {
  it('should transform string "true" to boolean true', () => {
    const result = SampleRequirementsQuerySchema.safeParse({
      includeSamples: "true",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.includeSamples).toBe(true);
    }
  });

  it('should transform string "false" to boolean false', () => {
    const result = SampleRequirementsQuerySchema.safeParse({
      includeSamples: "false",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.includeSamples).toBe(false);
    }
  });

  it("should handle missing includeSamples parameter", () => {
    const result = SampleRequirementsQuerySchema.safeParse({});

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.includeSamples).toBeUndefined();
    }
  });
});

describe("GenerateBarcodeSchema", () => {
  it("should validate correct barcode generation input", () => {
    const validInput = {
      orderId: "order-123",
      sampleId: "sample-1",
    };

    const result = GenerateBarcodeSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("should reject missing fields", () => {
    const invalidInputs = [
      { orderId: "order-123" }, // Missing sampleId
      { sampleId: "sample-1" }, // Missing orderId
      {}, // Missing both
    ];

    invalidInputs.forEach((input) => {
      const result = GenerateBarcodeSchema.safeParse(input);
      expect(result.success).toBe(false);
    });
  });
});

describe("RejectionReasonSchema", () => {
  it("should validate valid rejection reasons", () => {
    const validReasons = [
      "Hemolyzed",
      "Clotted",
      "Insufficient Volume",
      "Lipemic",
      "Contaminated",
      "Other",
    ];

    validReasons.forEach((reason) => {
      const result = RejectionReasonSchema.safeParse(reason);
      expect(result.success).toBe(true);
    });
  });

  it("should reject invalid rejection reasons", () => {
    const invalidReasons = ["Invalid", "Unknown", ""];

    invalidReasons.forEach((reason) => {
      const result = RejectionReasonSchema.safeParse(reason);
      expect(result.success).toBe(false);
    });
  });
});

describe("RejectSampleSchema", () => {
  it("should validate correct rejection input", () => {
    const validInput = {
      sampleId: "sample-1",
      barcode: "SMP-2025-000001-01",
      rejectionReason: "Hemolyzed",
    };

    const result = RejectSampleSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("should validate rejection with other reason", () => {
    const validInput = {
      sampleId: "sample-1",
      barcode: "SMP-2025-000001-01",
      rejectionReason: "Other",
      otherReason: "Sample was dropped on floor",
    };

    const result = RejectSampleSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });
});

describe("FastingStatusSchema", () => {
  it("should validate valid fasting statuses", () => {
    const validStatuses = ["fasted", "not_fasted"];

    validStatuses.forEach((status) => {
      const result = FastingStatusSchema.safeParse(status);
      expect(result.success).toBe(true);
    });
  });

  it("should reject invalid fasting statuses", () => {
    const invalidStatuses = ["yes", "no", "true", "false", ""];

    invalidStatuses.forEach((status) => {
      const result = FastingStatusSchema.safeParse(status);
      expect(result.success).toBe(false);
    });
  });
});

describe("VerifyFastingSchema", () => {
  it("should validate correct fasting verification input", () => {
    const validInput = {
      sampleId: "sample-1",
      fastingStatus: "fasted",
      fastingHours: 12,
    };

    const result = VerifyFastingSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("should validate without fastingHours", () => {
    const validInput = {
      sampleId: "sample-1",
      fastingStatus: "not_fasted",
    };

    const result = VerifyFastingSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("should reject invalid fasting hours", () => {
    const invalidInputs = [
      {
        sampleId: "sample-1",
        fastingStatus: "fasted",
        fastingHours: -1, // Negative
      },
      {
        sampleId: "sample-1",
        fastingStatus: "fasted",
        fastingHours: 73, // Too high
      },
      {
        sampleId: "sample-1",
        fastingStatus: "fasted",
        fastingHours: 12.5, // Not integer
      },
    ];

    invalidInputs.forEach((input) => {
      const result = VerifyFastingSchema.safeParse(input);
      expect(result.success).toBe(false);
    });
  });
});

describe("VerifyPatientIdentitySchema", () => {
  it("should validate correct identity verification input", () => {
    const validInput = {
      orderId: "order-123",
      verified: true,
      verificationMethod: "name_dob",
      verifiedBy: "user-123",
      verifiedAt: new Date().toISOString(),
    };

    const result = VerifyPatientIdentitySchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("should validate all verification methods", () => {
    const methods = ["name_dob", "mrn", "photo_id", "unable_to_verify"];

    methods.forEach((method) => {
      const input = {
        orderId: "order-123",
        verified: true,
        verificationMethod: method,
        verifiedBy: "user-123",
        verifiedAt: new Date().toISOString(),
      };

      const result = VerifyPatientIdentitySchema.safeParse(input);
      expect(result.success).toBe(true);
    });
  });
});

describe("validateRequest helper", () => {
  it("should return success for valid data", () => {
    const data = {
      sampleId: "sample-1",
      barcode: "SMP-2025-000001-01",
      sampleType: "Blood",
      containerType: "EDTA",
      testIds: ["test-1"],
    };

    const result = validateRequest(CollectSampleSchema, data);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual(data);
    }
  });

  it("should return error for invalid data", () => {
    const data = {
      sampleId: "sample-1",
      barcode: "INVALID",
      sampleType: "Blood",
      containerType: "EDTA",
      testIds: ["test-1"],
    };

    const result = validateRequest(CollectSampleSchema, data);

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("barcode");
    }
  });
});

describe("isValidBarcode helper", () => {
  it("should return true for valid barcodes", () => {
    expect(isValidBarcode("SMP-2025-000001-01")).toBe(true);
    expect(isValidBarcode("SMP-2024-123456-99")).toBe(true);
  });

  it("should return false for invalid barcodes", () => {
    expect(isValidBarcode("INVALID")).toBe(false);
    expect(isValidBarcode("SMP-2025-1234-01")).toBe(false);
    expect(isValidBarcode("")).toBe(false);
  });
});

describe("parseBarcodeComponents helper", () => {
  it("should parse valid barcode components", () => {
    const result = parseBarcodeComponents("SMP-2025-000123-05");

    expect(result).toEqual({
      year: 2025,
      sequence: 123,
      suffix: 5,
    });
  });

  it("should return null for invalid barcodes", () => {
    expect(parseBarcodeComponents("INVALID")).toBeNull();
    expect(parseBarcodeComponents("SMP-2025-1234-01")).toBeNull();
    expect(parseBarcodeComponents("")).toBeNull();
  });
});
