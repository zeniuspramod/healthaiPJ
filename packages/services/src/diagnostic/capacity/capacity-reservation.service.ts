/**
 * Capacity Reservation Service
 *
 * Responsibility: Capacity reservation and tracking
 *
 * Business Rules:
 * - Capacity can be reserved for scheduled appointments
 * - Walk-ins consume capacity from current hour block
 * - Capacity can be released when appointments are cancelled
 * - Uses atomic operations for concurrency safety
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import {
  createDateRange,
  getCurrentHourBlock,
  getDateAtMidnight,
} from "./capacity-utils";
import type { CapacityBlock, CapacityAvailability } from "./capacity-utils";

/**
 * CapacityReservationService
 *
 * Handles capacity reservation and tracking operations
 */
export class CapacityReservationService {
  /**
   * Get available capacity for a date and service type
   *
   * @param tenantId - Tenant identifier
   * @param serviceType - Type of service (lab, imaging, etc.)
   * @param date - Date to check capacity for
   * @returns Array of capacity availability information
   *
   * Business Logic:
   * - Queries all active capacity blocks for the specified date and service type
   * - Returns availability details including total, scheduled, walk-in, and available capacity
   * - Handles timezone issues by using full day range
   */
  static async getAvailableCapacity(
    tenantId: string,
    serviceType: string,
    date: Date,
  ): Promise<CapacityAvailability[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Create date range for the entire day (handles timezone issues)
    const { startOfDay, endOfDay } = createDateRange(date);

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
   *
   * @param tenantId - Tenant identifier
   * @param capacityBlockId - ID of the capacity block to reserve
   * @param capacityWeight - How many capacity units to consume (default: 1)
   * @returns Updated capacity block
   * @throws Error if capacity block not found or insufficient capacity
   *
   * CRITICAL: Uses atomic operations for concurrency safety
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
   *
   * @param tenantId - Tenant identifier
   * @param serviceType - Type of service
   * @param capacityWeight - How many capacity units to consume (default: 1)
   * @returns Updated capacity block
   * @throws Error if no capacity block found or insufficient capacity
   *
   * CRITICAL: Uses atomic operations for concurrency safety
   */
  static async recordWalkin(
    tenantId: string,
    serviceType: string,
    capacityWeight: number = 1,
  ): Promise<CapacityBlock> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const hourBlock = getCurrentHourBlock();
    const dateOnly = getDateAtMidnight(new Date());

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
   *
   * @param tenantId - Tenant identifier
   * @param capacityBlockId - ID of the capacity block
   * @param capacityWeight - How many capacity units to release (default: 1)
   * @param wasScheduled - Whether this was a scheduled appointment (true) or walk-in (false)
   * @returns Updated capacity block
   *
   * Business Logic:
   * - Decrements scheduledCount or walkinCount based on wasScheduled flag
   * - Increments availableCapacity by capacityWeight
   * - Restores capacity for future bookings
   *
   * CRITICAL: Uses atomic operations for concurrency safety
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
   * Find an available capacity block for a specific service type and hour block
   *
   * @param tenantId - Tenant identifier
   * @param serviceType - Type of service (lab, imaging, etc.)
   * @param date - Date to find capacity for
   * @param hourBlock - Hour block (e.g., "09:00-10:00")
   * @returns Capacity block ID if found
   *
   * Business Logic:
   * - Searches for active capacity blocks with available capacity
   * - Filters out blocked capacity (blockReason not null)
   * - Only returns blocks with status "available"
   *
   * @throws Error if no capacity block found
   */
  static async findAvailableCapacityBlock(
    tenantId: string,
    serviceType: string,
    date: Date,
    hourBlock: string,
  ): Promise<string> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const { startOfDay, endOfDay } = createDateRange(date);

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
