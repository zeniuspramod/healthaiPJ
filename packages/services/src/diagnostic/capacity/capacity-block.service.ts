/**
 * Capacity Block Service
 *
 * Responsibility: Basic CRUD operations for capacity blocks
 *
 * Business Rules:
 * - Each capacity block is unique per tenant, service type, date, and hour
 * - Available capacity = total capacity initially
 * - Scheduled and walk-in counts start at 0
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import { CapacityValidationService } from "./capacity-validation.service";
import type {
  CapacityBlock,
  CreateCapacityBlockInput,
  UpdateCapacityBlockInput,
  CapacityBlockFilters,
  PaginatedCapacityBlocks,
} from "./capacity-utils";

/**
 * CapacityBlockService
 *
 * Handles CRUD operations for capacity blocks
 */
export class CapacityBlockService {
  /**
   * Create a single capacity block
   *
   * @param tenantId - Tenant identifier
   * @param data - Capacity block data
   * @returns Created capacity block
   *
   * Business Logic:
   * - Validates no duplicate block exists for same tenant, service type, date, and hour
   * - Sets availableCapacity equal to totalCapacity initially
   * - Initializes scheduledCount and walkinCount to 0
   *
   * Validations:
   * - Checks for existing block with same unique key
   * - Throws error if duplicate found
   *
   * Side Effects:
   * - Creates new capacity block in database
   */
  static async create(
    tenantId: string,
    data: CreateCapacityBlockInput,
  ): Promise<CapacityBlock> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Validation: Check for duplicate
    await CapacityValidationService.validateNoDuplicate(tenantId, data);

    // Create capacity block
    const capacityBlock = await db.capacityBlock.create({
      data: {
        tenantId,
        serviceType: data.serviceType,
        date: data.date,
        hourBlock: data.hourBlock,
        totalCapacity: data.totalCapacity,
        availableCapacity: data.totalCapacity,
        scheduledCount: 0,
        walkinCount: 0,
        equipmentId: data.equipmentId,
        roomId: data.roomId,
      },
    });

    return capacityBlock;
  }

  /**
   * Create multiple capacity blocks
   *
   * @param tenantId - Tenant identifier
   * @param data - Array of capacity block data
   * @returns Array of created capacity blocks
   *
   * Business Logic:
   * - Validates input is not empty
   * - Checks for duplicates across all input blocks
   * - Creates all blocks in a single operation
   *
   * Validations:
   * - Input array must not be empty
   * - No duplicate blocks in input
   * - No existing blocks with same unique keys
   *
   * @throws Error if input is empty or duplicates exist
   */
  static async createCapacityBlocks(
    tenantId: string,
    data: CreateCapacityBlockInput[],
  ): Promise<CapacityBlock[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Validate input is not empty
    if (!data || data.length === 0) {
      throw new Error("Cannot create capacity blocks: input array is empty");
    }

    // Validate no duplicates
    await CapacityValidationService.validateNoDuplicates(tenantId, data);

    // Create all blocks
    await db.capacityBlock.createMany({
      data: data.map((block) => ({
        tenantId,
        serviceType: block.serviceType,
        date: block.date,
        hourBlock: block.hourBlock,
        totalCapacity: block.totalCapacity,
        availableCapacity: block.totalCapacity,
        scheduledCount: 0,
        walkinCount: 0,
        equipmentId: block.equipmentId,
        roomId: block.roomId,
      })),
    });

    // Return created blocks
    return db.capacityBlock.findMany({
      where: {
        tenantId,
        date: data[0].date,
        serviceType: data[0].serviceType,
      },
      orderBy: {
        hourBlock: "asc",
      },
    });
  }

  /**
   * Find capacity block by ID
   *
   * @param tenantId - Tenant identifier
   * @param id - Capacity block ID
   * @returns Capacity block or null if not found
   */
  static async findById(
    tenantId: string,
    id: string,
  ): Promise<CapacityBlock | null> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return db.capacityBlock.findFirst({
      where: {
        id,
        tenantId,
      },
    });
  }

  /**
   * Get capacity blocks with filters and pagination
   *
   * @param tenantId - Tenant identifier
   * @param filters - Filter options (page, pageSize, date, serviceType, status, isActive)
   * @returns Paginated capacity blocks
   *
   * Business Logic:
   * - Supports pagination with default page size of 20
   * - Filters by date (full day range), service type, status, and active state
   * - Orders by date and hour block ascending
   * - Returns pagination metadata
   */
  static async getCapacityBlocks(
    tenantId: string,
    filters: CapacityBlockFilters = {},
  ): Promise<PaginatedCapacityBlocks> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Extract and set defaults for pagination
    const page = filters.page || 1;
    const pageSize = filters.pageSize || 20;

    // Build where clause
    const where: any = {
      tenantId,
    };

    // Date filter - create date range for full day
    if (filters.date) {
      const targetDate = new Date(filters.date);
      const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
      const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));
      where.date = {
        gte: startOfDay,
        lte: endOfDay,
      };
    }

    // Service type filter
    if (filters.serviceType && filters.serviceType !== "both") {
      where.serviceType = filters.serviceType;
    }

    // Status filter
    if (filters.status) {
      where.status = filters.status;
    }

    // Active filter
    if (filters.isActive !== undefined) {
      where.isActive = filters.isActive;
    }

    // Get total count for pagination
    const totalRecords = await db.capacityBlock.count({ where });

    // Get paginated blocks
    const data = await db.capacityBlock.findMany({
      where,
      orderBy: [{ date: "asc" }, { hourBlock: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    return {
      data,
      pagination: {
        currentPage: page,
        pageSize,
        totalRecords,
        totalPages: Math.ceil(totalRecords / pageSize),
      },
    };
  }

  /**
   * List capacity blocks for a date range
   *
   * @param tenantId - Tenant identifier
   * @param startDate - Start date
   * @param endDate - End date
   * @param serviceType - Optional service type filter ('lab', 'imaging', or 'both')
   * @returns Array of capacity blocks
   *
   * Business Logic:
   * - Queries all capacity blocks within the date range
   * - Filters by service type if specified (excludes filter if 'both')
   * - Orders by date, service type, and hour block
   * - No pagination (returns all matching blocks)
   */
  static async listCapacityBlocks(
    tenantId: string,
    startDate: Date,
    endDate: Date,
    serviceType?: "lab" | "imaging" | "both",
  ): Promise<CapacityBlock[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Build where clause
    const where: any = {
      tenantId,
      date: {
        gte: startDate,
        lte: endDate,
      },
    };

    // Filter by service type if specified and not 'both'
    if (serviceType && serviceType !== "both") {
      where.serviceType = serviceType;
    }

    // Get all blocks in range
    const blocks = await db.capacityBlock.findMany({
      where,
      orderBy: [{ date: "asc" }, { serviceType: "asc" }, { hourBlock: "asc" }],
    });

    return blocks;
  }

  /**
   * Update capacity block
   *
   * @param tenantId - Tenant identifier
   * @param id - Capacity block ID
   * @param data - Update data
   * @returns Updated capacity block
   *
   * Business Logic:
   * - Verifies block exists before updating
   * - Allows updating capacity, counts, status, and assignments
   *
   * @throws Error if capacity block not found
   */
  static async update(
    tenantId: string,
    id: string,
    data: UpdateCapacityBlockInput,
  ): Promise<CapacityBlock> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify exists
    const existing = await this.findById(tenantId, id);
    if (!existing) {
      throw new Error("Capacity block not found");
    }

    // Update
    const updated = await db.capacityBlock.update({
      where: { id, tenantId },
      data: {
        totalCapacity: data.totalCapacity,
        availableCapacity: data.availableCapacity,
        scheduledCount: data.scheduledCount,
        walkinCount: data.walkinCount,
        status: data.status,
        blockReason: data.blockReason,
        isActive: data.isActive,
        equipmentId: data.equipmentId,
        roomId: data.roomId,
      },
    });

    return updated;
  }

  /**
   * Delete capacity block (soft delete preferred)
   *
   * @param tenantId - Tenant identifier
   * @param id - Capacity block ID
   * @returns Deleted capacity block
   *
   * Business Logic:
   * - Soft deletes by setting isActive to false
   * - Preserves data for historical records
   *
   * @throws Error if capacity block not found
   */
  static async delete(tenantId: string, id: string): Promise<CapacityBlock> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify exists
    const existing = await this.findById(tenantId, id);
    if (!existing) {
      throw new Error("Capacity block not found");
    }

    // Soft delete (preferred)
    const deleted = await db.capacityBlock.update({
      where: { id, tenantId },
      data: { isActive: false },
    });

    return deleted;
  }
}
