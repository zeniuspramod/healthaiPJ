/**
 * Hospital Config Repository
 * Location: apps/hospital/services/hospital-config/hospital-config.repository.ts
 * Requirements: 8.1-8.11
 *
 * Data access layer for Hospital Configuration.
 * All queries enforce tenant isolation.
 */

import { getHospitalTenantContext } from "@healthai/database";
import type {
  UpdateHospitalConfigRequest,
  HospitalConfigResponse,
} from "./hospital-config.contract";

// =============================================================================
// REPOSITORY CLASS
// =============================================================================

export class HospitalConfigRepository {
  /**
   * Get hospital configuration by tenant ID
   */
  static async getByTenantId(
    tenantId: string,
  ): Promise<HospitalConfigResponse | null> {
    const { db } = await getHospitalTenantContext(tenantId);

    const config = await db.tenantConfig.findUnique({
      where: { tenantId },
    });

    if (!config) return null;

    return this.mapToResponse(config);
  }

  /**
   * Update hospital configuration
   */
  static async update(
    tenantId: string,
    data: UpdateHospitalConfigRequest,
  ): Promise<HospitalConfigResponse> {
    const { db } = await getHospitalTenantContext(tenantId);

    const updated = await db.tenantConfig.update({
      where: { tenantId },
      data: {
        ...data,
        updatedAt: new Date(),
      },
    });

    return this.mapToResponse(updated);
  }

  /**
   * Update logo URL only
   */
  static async updateLogoUrl(
    tenantId: string,
    logoUrl: string | null,
  ): Promise<HospitalConfigResponse> {
    const { db } = await getHospitalTenantContext(tenantId);

    const updated = await db.tenantConfig.update({
      where: { tenantId },
      data: {
        logoUrl,
        updatedAt: new Date(),
      },
    });

    return this.mapToResponse(updated);
  }

  // ===========================================================================
  // PRIVATE HELPERS
  // ===========================================================================

  private static mapToResponse(config: {
    id: string;
    tenantId: string;
    tenantName: string;
    legalName: string | null;
    logoUrl: string | null;
    addressLine1: string | null;
    addressLine2: string | null;
    city: string | null;
    state: string | null;
    postalCode: string | null;
    phone: string | null;
    email: string | null;
    gstin: string | null;
    timezone: string;
    workingHoursStart: string;
    workingHoursEnd: string;
    appointmentDuration: number;
    currency: string;
    dateFormat: string;
    primaryLanguage: string;
    hospitalType: string | null;
    bedCapacity: number | null;
    hasEmergency: boolean;
    hasICU: boolean;
    hasNICU: boolean;
    hasPICU: boolean;
    hasOperationTheater: boolean;
    hasLaboratory: boolean;
    hasPharmacy: boolean;
    hasRadiology: boolean;
    createdAt: Date;
    updatedAt: Date;
  }): HospitalConfigResponse {
    return {
      id: config.id,
      tenantId: config.tenantId,
      tenantName: config.tenantName,
      legalName: config.legalName,
      logoUrl: config.logoUrl,
      addressLine1: config.addressLine1,
      addressLine2: config.addressLine2,
      city: config.city,
      state: config.state,
      postalCode: config.postalCode,
      phone: config.phone,
      email: config.email,
      gstin: config.gstin,
      timezone: config.timezone,
      workingHoursStart: config.workingHoursStart,
      workingHoursEnd: config.workingHoursEnd,
      appointmentDuration: config.appointmentDuration,
      currency: config.currency,
      dateFormat: config.dateFormat,
      primaryLanguage: config.primaryLanguage,
      hospitalType: config.hospitalType,
      bedCapacity: config.bedCapacity,
      hasEmergency: config.hasEmergency,
      hasICU: config.hasICU,
      hasNICU: config.hasNICU,
      hasPICU: config.hasPICU,
      hasOperationTheater: config.hasOperationTheater,
      hasLaboratory: config.hasLaboratory,
      hasPharmacy: config.hasPharmacy,
      hasRadiology: config.hasRadiology,
      createdAt: config.createdAt,
      updatedAt: config.updatedAt,
    };
  }
}
