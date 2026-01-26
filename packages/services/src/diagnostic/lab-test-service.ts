/**
 * LabTestService
 *
 * Service for managing lab tests and their scheduling constraints
 * Part of TestConstraint refactor - constraints now embedded in LabTest model
 * Following ADR-001: All database access through service layer
 */

import { getDiagnosticTenantContext } from "@healthai/database";

export class LabTestService {
  /**
   * Get scheduling constraints for a lab test
   * Used by slot availability logic to filter and calculate capacity
   *
   * @param tenantId - Tenant ID
   * @param testCode - Lab test code (e.g., "CBC_001")
   * @returns Scheduling constraint data
   */
  static async getSchedulingConstraints(
    tenantId: string,
    testCode: string,
  ): Promise<{
    testingDuration: number;
    requiresFasting: boolean;
    fastingHours: number | null;
    morningOnly: boolean;
    capacityWeight: number;
  }> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const test = await db.labTest.findUnique({
      where: {
        code: testCode,
      },
      select: {
        testingDuration: true,
        requiresFasting: true,
        fastingHours: true,
        morningOnly: true,
        capacityWeight: true,
      },
    });

    if (!test) {
      throw new Error(`Lab test not found: ${testCode}`);
    }

    return test;
  }

  /**
   * Get full lab test details
   *
   * @param tenantId - Tenant ID
   * @param testCode - Lab test code
   * @returns Full lab test data
   */
  static async getByCode(tenantId: string, testCode: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return db.labTest.findUnique({
      where: {
        code: testCode,
      },
    });
  }

  /**
   * List all active lab tests for a tenant
   *
   * @param tenantId - Tenant ID
   * @returns Array of lab tests
   */
  static async listActive(tenantId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return db.labTest.findMany({
      where: {
        tenantId,
        isActive: true,
      },
      orderBy: {
        name: "asc",
      },
    });
  }

  /**
   * Get all lab tests for a tenant with equipment relation
   * Used by GET /api/lab-tests endpoint
   *
   * @param tenantId - Tenant ID
   * @param filters - Optional filters (reserved for future use)
   * @returns Array of lab tests with equipment relation
   *
   * Business Logic:
   * - Returns all tests (active and inactive) for tenant
   * - Includes equipment relation with selected fields
   * - Orders by creation date (newest first)
   *
   * Tenant Isolation:
   * - Filters by tenantId to ensure data isolation
   */
  static async getLabTests(
    tenantId: string,
    filters?: {
      // Reserved for future filtering options
      // e.g., category?: string, isActive?: boolean
    },
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return db.labTest.findMany({
      where: {
        tenantId,
      },
      include: {
        equipment: {
          select: {
            id: true,
            name: true,
            type: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  /**
   * Get a single lab test by ID
   * Used by GET /api/lab-tests/[id] endpoint
   *
   * @param tenantId - Tenant ID
   * @param testId - Lab test ID
   * @returns Lab test or null if not found
   *
   * Business Logic:
   * - Retrieves a single lab test by ID
   * - Includes equipment relation with selected fields
   * - Returns null if test not found or doesn't belong to tenant
   *
   * Tenant Isolation:
   * - Filters by tenantId to ensure data isolation
   * - Only returns test if it belongs to the specified tenant
   */
  static async getLabTestById(tenantId: string, testId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return db.labTest.findUnique({
      where: {
        id: testId,
        tenantId,
      },
      include: {
        equipment: {
          select: {
            id: true,
            name: true,
            type: true,
          },
        },
      },
    });
  }

  /**
   * Create a new lab test
   * Used by POST /api/lab-tests endpoint
   *
   * @param tenantId - Tenant ID
   * @param data - Lab test creation data
   * @returns Created lab test
   *
   * Business Logic:
   * - Creates a new lab test with all provided fields
   * - Associates with tenant context
   * - Optionally connects to equipment if equipmentId provided
   * - Returns created lab test with all fields
   *
   * Tenant Isolation:
   * - Associates lab test with tenantId
   * - Ensures test belongs to the specified tenant
   */
  static async createLabTest(
    tenantId: string,
    data: {
      code: string;
      name: string;
      category: string;
      subCategory?: string | null;
      mrp: number;
      b2bPrice?: number | null;
      homeCollectionCharge?: number;
      sampleType?: string | null;
      sampleVolume?: string | null;
      container?: string | null;
      turnaroundTime?: number;
      methodology?: string | null;
      equipmentId?: string | null;
      normalRangeMale?: string | null;
      normalRangeFemale?: string | null;
      normalRangeChild?: string | null;
      unit?: string | null;
      criticalValueMin?: string | null;
      criticalValueMax?: string | null;
      nablAccredited?: boolean;
      capAccredited?: boolean;
      ayushmanEligible?: boolean;
      gstRate?: number;
      hsnCode?: string | null;
      requiresFasting?: boolean;
      fastingHours?: number | null;
      morningOnly?: boolean;
      requiresConsent?: boolean;
      testingDuration?: number;
      capacityWeight?: number;
      instructions?: string | null;
      isActive?: boolean;
    },
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Extract equipmentId to use relation syntax
    const { equipmentId, ...restData } = data;

    // Build create data with tenant association
    const createData: any = {
      tenantId,
      ...restData,
    };

    // Use equipment relation if equipmentId is provided
    if (equipmentId) {
      createData.equipment = { connect: { id: equipmentId } };
    }

    return db.labTest.create({
      data: createData,
    });
  }

  /**
   * Update an existing lab test
   * Used by PUT /api/lab-tests/[id] endpoint
   *
   * @param tenantId - Tenant ID
   * @param testId - Lab test ID
   * @param data - Lab test update data
   * @returns Updated lab test
   *
   * Business Logic:
   * - Updates an existing lab test with provided fields
   * - Applies default values to optional fields
   * - Verifies tenant ownership before update
   * - Returns updated lab test
   *
   * Tenant Isolation:
   * - Verifies test belongs to tenant before update
   * - Only updates test if it belongs to the specified tenant
   *
   * Error Handling:
   * - Throws error if test not found or doesn't belong to tenant
   */
  static async updateLabTest(
    tenantId: string,
    testId: string,
    data: {
      code?: string;
      name?: string;
      category?: string;
      subCategory?: string | null;
      mrp?: number;
      b2bPrice?: number | null;
      homeCollectionCharge?: number;
      sampleType?: string;
      sampleVolume?: string | null;
      container?: string | null;
      turnaroundTime?: number;
      methodology?: string | null;
      equipmentId?: string | null;
      normalRangeMale?: string | null;
      normalRangeFemale?: string | null;
      normalRangeChild?: string | null;
      unit?: string | null;
      criticalValueMin?: number | null;
      criticalValueMax?: number | null;
      nablAccredited?: boolean;
      capAccredited?: boolean;
      ayushmanEligible?: boolean;
      gstRate?: number;
      hsnCode?: string | null;
      requiresFasting?: boolean;
      requiresConsent?: boolean;
      instructions?: string | null;
      isActive?: boolean;
    },
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify test exists and belongs to tenant
    const existingTest = await db.labTest.findUnique({
      where: {
        id: testId,
        tenantId,
      },
    });

    if (!existingTest) {
      throw new Error("Lab test not found");
    }

    // Apply default values (matching current API behavior)
    const updateData = {
      code: data.code,
      name: data.name,
      category: data.category,
      subCategory: data.subCategory || null,
      mrp: data.mrp,
      b2bPrice: data.b2bPrice || null,
      homeCollectionCharge: data.homeCollectionCharge ?? 0,
      sampleType: data.sampleType,
      sampleVolume: data.sampleVolume || null,
      container: data.container || null,
      turnaroundTime: data.turnaroundTime ?? 24,
      methodology: data.methodology || null,
      equipmentId: data.equipmentId || null,
      normalRangeMale: data.normalRangeMale || null,
      normalRangeFemale: data.normalRangeFemale || null,
      normalRangeChild: data.normalRangeChild || null,
      unit: data.unit || null,
      criticalValueMin: data.criticalValueMin || null,
      criticalValueMax: data.criticalValueMax || null,
      nablAccredited: data.nablAccredited ?? false,
      capAccredited: data.capAccredited ?? false,
      ayushmanEligible: data.ayushmanEligible ?? false,
      gstRate: data.gstRate ?? 5,
      hsnCode: data.hsnCode || null,
      requiresFasting: data.requiresFasting ?? false,
      requiresConsent: data.requiresConsent ?? false,
      instructions: data.instructions || null,
      isActive: data.isActive ?? true,
    };

    return db.labTest.update({
      where: { id: testId },
      data: updateData,
    });
  }

  /**
   * Delete a lab test
   * Used by DELETE /api/lab-tests/[id] endpoint
   *
   * @param tenantId - Tenant ID
   * @param testId - Lab test ID
   * @returns void
   *
   * Business Logic:
   * - Deletes an existing lab test
   * - Verifies tenant ownership before deletion
   *
   * Tenant Isolation:
   * - Verifies test belongs to tenant before deletion
   * - Only deletes test if it belongs to the specified tenant
   *
   * Error Handling:
   * - Throws error if test not found or doesn't belong to tenant
   */
  static async deleteLabTest(tenantId: string, testId: string): Promise<void> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify test exists and belongs to tenant
    const existingTest = await db.labTest.findUnique({
      where: {
        id: testId,
        tenantId,
      },
    });

    if (!existingTest) {
      throw new Error("Lab test not found");
    }

    await db.labTest.delete({
      where: { id: testId },
    });
  }
}
