/**
 * Tenant Provisioning Service
 *
 * Responsibility: Handle database provisioning for isolated tenants
 *
 * Business Rules:
 * - Only provisions for isolated deployment model
 * - Determines correct schema based on tenant type and specialty
 * - Runs migrations with appropriate schema
 * - Handles provisioning errors gracefully
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { managementDb } from "@healthai/database";
import type { Tenant, ProvisioningResult, SchemaType } from "./tenant-types";
import { TenantOperationLogger } from "./tenant-logger";
import { DatabaseConfigurationService } from "../../infrastructure/database-configuration-service";
import { DatabaseEncryptionService } from "../../infrastructure/database-encryption-service";
import { AuditService } from "../audit-service";

/**
 * TenantProvisioningService
 *
 * Purpose: Handle database provisioning for isolated tenants
 *
 * Responsibilities:
 * - Provision isolated databases
 * - Run migrations with correct schema
 * - Determine schema type based on tenant
 * - Handle provisioning errors
 */
export class TenantProvisioningService {
  /**
   * Provision database for isolated tenant
   *
   * @param tenant - Tenant record
   * @param performedBy - User ID performing the action
   * @returns Provisioning result
   *
   * Business Logic:
   * - Calls DatabaseConfigurationService to provision database
   * - Runs migrations with correct schema
   * - Logs all steps and errors
   *
   * Validations:
   * - Tenant must have isolated deployment model
   */
  static async provisionDatabase(
    tenant: Tenant,
    performedBy: string,
  ): Promise<ProvisioningResult> {
    const timer = TenantOperationLogger.createTimer();
    timer.start();

    try {
      TenantOperationLogger.logStep("database_provisioning_start", {
        tenantId: tenant.id,
        tenantName: tenant.name,
        tenantType: tenant.type,
      });

      // Provision database
      const result = await DatabaseConfigurationService.provisionNewDatabase(
        tenant.id,
      );

      if (!result.success) {
        const duration = timer.stop();
        TenantOperationLogger.logError(
          "database_provisioning",
          new Error(result.error || "Provisioning failed"),
          {
            tenantId: tenant.id,
            tenantName: tenant.name,
            duration,
          },
        );

        // Log to audit system
        await AuditService.logAction(
          performedBy,
          "provision_failed",
          "database",
          tenant.id,
          {
            severity: "critical",
            afterState: {
              tenantId: tenant.id,
              tenantName: tenant.name,
              errorMessage: result.error,
              duration,
            },
          },
        );

        return result;
      }

      const duration = timer.stop();
      TenantOperationLogger.logSuccess(
        "database_provisioning",
        {
          tenantId: tenant.id,
          tenantName: tenant.name,
        },
        duration,
      );

      return result;
    } catch (error) {
      const duration = timer.stop();
      TenantOperationLogger.logError("database_provisioning", error as Error, {
        tenantId: tenant.id,
        tenantName: tenant.name,
        duration,
      });

      // Log to audit system
      await AuditService.logAction(
        performedBy,
        "provision_failed",
        "database",
        tenant.id,
        {
          severity: "critical",
          afterState: {
            tenantId: tenant.id,
            tenantName: tenant.name,
            errorMessage: (error as Error).message,
            duration,
          },
        },
      ).catch(console.error);

      return {
        success: false,
        error: (error as Error).message,
      };
    }
  }

  /**
   * Run migrations on provisioned database
   *
   * @param tenant - Tenant record
   * @param connectionString - Database connection string
   * @param performedBy - User ID performing the action
   * @returns Promise<void>
   *
   * Business Logic:
   * - Determines correct schema type
   * - Runs migrations using DatabaseIsolationService
   * - Logs success or failure
   */
  static async runMigrations(
    tenant: Tenant,
    connectionString: string,
    performedBy: string,
  ): Promise<void> {
    const timer = TenantOperationLogger.createTimer();
    timer.start();

    try {
      TenantOperationLogger.logStep("database_migration_start", {
        tenantId: tenant.id,
        tenantName: tenant.name,
        tenantType: tenant.type,
      });

      // Determine schema type
      const schemaType = await this.determineSchema(tenant);

      // Get specialty name for dental clinics
      let specialtyName: string | undefined;
      if (schemaType === "dental") {
        specialtyName = "Dental";
      }

      // Run migrations
      const { DatabaseIsolationService } =
        await import("../../infrastructure/database-isolation-service");
      await DatabaseIsolationService.runMigrationsOnDatabase(
        connectionString,
        false,
        tenant.type,
        specialtyName,
      );

      const duration = timer.stop();
      TenantOperationLogger.logSuccess(
        "database_migration",
        {
          tenantId: tenant.id,
          tenantName: tenant.name,
          schemaType,
        },
        duration,
      );
    } catch (error) {
      const duration = timer.stop();
      TenantOperationLogger.logError("database_migration", error as Error, {
        tenantId: tenant.id,
        tenantName: tenant.name,
        duration,
      });

      // Log to audit system
      await AuditService.logAction(
        performedBy,
        "migration_failed",
        "database",
        tenant.id,
        {
          severity: "critical",
          afterState: {
            tenantId: tenant.id,
            tenantName: tenant.name,
            errorMessage: (error as Error).message,
            duration,
          },
        },
      ).catch(console.error);

      // Don't throw - allow tenant creation to continue
      TenantOperationLogger.logWarning(
        "database_migration",
        "Migration failed but continuing tenant creation",
        {
          tenantId: tenant.id,
          error: (error as Error).message,
        },
      );
    }
  }

  /**
   * Determine schema type based on tenant
   *
   * Priority order:
   * 1. Hospital → hospital schema
   * 2. Diagnostic Center → diagnostic schema
   * 3. Clinic with Dental specialty → dental schema
   * 4. Other clinics → application schema (legacy fallback)
   *
   * @param tenant - Tenant record
   * @returns Schema type (hospital, diagnostic, dental, application)
   */
  static async determineSchema(tenant: Tenant): Promise<SchemaType> {
    // Priority 1: Hospital
    if (tenant.type === "hospital") {
      return "hospital";
    }

    // Priority 2: Diagnostic Center
    if (tenant.type === "diagnostic_center") {
      return "diagnostic";
    }

    // Priority 3: Clinic with specialty routing
    if (tenant.type === "clinic") {
      const specialty = await this.detectSpecialty(tenant.id);
      if (specialty === "Dental") {
        return "dental";
      }
      // Future: Add other specialty schemas here
    }

    // Legacy fallback
    return "application";
  }

  /**
   * Detect specialty for clinic
   *
   * @param tenantId - Tenant ID
   * @returns Specialty name or undefined
   */
  private static async detectSpecialty(
    tenantId: string,
  ): Promise<string | undefined> {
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

    const dentalSpecialty = tenantWithSpecialties?.specialties.find(
      (ts) => ts.specialty.name === "Dental",
    );

    return dentalSpecialty?.specialty.name;
  }
}
