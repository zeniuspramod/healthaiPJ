/**
 * Tenant Config Service
 *
 * Responsibility: Handle tenant configuration seeding across all tenant types
 *
 * Business Rules:
 * - Diagnostic centers: Optional address fields
 * - Application (hospital/clinic): No address fields, includes appointmentDuration
 * - Dental clinics: Required address fields + regional settings
 * - Hospital: India-specific defaults (INR, DD/MM/YYYY, metric) + hospital-specific fields
 * - Config seeding is idempotent (checks existing before creating)
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { managementDb, getTenantContext } from "@healthai/database";
import { ServiceURLs } from "@healthai/config";
import type { Tenant, ConfigData, HospitalConfigData } from "./tenant-types";
import { determineTimezone, mapRegion } from "./tenant-utils";
import { TenantOperationLogger } from "./tenant-logger";

/**
 * TenantConfigService
 *
 * Purpose: Handle tenant configuration seeding across all tenant types
 *
 * Responsibilities:
 * - Build config data based on tenant type and specialty
 * - Seed config to appropriate database
 * - Check for existing config (idempotent)
 * - Route to correct database context
 */
export class TenantConfigService {
  /**
   * Seed tenant configuration (idempotent)
   *
   * @param tenantId - Tenant identifier
   * @param tenant - Tenant record with all fields
   * @returns Promise<void>
   *
   * Business Logic:
   * - Routes to correct database based on tenant type and specialty
   * - Checks for existing config before creating
   * - Builds config data with appropriate fields
   * - Handles timezone detection from country
   *
   * Validations:
   * - Tenant must have required fields
   * - Database context must be available
   */
  static async seedConfig(tenantId: string, tenant: Tenant): Promise<void> {
    const timer = TenantOperationLogger.createTimer();
    timer.start();

    try {
      TenantOperationLogger.logStep("config_seeding_start", {
        tenantId,
        tenantName: tenant.name,
        tenantType: tenant.type,
      });

      // Determine timezone
      const timezone = determineTimezone(tenant);

      // Route to correct database and seed config
      if (tenant.type === "hospital") {
        // Hospital tenants use Hospital Schema with India-specific defaults
        const configData = this.buildHospitalConfigData(tenant, timezone);
        await this.seedHospitalConfig(tenantId, configData);
      } else if (tenant.type === "diagnostic_center") {
        const configData = this.buildConfigData(tenant, timezone, false);
        await this.seedDiagnosticConfig(tenantId, configData as any);
      } else {
        const isDental =
          await TenantConfigService.isDentalClinicAsync(tenantId);
        const configData = this.buildConfigData(tenant, timezone, isDental);
        if (isDental) {
          await this.seedDentalConfig(tenantId, configData as any);
        } else {
          await this.seedApplicationConfig(tenantId, configData as any);
        }
      }

      const duration = timer.stop();
      TenantOperationLogger.logSuccess(
        "config_seeding",
        {
          tenantId,
          tenantName: tenant.name,
          tenantType: tenant.type,
        },
        duration,
      );
    } catch (error) {
      TenantOperationLogger.logError("config_seeding", error as Error, {
        tenantId,
        tenantName: tenant.name,
        tenantType: tenant.type,
      });
      throw error;
    }
  }

  /**
   * Seed diagnostic center config
   */
  private static async seedDiagnosticConfig(
    tenantId: string,
    configData: any,
  ): Promise<void> {
    const { getDiagnosticTenantContext } = await import("@healthai/database");
    const context = await getDiagnosticTenantContext(tenantId);

    const existing = await context.db.tenantConfig.findUnique({
      where: { tenantId },
    });

    if (existing) {
      TenantOperationLogger.logStep("config_already_exists", { tenantId });
      return;
    }

    await context.db.tenantConfig.create({
      data: configData,
    });
  }

  /**
   * Seed dental clinic config
   */
  private static async seedDentalConfig(
    tenantId: string,
    configData: any,
  ): Promise<void> {
    const { getDentalTenantContext } = await import("@healthai/database");
    const context = await getDentalTenantContext(tenantId);

    const existing = await context.db.tenantConfig.findUnique({
      where: { tenantId },
    });

    if (existing) {
      TenantOperationLogger.logStep("config_already_exists", { tenantId });
      return;
    }

    await context.db.tenantConfig.create({
      data: configData,
    });
  }

  /**
   * Seed application (hospital/clinic) config
   */
  private static async seedApplicationConfig(
    tenantId: string,
    configData: any,
  ): Promise<void> {
    const context = await getTenantContext(tenantId);

    const existing = await context.db.tenantConfig.findUnique({
      where: { tenantId },
    });

    if (existing) {
      TenantOperationLogger.logStep("config_already_exists", { tenantId });
      return;
    }

    await context.db.tenantConfig.create({
      data: configData,
    });
  }

  /**
   * Build hospital config data with India-specific defaults
   *
   * @param tenant - Tenant record
   * @param timezone - Timezone string
   * @returns HospitalConfigData with India-specific defaults
   */
  private static buildHospitalConfigData(
    tenant: Tenant,
    timezone: string,
  ): HospitalConfigData {
    return {
      tenantId: tenant.id,
      tenantName: tenant.name,
      deploymentModel: tenant.deploymentModel,
      superAdminApiUrl: ServiceURLs.superAdmin.api,
      superAdminApiKey: "encrypted_placeholder",
      timezone,
      workingHoursStart: tenant.workingHoursStart || "09:00",
      workingHoursEnd: tenant.workingHoursEnd || "17:00",
      appointmentDuration: tenant.appointmentDuration || 30,
      phone: tenant.phone,
      email: tenant.email,
      // India-specific defaults
      currency: "INR",
      dateFormat: "DD/MM/YYYY",
      systemOfMeasurement: "metric",
      primaryLanguage: "en",
      // Address fields (optional)
      addressLine1: tenant.street || null,
      addressLine2: null,
      city: tenant.city || null,
      state: tenant.state || null,
      postalCode: tenant.zipCode || null,
      // Hospital-specific settings (defaults)
      hospitalType: null,
      bedCapacity: null,
      hasEmergency: true,
      hasICU: false,
      hasNICU: false,
      hasPICU: false,
      hasOperationTheater: false,
      hasLaboratory: false,
      hasPharmacy: false,
      hasRadiology: false,
    };
  }

  /**
   * Seed hospital config to Hospital Schema database
   *
   * @param tenantId - Tenant identifier
   * @param configData - Hospital config data with India-specific defaults
   */
  private static async seedHospitalConfig(
    tenantId: string,
    configData: HospitalConfigData,
  ): Promise<void> {
    const { getHospitalTenantContext } = await import("@healthai/database");
    const context = await getHospitalTenantContext(tenantId);

    const existing = await context.db.tenantConfig.findUnique({
      where: { tenantId },
    });

    if (existing) {
      TenantOperationLogger.logStep("config_already_exists", { tenantId });
      return;
    }

    await context.db.tenantConfig.create({
      data: configData,
    });

    TenantOperationLogger.logStep("hospital_config_seeded", {
      tenantId,
      currency: configData.currency,
      dateFormat: configData.dateFormat,
      systemOfMeasurement: configData.systemOfMeasurement,
    });
  }

  /**
   * Get existing config (if any)
   *
   * @param tenantId - Tenant identifier
   * @param tenant - Tenant record
   * @returns Existing config or null
   */
  static async getExistingConfig(
    tenantId: string,
    tenant: Tenant,
  ): Promise<any | null> {
    try {
      if (tenant.type === "hospital") {
        const { getHospitalTenantContext } = await import("@healthai/database");
        const context = await getHospitalTenantContext(tenantId);
        return await context.db.tenantConfig.findUnique({
          where: { tenantId },
        });
      }

      if (tenant.type === "diagnostic_center") {
        const { getDiagnosticTenantContext } =
          await import("@healthai/database");
        const context = await getDiagnosticTenantContext(tenantId);
        return await context.db.tenantConfig.findUnique({
          where: { tenantId },
        });
      }

      const isDental = await TenantConfigService.isDentalClinicAsync(tenantId);
      if (isDental) {
        const { getDentalTenantContext } = await import("@healthai/database");
        const context = await getDentalTenantContext(tenantId);
        return await context.db.tenantConfig.findUnique({
          where: { tenantId },
        });
      }

      const context = await getTenantContext(tenantId);
      return await context.db.tenantConfig.findUnique({
        where: { tenantId },
      });
    } catch (error) {
      TenantOperationLogger.logError("get_existing_config", error as Error, {
        tenantId,
      });
      return null;
    }
  }

  /**
   * Build config data based on tenant type
   * Single method handles all types
   *
   * @param tenant - Tenant record
   * @param timezone - Timezone string
   * @param isDental - Whether this is a dental clinic
   * @returns Config data object
   */
  private static buildConfigData(
    tenant: Tenant,
    timezone: string,
    isDental: boolean,
  ): ConfigData {
    // Common fields for all types
    const baseConfig = {
      tenantId: tenant.id,
      tenantName: tenant.name,
      deploymentModel: tenant.deploymentModel,
      superAdminApiUrl: ServiceURLs.superAdmin.api,
      superAdminApiKey: "encrypted_placeholder",
      timezone,
      workingHoursStart: tenant.workingHoursStart || "09:00",
      workingHoursEnd: tenant.workingHoursEnd || "17:00",
      phone: tenant.phone,
      email: tenant.email,
    };

    // Type-specific fields
    if (tenant.type === "diagnostic_center") {
      return {
        ...baseConfig,
        // Optional address fields for diagnostic
        legalName: tenant.name,
        addressLine1: tenant.street,
        addressLine2: null,
        city: tenant.city,
        state: tenant.state,
        postalCode: tenant.zipCode,
      };
    }

    if (isDental) {
      return {
        ...baseConfig,
        // Required address fields for dental
        addressLine1: tenant.street || "Not provided",
        addressLine2: null,
        city: tenant.city || "Not provided",
        state: tenant.state || "Not provided",
        postalCode: tenant.zipCode || "00000",
        country: tenant.country || "USA",
        // Regional settings
        region: mapRegion(tenant.country) as any,
        currency: tenant.currency || "USD",
        language: "en",
        appointmentDuration: tenant.appointmentDuration || 30,
      };
    }

    // Application (hospital/clinic)
    return {
      ...baseConfig,
      appointmentDuration: tenant.appointmentDuration || 30,
    };
  }

  /**
   * Check if tenant is dental clinic (async version)
   *
   * @param tenantId - Tenant ID
   * @returns True if dental clinic
   */
  static async isDentalClinicAsync(tenantId: string): Promise<boolean> {
    const tenantWithSpecialties = await managementDb.tenant.findUnique({
      where: { id: tenantId },
      include: {
        specialties: {
          include: {
            specialty: true,
          },
        },
      },
    });

    return (
      tenantWithSpecialties?.specialties.some(
        (ts) => ts.specialty.name === "Dental",
      ) || false
    );
  }
}
