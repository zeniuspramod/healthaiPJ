/**
 * Capacity Orchestrator Service
 *
 * Facade maintaining original API while delegating to specialized services
 * Follows ADR-001: Service Layer Pattern
 *
 * Purpose: Zero breaking changes - all existing code continues to work
 */

import { CapacityValidationService } from "./capacity-validation.service";
import { CapacityBlockService } from "./capacity-block.service";
import { CapacityReservationService } from "./capacity-reservation.service";
import { CapacityGenerationService } from "./capacity-generation.service";
import { CapacityBreakService } from "./capacity-break.service";
import type {
  CapacityBlock,
  CreateCapacityBlockInput,
  UpdateCapacityBlockInput,
  CapacityBlockFilters,
  PaginatedCapacityBlocks,
  SmartBulkCapacityInput,
  SmartBulkCapacityResult,
  CreateBreaksInput,
  CreateBreaksResult,
  CapacityAvailability,
} from "./capacity-utils";

/**
 * CapacityService
 *
 * Orchestrator service for capacity operations
 * Maintains original API while delegating to specialized services
 */
export class CapacityService {
  // ==========================================================================
  // CREATE OPERATIONS
  // ==========================================================================

  static async create(
    tenantId: string,
    data: CreateCapacityBlockInput,
  ): Promise<CapacityBlock> {
    return CapacityBlockService.create(tenantId, data);
  }

  static async createCapacityBlocks(
    tenantId: string,
    data: CreateCapacityBlockInput[],
  ): Promise<CapacityBlock[]> {
    return CapacityBlockService.createCapacityBlocks(tenantId, data);
  }

  static async createCapacityBlocksWithSmartGeneration(
    tenantId: string,
    input: SmartBulkCapacityInput,
  ): Promise<SmartBulkCapacityResult> {
    return CapacityGenerationService.createCapacityBlocksWithSmartGeneration(
      tenantId,
      input,
    );
  }

  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  static async findById(
    tenantId: string,
    id: string,
  ): Promise<CapacityBlock | null> {
    return CapacityBlockService.findById(tenantId, id);
  }

  static async getCapacityBlocks(
    tenantId: string,
    filters?: CapacityBlockFilters,
  ): Promise<PaginatedCapacityBlocks> {
    return CapacityBlockService.getCapacityBlocks(tenantId, filters);
  }

  static async listCapacityBlocks(
    tenantId: string,
    startDate: Date,
    endDate: Date,
    serviceType?: "lab" | "imaging" | "both",
  ): Promise<CapacityBlock[]> {
    return CapacityBlockService.listCapacityBlocks(
      tenantId,
      startDate,
      endDate,
      serviceType,
    );
  }

  static async getAvailableCapacity(
    tenantId: string,
    serviceType: string,
    date: Date,
  ): Promise<CapacityAvailability[]> {
    return CapacityReservationService.getAvailableCapacity(
      tenantId,
      serviceType,
      date,
    );
  }

  static async findAvailableCapacityBlock(
    tenantId: string,
    serviceType: string,
    date: Date,
    hourBlock: string,
  ): Promise<string> {
    return CapacityReservationService.findAvailableCapacityBlock(
      tenantId,
      serviceType,
      date,
      hourBlock,
    );
  }

  // ==========================================================================
  // UPDATE OPERATIONS
  // ==========================================================================

  static async update(
    tenantId: string,
    id: string,
    data: UpdateCapacityBlockInput,
  ): Promise<CapacityBlock> {
    return CapacityBlockService.update(tenantId, id, data);
  }

  // ==========================================================================
  // DELETE OPERATIONS
  // ==========================================================================

  static async delete(tenantId: string, id: string): Promise<CapacityBlock> {
    return CapacityBlockService.delete(tenantId, id);
  }

  // ==========================================================================
  // BUSINESS LOGIC OPERATIONS
  // ==========================================================================

  static async reserveCapacity(
    tenantId: string,
    capacityBlockId: string,
    capacityWeight: number = 1,
  ): Promise<CapacityBlock> {
    return CapacityReservationService.reserveCapacity(
      tenantId,
      capacityBlockId,
      capacityWeight,
    );
  }

  static async recordWalkin(
    tenantId: string,
    serviceType: string,
    capacityWeight: number = 1,
  ): Promise<CapacityBlock> {
    return CapacityReservationService.recordWalkin(
      tenantId,
      serviceType,
      capacityWeight,
    );
  }

  static async releaseCapacity(
    tenantId: string,
    capacityBlockId: string,
    capacityWeight: number = 1,
    wasScheduled: boolean = true,
  ): Promise<CapacityBlock> {
    return CapacityReservationService.releaseCapacity(
      tenantId,
      capacityBlockId,
      capacityWeight,
      wasScheduled,
    );
  }

  static async createBreaks(
    tenantId: string,
    input: CreateBreaksInput,
  ): Promise<CreateBreaksResult> {
    return CapacityBreakService.createBreaks(tenantId, input);
  }

  // ==========================================================================
  // VALIDATION OPERATIONS (Optional - for direct access)
  // ==========================================================================

  static async validateNoDuplicate(
    tenantId: string,
    data: CreateCapacityBlockInput,
  ): Promise<boolean> {
    return CapacityValidationService.validateNoDuplicate(tenantId, data);
  }

  static async validateNoDuplicates(
    tenantId: string,
    data: CreateCapacityBlockInput[],
  ): Promise<boolean> {
    return CapacityValidationService.validateNoDuplicates(tenantId, data);
  }
}
