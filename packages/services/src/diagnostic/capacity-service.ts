import { getDiagnosticTenantContext } from "@healthai/database";
import type { DiagnosticTypes } from "@healthai/database";

type CapacityBlock = DiagnosticTypes.CapacityBlock;

/**
 * Input for creating capacity blocks
 */
export interface CapacityBlockCreateInput {
  serviceType: string;
  date: Date;
  hourBlock: string;
  totalCapacity: number;
  equipmentId?: string;
  roomId?: string;
}

/**
 * Capacity availability information
 */
export interface CapacityAvailability {
  id: string;
  hourBlock: string;
  totalCapacity: number;
  scheduledCount: number;
  walkinCount: number;
  availableCapacity: number;
  isAvailable: boolean;
}

/**
 * Service for managing capacity-based scheduling
 * Follows ADR-001: Service Layer Pattern
 */
export class CapacityService {
  /**
   * Create capacity blocks for a date range
   * @param tenantId - Tenant identifier
   * @param input - Array of capacity block configurations
   * @returns Created capacity blocks
   * @throws Error if duplicate blocks exist
   */
  static async createCapacityBlocks(
    tenantId: string,
    input: CapacityBlockCreateInput[],
  ): Promise<CapacityBlock[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Validate input is not empty
    if (!input || input.length === 0) {
      throw new Error("Cannot create capacity blocks: input array is empty");
    }

    // Validate no duplicates
    for (const block of input) {
      const existing = await db.capacityBlock.findUnique({
        where: {
          tenantId_serviceType_date_hourBlock: {
            tenantId,
            serviceType: block.serviceType,
            date: block.date,
            hourBlock: block.hourBlock,
          },
        },
      });

      if (existing) {
        throw new Error(
          `Capacity block already exists for ${block.serviceType} on ${block.date.toISOString()} at ${block.hourBlock}`,
        );
      }
    }

    // Create all blocks
    await db.capacityBlock.createMany({
      data: input.map((block) => ({
        tenantId,
        serviceType: block.serviceType,
        date: block.date,
        hourBlock: block.hourBlock,
        totalCapacity: block.totalCapacity,
        availableCapacity: block.totalCapacity,
        equipmentId: block.equipmentId,
        roomId: block.roomId,
      })),
    });

    // Return created blocks
    return db.capacityBlock.findMany({
      where: {
        tenantId,
        date: input[0].date,
        serviceType: input[0].serviceType,
      },
      orderBy: {
        hourBlock: "asc",
      },
    });
  }

  /**
   * Get available capacity for a date and service type
   * @param tenantId - Tenant identifier
   * @param serviceType - Type of service (lab, imaging_sonography, etc.)
   * @param date - Date to check capacity for
   * @returns Array of capacity availability information
   */
  static async getAvailableCapacity(
    tenantId: string,
    serviceType: string,
    date: Date,
  ): Promise<CapacityAvailability[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Create date range for the entire day (handles timezone issues)
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const blocks = await db.capacityBlock.findMany({
      where: {
        tenantId,
        serviceType,
        date: {
          gte: startOfDay,
          lte: endOfDay,
        },
        isActive: true,
      },
      orderBy: {
        hourBlock: "asc",
      },
    });

    return blocks.map((block) => ({
      id: block.id,
      hourBlock: block.hourBlock,
      totalCapacity: block.totalCapacity,
      scheduledCount: block.scheduledCount,
      walkinCount: block.walkinCount,
      availableCapacity: block.availableCapacity,
      isAvailable: block.availableCapacity > 0,
    }));
  }

  /**
   * Reserve capacity for a scheduled appointment
   * @param tenantId - Tenant identifier
   * @param capacityBlockId - ID of the capacity block to reserve
   * @param capacityWeight - How many capacity units to consume (default: 1)
   * @returns Updated capacity block
   * @throws Error if capacity block not found or insufficient capacity
   */
  static async reserveCapacity(
    tenantId: string,
    capacityBlockId: string,
    capacityWeight: number = 1,
  ): Promise<CapacityBlock> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const block = await db.capacityBlock.findUnique({
      where: { id: capacityBlockId },
    });

    if (!block) {
      throw new Error("Capacity block not found");
    }

    if (block.availableCapacity < capacityWeight) {
      throw new Error(
        `Insufficient capacity. Need ${capacityWeight}, available ${block.availableCapacity}`,
      );
    }

    return db.capacityBlock.update({
      where: { id: capacityBlockId },
      data: {
        scheduledCount: { increment: 1 },
        availableCapacity: { decrement: capacityWeight },
      },
    });
  }

  /**
   * Record a walk-in patient (consumes capacity)
   * @param tenantId - Tenant identifier
   * @param serviceType - Type of service
   * @param capacityWeight - How many capacity units to consume (default: 1)
   * @returns Updated capacity block
   * @throws Error if no capacity block found or insufficient capacity
   */
  static async recordWalkin(
    tenantId: string,
    serviceType: string,
    capacityWeight: number = 1,
  ): Promise<CapacityBlock> {
    const { db } = await getDiagnosticTenantContext(tenantId);
    const now = new Date();
    const currentHour = now.getHours();
    const hourBlock = `${currentHour.toString().padStart(2, "0")}:00-${(currentHour + 1).toString().padStart(2, "0")}:00`;

    // Get date at midnight for query
    const dateOnly = new Date(now);
    dateOnly.setHours(0, 0, 0, 0);

    const block = await db.capacityBlock.findUnique({
      where: {
        tenantId_serviceType_date_hourBlock: {
          tenantId,
          serviceType,
          date: dateOnly,
          hourBlock,
        },
      },
    });

    if (!block) {
      throw new Error(
        `No capacity block found for current hour (${hourBlock})`,
      );
    }

    if (block.availableCapacity < capacityWeight) {
      throw new Error(
        `Insufficient capacity. Need ${capacityWeight}, available ${block.availableCapacity}`,
      );
    }

    return db.capacityBlock.update({
      where: { id: block.id },
      data: {
        walkinCount: { increment: 1 },
        availableCapacity: { decrement: capacityWeight },
      },
    });
  }

  /**
   * Release capacity when appointment is cancelled or no-show
   * @param tenantId - Tenant identifier
   * @param capacityBlockId - ID of the capacity block
   * @param capacityWeight - How many capacity units to release (default: 1)
   * @param wasScheduled - Whether this was a scheduled appointment (true) or walk-in (false)
   * @returns Updated capacity block
   */
  static async releaseCapacity(
    tenantId: string,
    capacityBlockId: string,
    capacityWeight: number = 1,
    wasScheduled: boolean = true,
  ): Promise<CapacityBlock> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return db.capacityBlock.update({
      where: { id: capacityBlockId },
      data: {
        scheduledCount: wasScheduled ? { decrement: 1 } : undefined,
        walkinCount: !wasScheduled ? { decrement: 1 } : undefined,
        availableCapacity: { increment: capacityWeight },
      },
    });
  }

  /**
   * Get capacity block by ID
   * @param tenantId - Tenant identifier
   * @param capacityBlockId - ID of the capacity block
   * @returns Capacity block or null if not found
   */
  static async findById(
    tenantId: string,
    capacityBlockId: string,
  ): Promise<CapacityBlock | null> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return db.capacityBlock.findFirst({
      where: {
        id: capacityBlockId,
        tenantId,
      },
    });
  }

  /**
   * Find an available capacity block for a specific service type and hour block
   * @param tenantId - Tenant identifier
   * @param serviceType - Type of service (lab, imaging, etc.)
   * @param date - Date to find capacity for
   * @param hourBlock - Hour block (e.g., "09:00-10:00")
   * @returns Capacity block ID if found
   * @throws Error if no capacity block found
   */
  static async findAvailableCapacityBlock(
    tenantId: string,
    serviceType: string,
    date: Date,
    hourBlock: string,
  ): Promise<string> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const capacityBlock = await db.capacityBlock.findFirst({
      where: {
        tenantId,
        serviceType,
        blockReason: null,
        status: "available",
        isActive: true,
        date: {
          gte: startOfDay,
          lte: endOfDay,
        },
        hourBlock,
        availableCapacity: { gt: 0 },
      },
    });

    if (!capacityBlock) {
      throw new Error(
        `No active capacity block found for ${serviceType} at ${hourBlock}`,
      );
    }

    return capacityBlock.id;
  }
}
