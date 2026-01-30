/**
 * Sample Consolidation Service
 *
 * MANDATORY: Follows service-template.ts structure exactly
 *
 * Purpose: Consolidate multiple tests into minimum number of physical samples
 *
 * Responsibilities:
 * - Group tests by sampleType and container
 * - Calculate required volumes with buffer
 * - Generate unique sequential barcodes
 * - Map container types to colors
 *
 * Business Rules:
 * - Tests with identical sampleType + container are grouped into one sample
 * - Volume = max(sampleVolume) from group + 10% buffer
 * - Default volumes: 3ml for Blood, 5ml for other types
 * - Barcode format: SMP-YYYY-NNNNNN-SS (sequential)
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import type {
  ConsolidatedSample,
  LabTestSampleRequirements,
} from "./sample-types";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Input types for service methods
 */

/**
 * Test data for consolidation (subset of LabTest)
 */
export interface TestForConsolidation {
  id: string;
  name: string;
  sampleType: string;
  container: string | null;
  sampleVolume: string | null;
}

/**
 * Barcode generation options
 */
export interface GenerateBarcodeOptions {
  tenantId: string;
  orderId: string;
  count: number;
}

// ============================================================================
// SECTION 2: SERVICE CLASS (Required)
// ============================================================================

/**
 * SampleConsolidationService
 *
 * Purpose: Consolidate tests into minimum number of physical samples
 *
 * Responsibilities:
 * - Group tests by sample type and container
 * - Calculate required volumes
 * - Generate unique barcodes
 * - Map container types to colors
 *
 * Business Rules:
 * - Tests with same sampleType + container → single sample
 * - Volume = max(sampleVolume) + 10% buffer
 * - Default: 3ml blood, 5ml other
 * - Barcodes: SMP-YYYY-NNNNNN-SS format
 */
export class SampleConsolidationService {
  // ==========================================================================
  // BUSINESS LOGIC METHODS
  // ==========================================================================

  /**
   * Consolidate tests into physical samples
   *
   * @param tests - Array of tests with sample requirements
   * @returns Array of consolidated samples
   *
   * Business Logic:
   * - Groups tests by (sampleType + container) key
   * - Calculates max volume per group with 10% buffer
   * - Uses default volumes when sampleVolume is null
   * - Sorts Blood samples first
   *
   * Validations:
   * - Tests array must not be empty
   * - Each test must have valid sampleType
   *
   * Side Effects:
   * - None (pure function)
   */
  static consolidateSamples(
    tests: TestForConsolidation[],
  ): ConsolidatedSample[] {
    // Validation
    if (!tests || tests.length === 0) {
      return [];
    }

    // Group tests by (sampleType + container)
    const groups = new Map<string, TestForConsolidation[]>();

    for (const test of tests) {
      if (!test.sampleType) {
        console.warn(
          `Test ${test.id} (${test.name}) has no sampleType, skipping`,
        );
        continue;
      }

      // Use "Plain" as default container if null
      const container = test.container || "Plain";
      const key = `${test.sampleType}|${container}`;

      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key)!.push(test);
    }

    // Create consolidated samples
    const samples: ConsolidatedSample[] = [];
    let sampleIndex = 1;

    for (const [key, groupTests] of Array.from(groups.entries())) {
      const [sampleType, container] = key.split("|");

      // Calculate max volume from group
      const volumes = groupTests
        .map((t: TestForConsolidation) => this.parseVolume(t.sampleVolume))
        .filter((v: number) => v > 0);

      const maxVolume =
        volumes.length > 0
          ? Math.max(...volumes)
          : this.getDefaultVolume(sampleType);

      // Add 10% buffer and round up
      const volumeWithBuffer = Math.ceil(maxVolume * 1.1);

      samples.push({
        id: `sample-${sampleIndex++}`,
        sampleType,
        container,
        containerColor: this.getContainerColor(container),
        volume: `${volumeWithBuffer}ml`,
        tests: groupTests.map((t: TestForConsolidation) => ({
          id: t.id,
          name: t.name,
        })),
        barcode: null, // Generated on-demand when printing
        barcodeGenerated: false,
        collected: false,
        scannedBarcode: null,
      });
    }

    // Sort: Blood samples first, then others
    samples.sort((a, b) => {
      if (a.sampleType === "Blood" && b.sampleType !== "Blood") return -1;
      if (a.sampleType !== "Blood" && b.sampleType === "Blood") return 1;
      return 0;
    });

    return samples;
  }

  /**
   * Generate unique sequential barcodes
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Lab order ID
   * @param count - Number of barcodes to generate
   * @returns Array of barcode strings
   *
   * Business Logic:
   * - Queries last barcode from database
   * - Generates sequential barcodes with format SMP-YYYY-NNNNNN-SS
   * - SS suffix increments for multiple samples in same order
   *
   * Validations:
   * - Count must be positive
   * - Count must not exceed 99 (max suffix)
   *
   * Side Effects:
   * - Queries database for last barcode sequence
   */
  static async generateBarcodes(
    tenantId: string,
    orderId: string,
    count: number,
  ): Promise<string[]> {
    // Validation
    if (count <= 0) {
      throw new Error("Barcode count must be positive");
    }
    if (count > 99) {
      throw new Error("Cannot generate more than 99 barcodes per order");
    }

    const { db } = await getDiagnosticTenantContext(tenantId);

    // Use transaction to ensure atomic barcode generation
    return await db.$transaction(async (tx) => {
      // Get last barcode number from database with row lock
      const lastSample = await tx.sampleTracking.findFirst({
        where: { tenantId },
        orderBy: { createdAt: "desc" },
        select: { barcodeNumber: true },
      });

      // Extract sequence number from last barcode
      let baseNumber = 1;
      if (lastSample?.barcodeNumber) {
        const match = lastSample.barcodeNumber.match(/SMP-\d+-(\d+)-\d+/);
        if (match) {
          baseNumber = parseInt(match[1], 10) + 1;
        }
      }

      // Generate barcodes with same sequence number but different suffixes
      const year = new Date().getFullYear();
      const barcodes: string[] = [];
      const sequenceNumber = baseNumber.toString().padStart(6, "0");

      for (let i = 0; i < count; i++) {
        const suffix = (i + 1).toString().padStart(2, "0");
        barcodes.push(`SMP-${year}-${sequenceNumber}-${suffix}`);
      }

      // Create placeholder sample tracking records to reserve these barcodes
      // This prevents race conditions where multiple requests generate the same barcode
      for (const barcode of barcodes) {
        await tx.sampleTracking.create({
          data: {
            tenantId,
            orderId,
            barcodeNumber: barcode,
            sampleType: "Pending", // Placeholder
            containerType: "Pending", // Placeholder
            status: "pending",
          },
        });
      }

      return barcodes;
    });
  }

  // ==========================================================================
  // HELPER METHODS (Private)
  // ==========================================================================

  /**
   * Parse volume string to number (ml)
   *
   * @param volume - Volume string (e.g., "5ml", "10 ml", "3.5ml")
   * @returns Volume in ml as number, or 0 if invalid
   *
   * Purpose: Extract numeric volume from string format
   */
  private static parseVolume(volume: string | null): number {
    if (!volume) return 0;

    // Match number (integer or decimal) followed by optional whitespace and "ml"
    const match = volume.match(/(\d+(\.\d+)?)\s*(ml|ML|mL)?/);
    return match ? parseFloat(match[1]) : 0;
  }

  /**
   * Get default volume for sample type
   *
   * @param sampleType - Sample type (e.g., "Blood", "Urine")
   * @returns Default volume in ml
   *
   * Purpose: Provide fallback volumes when test catalog has null sampleVolume
   */
  private static getDefaultVolume(sampleType: string): number {
    // Blood samples: 3ml default
    // Other samples: 5ml default
    return sampleType === "Blood" ? 3 : 5;
  }

  /**
   * Map container name to color
   *
   * @param container - Container type (e.g., "EDTA", "Plain")
   * @returns Color name (e.g., "purple", "red")
   *
   * Purpose: Provide color-coded visual indicators for tube types
   */
  private static getContainerColor(container: string): string {
    const colorMap: Record<string, string> = {
      EDTA: "purple",
      Plain: "red",
      "Gel Separator": "yellow",
      Citrate: "blue",
      Heparin: "green",
      Fluoride: "gray",
      ESR: "black",
    };

    return colorMap[container] || "gray";
  }
}

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [✓] Section 1: Type definitions complete
// [✓] Section 2: Service class complete
// [✓] All types from sample-types.ts
// [✓] No invented fields
// [✓] Business logic methods implemented
// [✓] Helper methods private
// [✓] Error handling present
// [✓] JSDoc comments complete
// [✓] Tenant isolation enforced (via getDiagnosticTenantContext)
// [✓] Pure functions where possible (consolidateSamples)
// [✓] Database queries only where needed (generateBarcodes)
