/**
 * ImagingServiceService
 *
 * Service for managing imaging services and their scheduling constraints
 * Part of TestConstraint refactor - constraints now embedded in ImagingService model
 * Following ADR-001: All database access through service layer
 */

import { getDiagnosticTenantContext } from "@healthai/database";

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

/**
 * Input type for creating an imaging service
 * All fields must exist in Prisma ImagingService schema
 */
export interface CreateImagingServiceInput {
  code: string;
  name: string;
  category: string;
  subCategory?: string | null;
  mrp: number;
  b2bPrice?: number | null;
  testingDuration: number;
  turnaroundTime: number;
  equipmentId?: string | null;
  requiresFasting: boolean;
  morningOnly: boolean;
  requiresContrast: boolean;
  requiresConsent: boolean;
  capacityWeight: number;
  radiationExposure?: string | null;
  preparation?: string | null;
  gstRate: number;
  hsnCode?: string | null;
  isActive: boolean;
}

/**
 * Input type for updating an imaging service
 * All fields are optional except those required by business logic
 * All fields must exist in Prisma ImagingService schema
 */
export interface UpdateImagingServiceInput {
  code?: string;
  name?: string;
  category?: string;
  subCategory?: string | null;
  mrp?: number;
  b2bPrice?: number | null;
  testingDuration?: number;
  turnaroundTime?: number;
  equipmentId?: string | null;
  requiresFasting?: boolean;
  morningOnly?: boolean;
  requiresContrast?: boolean;
  requiresConsent?: boolean;
  capacityWeight?: number;
  radiationExposure?: string | null;
  preparation?: string | null;
  gstRate?: number;
  hsnCode?: string | null;
  isActive?: boolean;
}

/**
 * Filters for querying imaging services
 */
export interface ImagingServiceFilters {
  category?: string;
  isActive?: boolean;
  search?: string;
}

// ============================================================================
// SERVICE CLASS
// ============================================================================

export class ImagingServiceService {
  // ==========================================================================
  // CREATE OPERATIONS
  // ==========================================================================

  /**
   * Create a new imaging service
   *
   * @param tenantId - Tenant identifier
   * @param data - Imaging service data
   * @returns Created imaging service
   *
   * Business Logic:
   * - Creates a new imaging service in the catalog
   * - Associates the service with the tenant
   * - All fields are validated by the API layer before reaching this method
   *
   * Validations:
   * - Tenant ID must be provided
   * - Service code must be unique (enforced by database constraint)
   * - All required fields must be present in data
   *
   * Side Effects:
   * - New imaging service becomes available for ordering
   */
  static async createImagingService(
    tenantId: string,
    data: CreateImagingServiceInput,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Create imaging service with tenant association
    const service = await db.imagingService.create({
      data: {
        tenantId,
        code: data.code,
        name: data.name,
        category: data.category,
        subCategory: data.subCategory,
        mrp: data.mrp,
        b2bPrice: data.b2bPrice,
        testingDuration: data.testingDuration,
        turnaroundTime: data.turnaroundTime,
        equipmentId: data.equipmentId,
        requiresFasting: data.requiresFasting,
        morningOnly: data.morningOnly,
        requiresContrast: data.requiresContrast,
        requiresConsent: data.requiresConsent,
        capacityWeight: data.capacityWeight,
        radiationExposure: data.radiationExposure,
        preparation: data.preparation,
        gstRate: data.gstRate,
        hsnCode: data.hsnCode,
        isActive: data.isActive,
      },
    });

    return service;
  }

  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  /**
   * Get all imaging services for a tenant
   *
   * @param tenantId - Tenant identifier
   * @param filters - Optional filters for querying imaging services
   * @returns Array of imaging services with equipment relation
   *
   * Business Logic:
   * - Retrieves all imaging services for the tenant
   * - Includes equipment relation with selected fields
   * - Orders by creation date descending (newest first)
   * - Supports optional filtering by category and active status
   *
   * Validations:
   * - Tenant ID must be provided
   * - Results are automatically filtered by tenant context
   */
  static async getImagingServices(
    tenantId: string,
    filters: ImagingServiceFilters = {},
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Build where clause with tenant isolation
    const where: any = {
      tenantId,
    };

    // Apply optional filters
    if (filters.category) {
      where.category = filters.category;
    }

    if (filters.isActive !== undefined) {
      where.isActive = filters.isActive;
    }

    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search, mode: "insensitive" } },
        { code: { contains: filters.search, mode: "insensitive" } },
      ];
    }

    // Query imaging services with equipment relation
    const services = await db.imagingService.findMany({
      where,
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

    return services;
  }

  /**
   * Get a single imaging service by ID
   *
   * @param tenantId - Tenant identifier
   * @param id - Imaging service ID
   * @returns Imaging service with equipment relation or null if not found
   *
   * Business Logic:
   * - Retrieves a specific imaging service by ID
   * - Includes equipment relation with selected fields
   * - Verifies tenant ownership (returns null if service doesn't belong to tenant)
   *
   * Validations:
   * - Tenant ID must be provided
   * - Service ID must be provided
   * - Service must belong to the requesting tenant
   */
  static async getImagingServiceById(tenantId: string, id: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Query imaging service by ID with tenant isolation
    const service = await db.imagingService.findFirst({
      where: {
        id,
        tenantId, // Ensure tenant ownership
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

    return service;
  }

  /**
   * Get scheduling constraints for an imaging service
   * Used by slot availability logic to filter and calculate capacity
   *
   * @param tenantId - Tenant ID
   * @param serviceCode - Imaging service code (e.g., "XRAY_CHEST_001")
   * @returns Scheduling constraint data
   */
  static async getSchedulingConstraints(
    tenantId: string,
    serviceCode: string,
  ): Promise<{
    testingDuration: number;
    requiresFasting: boolean;
    morningOnly: boolean;
    capacityWeight: number;
    equipment: string | null;
  }> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const service = await db.imagingService.findUnique({
      where: {
        code: serviceCode,
      },
      select: {
        testingDuration: true,
        requiresFasting: true,
        morningOnly: true,
        capacityWeight: true,
        equipmentId: true,
      },
    });

    if (!service) {
      throw new Error(`Imaging service not found: ${serviceCode}`);
    }

    return {
      testingDuration: service.testingDuration,
      requiresFasting: service.requiresFasting,
      morningOnly: service.morningOnly,
      capacityWeight: service.capacityWeight,
      equipment: service.equipmentId,
    };
  }

  /**
   * Get full imaging service details
   *
   * @param tenantId - Tenant ID
   * @param serviceCode - Imaging service code
   * @returns Full imaging service data
   */
  static async getByCode(tenantId: string, serviceCode: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return db.imagingService.findUnique({
      where: {
        code: serviceCode,
      },
      include: {
        equipment: true,
      },
    });
  }

  /**
   * List all active imaging services for a tenant
   *
   * @param tenantId - Tenant ID
   * @param category - Optional category filter (e.g., "xray", "ct", "mri")
   * @returns Array of imaging services
   */
  static async listActive(tenantId: string, category?: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return db.imagingService.findMany({
      where: {
        tenantId,
        isActive: true,
        ...(category && { category }),
      },
      orderBy: {
        name: "asc",
      },
    });
  }

  // ==========================================================================
  // UPDATE OPERATIONS
  // ==========================================================================

  /**
   * Update an existing imaging service
   *
   * @param tenantId - Tenant identifier
   * @param id - Imaging service ID
   * @param data - Update data
   * @returns Updated imaging service or null if not found
   *
   * Business Logic:
   * - Updates an existing imaging service in the catalog
   * - Verifies tenant ownership before allowing update
   * - Handles equipment relation (connect/disconnect)
   * - Applies default values for optional fields
   *
   * Validations:
   * - Tenant ID must be provided
   * - Service ID must be provided
   * - Service must belong to the requesting tenant
   * - All fields are validated by the API layer before reaching this method
   *
   * Side Effects:
   * - Updated imaging service reflects changes immediately
   * - Equipment relation may be connected or disconnected
   */
  static async updateImagingService(
    tenantId: string,
    id: string,
    data: UpdateImagingServiceInput,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // First verify tenant ownership
    const existingService = await db.imagingService.findFirst({
      where: {
        id,
        tenantId,
      },
    });

    if (!existingService) {
      return null;
    }

    // Build update data object
    const updateData: any = {};

    // Add provided fields to update data
    if (data.code !== undefined) updateData.code = data.code;
    if (data.name !== undefined) updateData.name = data.name;
    if (data.category !== undefined) updateData.category = data.category;
    if (data.subCategory !== undefined)
      updateData.subCategory = data.subCategory;
    if (data.mrp !== undefined) updateData.mrp = data.mrp;
    if (data.b2bPrice !== undefined) updateData.b2bPrice = data.b2bPrice;
    if (data.testingDuration !== undefined)
      updateData.testingDuration = data.testingDuration;
    if (data.turnaroundTime !== undefined)
      updateData.turnaroundTime = data.turnaroundTime;
    if (data.requiresFasting !== undefined)
      updateData.requiresFasting = data.requiresFasting;
    if (data.morningOnly !== undefined)
      updateData.morningOnly = data.morningOnly;
    if (data.requiresContrast !== undefined)
      updateData.requiresContrast = data.requiresContrast;
    if (data.requiresConsent !== undefined)
      updateData.requiresConsent = data.requiresConsent;
    if (data.capacityWeight !== undefined)
      updateData.capacityWeight = data.capacityWeight;
    if (data.radiationExposure !== undefined)
      updateData.radiationExposure = data.radiationExposure;
    if (data.preparation !== undefined)
      updateData.preparation = data.preparation;
    if (data.gstRate !== undefined) updateData.gstRate = data.gstRate;
    if (data.hsnCode !== undefined) updateData.hsnCode = data.hsnCode;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;

    // Handle equipment relation
    if (data.equipmentId !== undefined) {
      if (data.equipmentId) {
        updateData.equipment = { connect: { id: data.equipmentId } };
      } else {
        updateData.equipment = { disconnect: true };
      }
    }

    // Update imaging service
    const service = await db.imagingService.update({
      where: { id },
      data: updateData,
    });

    return service;
  }

  // ==========================================================================
  // DELETE OPERATIONS
  // ==========================================================================

  /**
   * Delete an imaging service
   *
   * @param tenantId - Tenant identifier
   * @param id - Imaging service ID
   * @returns Success confirmation or null if not found
   *
   * Business Logic:
   * - Deletes an imaging service from the catalog
   * - Verifies tenant ownership before allowing delete
   *
   * Validations:
   * - Tenant ID must be provided
   * - Service ID must be provided
   * - Service must belong to the requesting tenant
   *
   * Side Effects:
   * - Imaging service is permanently removed
   * - May fail if service has related orders (database constraint)
   */
  static async deleteImagingService(tenantId: string, id: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // First verify tenant ownership
    const existingService = await db.imagingService.findFirst({
      where: {
        id,
        tenantId,
      },
    });

    if (!existingService) {
      return null;
    }

    // Delete imaging service
    await db.imagingService.delete({
      where: { id },
    });

    return { success: true };
  }
}
