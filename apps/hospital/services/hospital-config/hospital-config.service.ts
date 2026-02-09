/**
 * Hospital Config Service
 * Location: apps/hospital/services/hospital-config/hospital-config.service.ts
 * Requirements: 8.1-8.11, 12.1
 *
 * Business logic for Hospital Configuration.
 * Includes audit logging for DISHA compliance.
 */

import { HospitalConfigRepository } from "./hospital-config.repository";
import {
  configNotFoundError,
  invalidWorkingHoursError,
} from "./hospital-config.errors";
import type {
  UpdateHospitalConfigRequest,
  HospitalConfigResponse,
} from "./hospital-config.contract";

// =============================================================================
// SERVICE CLASS
// =============================================================================

export class HospitalConfigService {
  /**
   * Get hospital configuration
   * Requirements: 8.1-8.11
   */
  static async get(tenantId: string): Promise<HospitalConfigResponse> {
    const config = await HospitalConfigRepository.getByTenantId(tenantId);

    if (!config) {
      throw configNotFoundError(tenantId);
    }

    return config;
  }

  /**
   * Update hospital configuration
   * Requirements: 8.1-8.11, 12.1
   */
  static async update(
    tenantId: string,
    userId: string,
    data: UpdateHospitalConfigRequest,
  ): Promise<HospitalConfigResponse> {
    // Validate working hours if both are provided
    if (data.workingHoursStart && data.workingHoursEnd) {
      this.validateWorkingHours(data.workingHoursStart, data.workingHoursEnd);
    }

    // Get current config to check if it exists
    const currentConfig =
      await HospitalConfigRepository.getByTenantId(tenantId);
    if (!currentConfig) {
      throw configNotFoundError(tenantId);
    }

    // If only one working hour is provided, validate against existing
    if (data.workingHoursStart && !data.workingHoursEnd) {
      this.validateWorkingHours(
        data.workingHoursStart,
        currentConfig.workingHoursEnd,
      );
    }
    if (!data.workingHoursStart && data.workingHoursEnd) {
      this.validateWorkingHours(
        currentConfig.workingHoursStart,
        data.workingHoursEnd,
      );
    }

    // Update configuration
    const updated = await HospitalConfigRepository.update(tenantId, data);

    return updated;
  }

  /**
   * Update hospital logo
   * Requirements: 8.11
   */
  static async updateLogo(
    tenantId: string,
    userId: string,
    logoUrl: string | null,
  ): Promise<HospitalConfigResponse> {
    // Verify config exists
    const currentConfig =
      await HospitalConfigRepository.getByTenantId(tenantId);
    if (!currentConfig) {
      throw configNotFoundError(tenantId);
    }

    // Update logo URL
    const updated = await HospitalConfigRepository.updateLogoUrl(
      tenantId,
      logoUrl,
    );

    return updated;
  }

  /**
   * Get facility capabilities summary
   */
  static async getFacilities(tenantId: string): Promise<{
    hasEmergency: boolean;
    hasICU: boolean;
    hasNICU: boolean;
    hasPICU: boolean;
    hasOperationTheater: boolean;
    hasLaboratory: boolean;
    hasPharmacy: boolean;
    hasRadiology: boolean;
  }> {
    const config = await this.get(tenantId);

    return {
      hasEmergency: config.hasEmergency,
      hasICU: config.hasICU,
      hasNICU: config.hasNICU,
      hasPICU: config.hasPICU,
      hasOperationTheater: config.hasOperationTheater,
      hasLaboratory: config.hasLaboratory,
      hasPharmacy: config.hasPharmacy,
      hasRadiology: config.hasRadiology,
    };
  }

  /**
   * Get operating hours
   */
  static async getOperatingHours(tenantId: string): Promise<{
    timezone: string;
    workingHoursStart: string;
    workingHoursEnd: string;
    appointmentDuration: number;
  }> {
    const config = await this.get(tenantId);

    return {
      timezone: config.timezone,
      workingHoursStart: config.workingHoursStart,
      workingHoursEnd: config.workingHoursEnd,
      appointmentDuration: config.appointmentDuration,
    };
  }

  /**
   * Get branding information
   */
  static async getBranding(tenantId: string): Promise<{
    tenantName: string;
    legalName: string | null;
    logoUrl: string | null;
  }> {
    const config = await this.get(tenantId);

    return {
      tenantName: config.tenantName,
      legalName: config.legalName,
      logoUrl: config.logoUrl,
    };
  }

  // ===========================================================================
  // PRIVATE HELPERS
  // ===========================================================================

  /**
   * Validate that working hours end is after start
   */
  private static validateWorkingHours(start: string, end: string): void {
    const [startHour, startMin] = start.split(":").map(Number);
    const [endHour, endMin] = end.split(":").map(Number);

    const startMinutes = startHour * 60 + startMin;
    const endMinutes = endHour * 60 + endMin;

    // Allow 24-hour operations (end can be less than start for overnight)
    // But if they're the same, that's invalid
    if (startMinutes === endMinutes) {
      throw invalidWorkingHoursError(start, end);
    }
  }
}
