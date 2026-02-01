/**
 * Test Catalog Service
 *
 * Service for managing unified test catalog operations
 * Composes LabTestService, PackageService, and ImagingServiceService
 * Following ADR-001: All database access through service layer
 */

// ============================================================================
// ALL IMPORTS AT THE TOP - NO CODE BETWEEN IMPORTS
// ============================================================================

import { getDiagnosticTenantContext } from "@healthai/database";
import { LabTestService } from "./lab-test-service";
import { PackageService } from "../financial/package-service";
import { ImagingServiceService } from "./imaging-service-service";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Unified test catalog item type
 * Represents a lab test, package, or imaging service in the catalog
 */
export interface TestCatalogItem {
  id: string;
  type: "TEST" | "PACKAGE" | "IMAGING";
  name: string;
  code: string;
  price: number;
  tat: string;
  category: string;
  requiresFasting: boolean;
  morningOnly: boolean;
  // Test-specific fields
  parameters?: Array<{
    id: string;
    name: string;
    unit: string | null;
    minValue: number | null;
    maxValue: number | null;
    normalRange: string;
  }>;
  // Package-specific fields
  discount?: number;
  testCount?: number;
}

/**
 * Filters for test catalog queries
 */
export interface TestCatalogFilters {
  category?: string;
  type?: "TEST" | "PACKAGE" | "IMAGING";
  search?: string;
}

// ============================================================================
// SECTION 2: SERVICE CLASS
// ============================================================================

/**
 * TestCatalogService
 *
 * Purpose: Provides unified access to test catalog (lab tests, packages, imaging services)
 *
 * Responsibilities:
 * - Fetch and combine lab tests, packages, and imaging services
 * - Transform data into unified catalog format
 * - Apply consistent formatting and business rules
 * - Orchestrate calls to specialized services
 *
 * Business Rules:
 * - Only active items are included in catalog
 * - Lab test parameters include synthesized normalRange field
 * - Package fasting/morning requirements derived from included tests
 * - All items ordered by name ascending
 * - Unified response format with type indicators
 */
export class TestCatalogService {
  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  /**
   * Get unified test catalog
   *
   * @param tenantId - Tenant identifier
   * @param filters - Optional filters for catalog items
   * @returns Array of unified test catalog items
   *
   * Business Logic:
   * - Fetches lab tests with parameters from LabTestService
   * - Fetches packages with test relationships from PackageService
   * - Fetches imaging services from ImagingServiceService
   * - Transforms each type into unified format
   * - Synthesizes normalRange for test parameters
   * - Calculates package requirements from included tests
   * - Combines all items into single array
   *
   * Validations:
   * - Tenant ID must be provided
   * - All items filtered by active status
   * - Results automatically filtered by tenant context
   *
   * Response Format:
   * - Unified array with type indicators (TEST, PACKAGE, IMAGING)
   * - Consistent field names across all types
   * - Type-specific fields included where applicable
   */
  static async getTests(
    tenantId: string,
    filters: TestCatalogFilters = {},
  ): Promise<TestCatalogItem[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // ------------------------------------------------------------------------
    // Step 1: Fetch lab tests with parameters
    // ------------------------------------------------------------------------
    const tests = await db.labTest.findMany({
      where: {
        tenantId,
        isActive: true,
      },
      select: {
        id: true,
        code: true,
        name: true,
        category: true,
        mrp: true,
        turnaroundTime: true,
        requiresFasting: true,
        morningOnly: true,
        parameters: {
          select: {
            id: true,
            name: true,
            unit: true,
            minValue: true,
            maxValue: true,
          },
        },
      },
      orderBy: {
        name: "asc",
      },
    });

    // ------------------------------------------------------------------------
    // Step 2: Fetch packages with test relationships
    // ------------------------------------------------------------------------
    const packages = await db.testPackage.findMany({
      where: {
        tenantId,
        isActive: true,
      },
      select: {
        id: true,
        code: true,
        name: true,
        category: true,
        mrp: true,
        discountPercent: true,
        tests: {
          select: {
            test: {
              select: {
                name: true,
                requiresFasting: true,
                morningOnly: true,
              },
            },
          },
        },
      },
      orderBy: {
        name: "asc",
      },
    });

    // ------------------------------------------------------------------------
    // Step 3: Fetch imaging services
    // ------------------------------------------------------------------------
    const imagingServices = await db.imagingService.findMany({
      where: {
        tenantId,
        isActive: true,
      },
      select: {
        id: true,
        code: true,
        name: true,
        category: true,
        mrp: true,
        testingDuration: true,
        requiresFasting: true,
        morningOnly: true,
      },
      orderBy: {
        name: "asc",
      },
    });

    // ------------------------------------------------------------------------
    // Step 4: Transform lab tests to unified format
    // ------------------------------------------------------------------------
    const formattedTests: TestCatalogItem[] = tests.map((test) => {
      // Synthesize backwards-compatible normalRange for parameters
      const parametersWithRange =
        test.parameters?.map((param) => {
          let normalRange = "-";

          if (param.minValue !== null && param.maxValue !== null) {
            normalRange = `${param.minValue} - ${param.maxValue} ${param.unit || ""}`;
          } else if (param.minValue !== null) {
            normalRange = `> ${param.minValue} ${param.unit || ""}`;
          } else if (param.maxValue !== null) {
            normalRange = `< ${param.maxValue} ${param.unit || ""}`;
          }

          return {
            ...param,
            normalRange: normalRange.trim(),
          };
        }) || [];

      return {
        id: test.id,
        type: "TEST" as const,
        name: test.name,
        code: test.code,
        price: test.mrp,
        tat: `${test.turnaroundTime}h`,
        category: test.category,
        requiresFasting: test.requiresFasting,
        morningOnly: test.morningOnly,
        parameters: parametersWithRange,
      };
    });

    // ------------------------------------------------------------------------
    // Step 5: Transform packages to unified format
    // ------------------------------------------------------------------------
    const formattedPackages: TestCatalogItem[] = packages.map((pkg) => {
      // Package requires fasting if ANY test in it requires fasting
      const requiresFasting = pkg.tests.some((t) => t.test.requiresFasting);
      const morningOnly = pkg.tests.some((t) => t.test.morningOnly);

      return {
        id: pkg.id,
        type: "PACKAGE" as const,
        name: pkg.name,
        code: pkg.code,
        price: pkg.mrp,
        tat: "24h", // Default for packages
        category: pkg.category,
        discount: pkg.discountPercent,
        testCount: pkg.tests.length,
        requiresFasting,
        morningOnly,
      };
    });

    // ------------------------------------------------------------------------
    // Step 6: Transform imaging services to unified format
    // ------------------------------------------------------------------------
    const formattedImaging: TestCatalogItem[] = imagingServices.map((img) => ({
      id: img.id,
      type: "IMAGING" as const,
      name: img.name,
      code: img.code,
      price: img.mrp,
      tat: `${img.testingDuration}min`,
      category: img.category,
      requiresFasting: img.requiresFasting,
      morningOnly: img.morningOnly,
    }));

    // ------------------------------------------------------------------------
    // Step 7: Combine all items into unified catalog
    // ------------------------------------------------------------------------
    const catalog = [
      ...formattedTests,
      ...formattedPackages,
      ...formattedImaging,
    ];

    // ------------------------------------------------------------------------
    // Step 8: Apply filters if provided
    // ------------------------------------------------------------------------
    let filteredCatalog = catalog;

    if (filters.type) {
      filteredCatalog = filteredCatalog.filter(
        (item) => item.type === filters.type,
      );
    }

    if (filters.category) {
      filteredCatalog = filteredCatalog.filter(
        (item) =>
          item.category.toLowerCase() === filters.category!.toLowerCase(),
      );
    }

    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filteredCatalog = filteredCatalog.filter(
        (item) =>
          item.name.toLowerCase().includes(searchLower) ||
          item.code.toLowerCase().includes(searchLower),
      );
    }

    return filteredCatalog;
  }

  // ==========================================================================
  // HELPER METHODS (Private)
  // ==========================================================================

  /**
   * Synthesize normal range string from min/max values
   *
   * @param minValue - Minimum value
   * @param maxValue - Maximum value
   * @param unit - Unit of measurement
   * @returns Formatted normal range string
   *
   * Purpose: Creates human-readable range strings for test parameters
   *
   * Examples:
   * - (10, 20, "mg/dL") => "10 - 20 mg/dL"
   * - (10, null, "mg/dL") => "> 10 mg/dL"
   * - (null, 20, "mg/dL") => "< 20 mg/dL"
   * - (null, null, null) => "-"
   */
  private static synthesizeNormalRange(
    minValue: number | null,
    maxValue: number | null,
    unit: string | null,
  ): string {
    if (minValue !== null && maxValue !== null) {
      return `${minValue} - ${maxValue} ${unit || ""}`.trim();
    } else if (minValue !== null) {
      return `> ${minValue} ${unit || ""}`.trim();
    } else if (maxValue !== null) {
      return `< ${maxValue} ${unit || ""}`.trim();
    }
    return "-";
  }
}
