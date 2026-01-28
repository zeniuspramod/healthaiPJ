/**
 * Diagnostic Serviceable Area Service
 *
 * Purpose: Manages serviceable areas for diagnostic centers
 *
 * Responsibilities:
 * - Retrieve serviceable areas with filtering
 * - Manage geographic coverage for home collection services
 * - Handle pincode-based service availability
 *
 * Business Rules:
 * - Each pincode is unique per tenant
 * - Areas can be active or inactive
 * - Home collection fees are configurable per area
 * - Areas are tenant-isolated
 */

import { getDiagnosticTenantContext } from "@healthai/database";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Filters for querying serviceable areas
 */
export interface ServiceableAreaFilters {
  isActive?: boolean;
  pincode?: string;
  city?: string;
  state?: string;
  search?: string;
}

/**
 * Input for creating a serviceable area
 */
export interface CreateServiceableAreaInput {
  pincode: string;
  areaName: string;
  city?: string;
  state?: string;
  homeCollectionFee?: number;
}

/**
 * Input for updating a serviceable area
 */
export interface UpdateServiceableAreaInput {
  areaName?: string;
  city?: string;
  state?: string;
  homeCollectionFee?: number;
}

/**
 * ServiceableArea type from schema
 */
export interface ServiceableAreaFromSchema {
  id: string;
  tenantId: string;
  pincode: string;
  areaName: string;
  city: string | null;
  state: string | null;
  isActive: boolean;
  homeCollectionFee: number;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================================================
// SECTION 2: SERVICE CLASS
// ============================================================================

/**
 * DiagnosticServiceableAreaService
 *
 * Handles all serviceable area operations for diagnostic centers
 */
export class DiagnosticServiceableAreaService {
  /**
   * Get serviceable areas with optional filtering
   *
   * @param tenantId - Tenant identifier
   * @param filters - Optional filters for serviceable areas
   * @returns Array of serviceable areas ordered by isActive (desc) and pincode (asc)
   *
   * Business Logic:
   * - Returns all serviceable areas for the tenant by default
   * - Can filter by active status, pincode, city, or state
   * - Supports search across areaName, city, and pincode
   * - Results ordered by active status first, then by pincode
   *
   * Validations:
   * - Tenant ID must be valid
   * - All returned areas belong to the specified tenant
   */
  static async getServiceableAreas(
    tenantId: string,
    filters: ServiceableAreaFilters = {},
  ): Promise<ServiceableAreaFromSchema[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Build where clause with tenant isolation
    const where: any = { tenantId };

    // Apply filters
    if (filters.isActive !== undefined) {
      where.isActive = filters.isActive;
    }

    if (filters.pincode) {
      where.pincode = filters.pincode;
    }

    if (filters.city) {
      where.city = { contains: filters.city, mode: "insensitive" };
    }

    if (filters.state) {
      where.state = { contains: filters.state, mode: "insensitive" };
    }

    if (filters.search) {
      where.OR = [
        { areaName: { contains: filters.search, mode: "insensitive" } },
        { city: { contains: filters.search, mode: "insensitive" } },
        { pincode: { contains: filters.search, mode: "insensitive" } },
      ];
    }

    // Execute query with ordering
    const areas = await db.serviceableArea.findMany({
      where,
      orderBy: [{ isActive: "desc" }, { pincode: "asc" }],
    });

    return areas;
  }

  /**
   * Create a new serviceable area
   *
   * @param tenantId - Tenant identifier
   * @param data - Serviceable area data
   * @returns Created serviceable area
   *
   * Business Logic:
   * - Each pincode must be unique per tenant
   * - Areas are created as active by default
   * - Default home collection fee is 100 if not specified
   *
   * Validations:
   * - Pincode must be exactly 6 digits
   * - Area name is required and trimmed
   * - Pincode must not already exist for this tenant
   *
   * Side Effects:
   * - Creates a new serviceable area record
   */
  static async createServiceableArea(
    tenantId: string,
    data: CreateServiceableAreaInput,
  ): Promise<ServiceableAreaFromSchema> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Validation
    if (!data.pincode || data.pincode.length !== 6) {
      throw new Error("Valid 6-digit pincode is required");
    }

    if (!data.areaName || !data.areaName.trim()) {
      throw new Error("Area name is required");
    }

    // Check if pincode already exists for this tenant
    const existing = await db.serviceableArea.findUnique({
      where: {
        tenantId_pincode: {
          tenantId,
          pincode: data.pincode,
        },
      },
    });

    if (existing) {
      throw new Error("Pincode already exists");
    }

    // Create serviceable area
    const area = await db.serviceableArea.create({
      data: {
        tenantId,
        pincode: data.pincode,
        areaName: data.areaName.trim(),
        city: data.city?.trim() || null,
        state: data.state?.trim() || null,
        homeCollectionFee: data.homeCollectionFee || 100,
        isActive: true,
      },
    });

    return area;
  }

  /**
   * Update a serviceable area
   *
   * @param tenantId - Tenant identifier
   * @param id - Serviceable area ID
   * @param data - Update data
   * @returns Updated serviceable area
   *
   * Business Logic:
   * - Only updates provided fields
   * - Area name is trimmed if provided
   * - City and state are trimmed if provided
   *
   * Validations:
   * - Area must exist and belong to tenant
   * - Area name must not be empty if provided
   */
  static async updateServiceableArea(
    tenantId: string,
    id: string,
    data: UpdateServiceableAreaInput,
  ): Promise<ServiceableAreaFromSchema> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Validation
    if (data.areaName !== undefined && !data.areaName.trim()) {
      throw new Error("Area name is required");
    }

    // Check if area exists and belongs to tenant
    const existing = await db.serviceableArea.findUnique({
      where: { id, tenantId },
    });

    if (!existing) {
      throw new Error("Serviceable area not found");
    }

    // Update serviceable area
    const area = await db.serviceableArea.update({
      where: { id, tenantId },
      data: {
        ...(data.areaName !== undefined && {
          areaName: data.areaName.trim(),
        }),
        ...(data.city !== undefined && { city: data.city?.trim() || null }),
        ...(data.state !== undefined && { state: data.state?.trim() || null }),
        ...(data.homeCollectionFee !== undefined && {
          homeCollectionFee: data.homeCollectionFee,
        }),
      },
    });

    return area;
  }

  /**
   * Delete a serviceable area
   *
   * @param tenantId - Tenant identifier
   * @param id - Serviceable area ID
   * @returns Success indicator
   *
   * Business Logic:
   * - Hard deletes the serviceable area
   *
   * Validations:
   * - Area must exist and belong to tenant
   */
  static async deleteServiceableArea(
    tenantId: string,
    id: string,
  ): Promise<{ success: boolean }> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Check if area exists and belongs to tenant
    const existing = await db.serviceableArea.findUnique({
      where: { id, tenantId },
    });

    if (!existing) {
      throw new Error("Serviceable area not found");
    }

    // Delete serviceable area
    await db.serviceableArea.delete({
      where: { id, tenantId },
    });

    return { success: true };
  }

  /**
   * Toggle the active status of a serviceable area
   *
   * @param tenantId - Tenant identifier
   * @param id - Serviceable area ID
   * @returns Updated serviceable area
   *
   * Business Logic:
   * - Toggles isActive from true to false or false to true
   *
   * Validations:
   * - Area must exist and belong to tenant
   */
  static async toggleServiceableArea(
    tenantId: string,
    id: string,
  ): Promise<ServiceableAreaFromSchema> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Get current area
    const currentArea = await db.serviceableArea.findUnique({
      where: { id, tenantId },
    });

    if (!currentArea) {
      throw new Error("Serviceable area not found");
    }

    // Toggle isActive
    const area = await db.serviceableArea.update({
      where: { id, tenantId },
      data: {
        isActive: !currentArea.isActive,
      },
    });

    return area;
  }
}
