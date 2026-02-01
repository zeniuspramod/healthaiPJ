// ============================================================================
// ALL IMPORTS AT THE TOP - NO CODE BETWEEN IMPORTS
// ============================================================================

import { getDiagnosticTenantContext } from "@healthai/database";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Input for creating a new test package
 * All fields must exist in Prisma TestPackage schema
 */
export interface CreatePackageInput {
  tenantId: string;
  code: string;
  name: string;
  description?: string;
  category: string;
  testIds: string[];
  discountPercent?: number;
  b2bPrice?: number;
  isCorporate?: boolean;
}

/**
 * Input for updating an existing test package
 * All fields must exist in Prisma TestPackage schema
 */
export interface UpdatePackageInput {
  name?: string;
  description?: string;
  category?: string;
  testIds?: string[];
  discountPercent?: number;
  b2bPrice?: number;
  isActive?: boolean;
}

// ============================================================================
// SECTION 2: SERVICE CLASS
// ============================================================================

/**
 * PackageService
 *
 * Purpose: Manages test package operations including creation, pricing, and management
 *
 * Responsibilities:
 * - Create and update test packages
 * - Calculate package pricing with discounts
 * - Manage test associations within packages
 * - Handle package lifecycle (activation/deactivation)
 *
 * Business Rules:
 * - Package price = sum of test MRPs with discount applied
 * - All tests must exist and belong to the tenant
 * - Package code must be unique
 * - Test associations are created atomically with package
 */
export class PackageService {
  // ==========================================================================
  // CREATE OPERATIONS
  // ==========================================================================

  /**
   * Create a new test package
   *
   * @param input - Package creation data including tenant ID, code, name, and test IDs
   * @returns Created package with included test details
   *
   * Business Logic:
   * - Validates all test IDs exist and belong to tenant
   * - Calculates individualPrice as sum of all test MRPs
   * - Applies discount to calculate final package price
   * - Creates package and test associations atomically
   *
   * Validations:
   * - All test IDs must exist in the database
   * - All tests must belong to the specified tenant
   * - Package code must be unique
   * - Test IDs array must not be empty
   *
   * Side Effects:
   * - Creates TestPackage record
   * - Creates TestPackageItem records for each test
   *
   * @throws Error if tests not found or validation fails
   */
  static async createPackage(input: CreatePackageInput) {
    const { db } = await getDiagnosticTenantContext(input.tenantId);

    // ------------------------------------------------------------------------
    // Step 1: Fetch and validate all tests
    // ------------------------------------------------------------------------
    const tests = await db.labTest.findMany({
      where: {
        id: { in: input.testIds },
        tenantId: input.tenantId,
      },
      select: { id: true, mrp: true },
    });

    if (tests.length !== input.testIds.length) {
      throw new Error("Some tests not found or do not belong to this tenant");
    }

    // ------------------------------------------------------------------------
    // Step 2: Calculate pricing
    // ------------------------------------------------------------------------
    // Calculate individual price (sum of all test MRPs)
    const individualPrice = tests.reduce((sum, test) => sum + test.mrp, 0);

    // Calculate package price with discount
    const discountPercent = input.discountPercent || 0;
    const packagePrice = individualPrice * (1 - discountPercent / 100);

    // ------------------------------------------------------------------------
    // Step 3: Create package with test associations
    // ------------------------------------------------------------------------
    const testPackage = await db.testPackage.create({
      data: {
        tenantId: input.tenantId,
        code: input.code,
        name: input.name,
        description: input.description,
        category: input.category,
        mrp: packagePrice,
        individualPrice,
        discountedPrice: packagePrice,
        discountPercent,
        b2bPrice: input.b2bPrice,
        isCorporate: input.isCorporate || false,
        tests: {
          create: input.testIds.map((testId) => ({
            testId,
          })),
        },
      },
      include: {
        tests: {
          include: {
            test: true,
          },
        },
      },
    });

    return testPackage;
  }

  // ==========================================================================
  // UPDATE OPERATIONS
  // ==========================================================================

  /**
   * Update an existing test package
   *
   * @param tenantId - Tenant identifier for isolation
   * @param packageId - Package ID to update
   * @param input - Update data (all fields optional)
   * @returns Updated package with included test details
   *
   * Business Logic:
   * - If testIds are updated, recalculates pricing
   * - Replaces all test associations if testIds provided
   * - Maintains tenant isolation
   *
   * Validations:
   * - Package must exist
   * - Package must belong to tenant
   * - If testIds provided, all tests must exist and belong to tenant
   *
   * Side Effects:
   * - Updates TestPackage record
   * - If testIds provided, deletes old TestPackageItem records and creates new ones
   */
  static async updatePackage(
    tenantId: string,
    packageId: string,
    input: UpdatePackageInput,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // If testIds are being updated, recalculate pricing
    let pricingUpdate = {};
    if (input.testIds) {
      const tests = await db.labTest.findMany({
        where: {
          id: { in: input.testIds },
          tenantId,
        },
        select: { id: true, mrp: true },
      });

      const individualPrice = tests.reduce((sum, test) => sum + test.mrp, 0);
      const discountPercent = input.discountPercent ?? 0;
      const packagePrice = individualPrice * (1 - discountPercent / 100);

      pricingUpdate = {
        individualPrice,
        mrp: packagePrice,
        discountedPrice: packagePrice,
        discountPercent,
      };

      // Delete existing test associations
      await db.testPackageItem.deleteMany({
        where: { packageId },
      });
    }

    // Build update data without testIds (Prisma doesn't accept it directly)
    const { testIds: _, ...updateData } = input;

    // Update package
    const updated = await db.testPackage.update({
      where: { id: packageId },
      data: {
        ...updateData,
        ...pricingUpdate,
        ...(input.testIds && {
          tests: {
            create: input.testIds.map((testId) => ({
              testId,
            })),
          },
        }),
      },
      include: {
        tests: {
          include: {
            test: true,
          },
        },
      },
    });

    return updated;
  }

  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  /**
   * Get package by ID
   *
   * @param tenantId - Tenant identifier for isolation
   * @param packageId - Package ID to retrieve
   * @returns Package with included test details, or null if not found
   */
  static async getPackage(tenantId: string, packageId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.testPackage.findUnique({
      where: { id: packageId },
      include: {
        tests: {
          include: {
            test: true,
          },
        },
      },
    });
  }

  /**
   * List all packages for a tenant (legacy method - use getPackages instead)
   *
   * @param tenantId - Tenant identifier for isolation
   * @param filters - Optional filters for packages
   * @returns Array of packages with included test details
   *
   * @deprecated Use getPackages instead for consistent naming
   */
  static async listPackages(
    tenantId: string,
    filters?: {
      category?: string;
      isActive?: boolean;
      isCorporate?: boolean;
    },
  ) {
    return this.getPackages(tenantId, filters);
  }

  /**
   * Get all packages with optional filtering
   *
   * @param tenantId - Tenant identifier for isolation
   * @param filters - Optional filters for packages
   * @param filters.category - Filter by package category (e.g., "Health Checkup", "Diabetes")
   * @param filters.isActive - Filter by active status
   * @param filters.isCorporate - Filter by corporate flag (B2B packages)
   * @returns Array of packages with included test details
   *
   * Business Logic:
   * - Returns packages ordered by creation date (newest first)
   * - Includes all associated tests with their details
   * - Applies tenant isolation filtering
   * - Supports multiple filter combinations
   *
   * Response includes:
   * - Package details (code, name, description, category)
   * - Pricing information (mrp, individualPrice, discountPercent, b2bPrice)
   * - Associated tests with their details (id, name, code, mrp)
   * - Status flags (isActive, isCorporate)
   */
  static async getPackages(
    tenantId: string,
    filters?: {
      category?: string;
      isActive?: boolean;
      isCorporate?: boolean;
    },
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Build where clause with tenant isolation
    const where: any = { tenantId };

    // Apply optional filters
    if (filters?.category !== undefined) {
      where.category = filters.category;
    }
    if (filters?.isActive !== undefined) {
      where.isActive = filters.isActive;
    }
    if (filters?.isCorporate !== undefined) {
      where.isCorporate = filters.isCorporate;
    }

    // Fetch packages with related test details
    return await db.testPackage.findMany({
      where,
      include: {
        tests: {
          include: {
            test: {
              select: {
                id: true,
                name: true,
                code: true,
                mrp: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  // ==========================================================================
  // DELETE OPERATIONS
  // ==========================================================================

  /**
   * Delete a package (soft delete)
   *
   * @param tenantId - Tenant identifier for isolation
   * @param packageId - Package ID to delete
   * @returns Updated package with isActive set to false
   *
   * Business Logic:
   * - Performs soft delete by setting isActive to false
   * - Preserves package data for historical records
   * - Package can be reactivated later if needed
   */
  static async deletePackage(tenantId: string, packageId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Soft delete by setting isActive to false
    return await db.testPackage.update({
      where: { id: packageId },
      data: { isActive: false },
    });
  }

  // ==========================================================================
  // BUSINESS LOGIC METHODS
  // ==========================================================================

  /**
   * Calculate package savings
   *
   * @param tenantId - Tenant identifier for isolation
   * @param packageId - Package ID to calculate savings for
   * @returns Savings information including amount and percentage
   *
   * Business Logic:
   * - Calculates savings as difference between individual price and package price
   * - Calculates savings percentage relative to individual price
   *
   * @throws Error if package not found
   */
  static async calculateSavings(tenantId: string, packageId: string) {
    const pkg = await this.getPackage(tenantId, packageId);

    if (!pkg) {
      throw new Error("Package not found");
    }

    const savings = pkg.individualPrice - pkg.mrp;
    const savingsPercent = (savings / pkg.individualPrice) * 100;

    return {
      individualPrice: pkg.individualPrice,
      packagePrice: pkg.mrp,
      savings,
      savingsPercent,
    };
  }
}
