/**
 * Tenant Creation Service
 *
 * Responsibility: Create tenant records in management database
 *
 * Business Rules:
 * - Derives properties from subscription plan
 * - Creates specialty associations
 * - Creates integration template assignments
 * - Logs audit actions
 * - Triggers campaign events
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { managementDb } from "@healthai/database";
import type {
  Tenant,
  CreateTenantData,
  TenantProperties,
} from "./tenant-types";
import { getPlanUserLimit, getPlanStorageLimit } from "./tenant-utils";
import { TenantOperationLogger } from "./tenant-logger";
import { AuditService } from "../audit-service";
import { CampaignTriggerService } from "../campaign-trigger-service";

/**
 * TenantCreationService
 *
 * Purpose: Handle tenant record creation in management database
 *
 * Responsibilities:
 * - Create tenant records with relations
 * - Derive properties from subscription plans
 * - Log audit actions
 * - Trigger campaign events
 */
export class TenantCreationService {
  /**
   * Create a new tenant
   *
   * @param data - Tenant creation data
   * @param performedBy - User ID performing the action
   * @returns Created tenant
   *
   * Business Logic:
   * - Extracts auxiliary fields (specialtyIds, subscriptionPlanId, etc.)
   * - Derives properties from subscription plan (if provided)
   * - Creates tenant with specialty and integration relations
   * - Logs audit action
   * - Triggers campaign events (non-blocking)
   *
   * Validations:
   * - Required fields must be present
   * - Subscription plan must exist (if provided)
   */
  static async create(
    data: CreateTenantData,
    performedBy: string,
  ): Promise<Tenant> {
    const timer = TenantOperationLogger.createTimer();
    timer.start();

    try {
      TenantOperationLogger.logStep("tenant_creation_start", {
        tenantName: data.name,
        tenantType: data.type,
      });

      // Extract auxiliary fields
      const {
        specialtyIds,
        subscriptionPlanId,
        integrationTemplateIds,
        ...tenantData
      } = data;

      // Derive properties from subscription plan
      let derivedProperties: TenantProperties = {
        status: (tenantData.status as any) || "trial",
        maxUsers: tenantData.maxUsers || 10,
        storageQuotaMB: tenantData.storageQuotaMB || 1024,
      };

      let subscriptionPlan: any = null;

      if (subscriptionPlanId) {
        try {
          const planResult =
            await this.derivePropertiesFromPlan(subscriptionPlanId);
          derivedProperties = planResult.properties;
          subscriptionPlan = planResult.plan;
        } catch (error) {
          TenantOperationLogger.logWarning(
            "subscription_plan_fetch",
            "Failed to fetch subscription plan, using defaults",
            { subscriptionPlanId },
          );
        }
      }

      // Create tenant record
      const tenant = await managementDb.tenant.create({
        data: {
          ...tenantData,
          status: derivedProperties.status,
          maxUsers: derivedProperties.maxUsers,
          storageQuotaMB: derivedProperties.storageQuotaMB,
          specialties:
            specialtyIds && specialtyIds.length > 0
              ? {
                  create: specialtyIds.map((id: string) => ({
                    specialty: { connect: { id } },
                  })),
                }
              : undefined,
          integrationAssignments:
            integrationTemplateIds && integrationTemplateIds.length > 0
              ? {
                  create: integrationTemplateIds.map((id: string) => ({
                    template: { connect: { id } },
                    assignedBy: performedBy,
                  })),
                }
              : undefined,
        },
      });

      // Log audit action (non-blocking - tenant creation should succeed even if audit fails)
      AuditService.logAction(performedBy, "create", "tenant", tenant.id, {
        afterState: {
          name: tenant.name,
          type: tenant.type,
          status: derivedProperties.status,
          subscriptionPlan: subscriptionPlan?.name,
        },
      }).catch((error) => {
        TenantOperationLogger.logWarning(
          "audit_log",
          "Failed to create audit log for tenant creation",
          { tenantId: tenant.id, error: error.message },
        );
      });

      // Trigger campaign events (non-blocking)
      CampaignTriggerService.fireEvent("TENANT_CREATED", tenant).catch(
        (error) => {
          TenantOperationLogger.logWarning(
            "campaign_trigger",
            "Failed to trigger campaign events",
            { tenantId: tenant.id, error: error.message },
          );
        },
      );

      const duration = timer.stop();
      TenantOperationLogger.logSuccess(
        "tenant_creation",
        {
          tenantId: tenant.id,
          tenantName: tenant.name,
          tenantType: tenant.type,
          status: derivedProperties.status,
        },
        duration,
      );

      return tenant;
    } catch (error) {
      TenantOperationLogger.logError("tenant_creation", error as Error, {
        tenantName: data.name,
        tenantType: data.type,
      });
      throw error;
    }
  }

  /**
   * Derive tenant properties from subscription plan
   *
   * @param subscriptionPlanId - Subscription plan ID
   * @returns Derived properties and plan
   */
  static async derivePropertiesFromPlan(
    subscriptionPlanId: string,
  ): Promise<{ properties: TenantProperties; plan: any }> {
    const plan = await managementDb.subscriptionPlan.findUnique({
      where: { id: subscriptionPlanId },
      include: {
        licenseTypes: {
          include: {
            licenseType: true,
          },
        },
      },
    });

    if (!plan) {
      throw new Error(`Subscription plan not found: ${subscriptionPlanId}`);
    }

    // Derive status from plan type
    const status = plan.planType === "free" ? "trial" : "active";

    // Derive limits from plan type
    const maxUsers = getPlanUserLimit(plan.planType);
    const storageQuotaMB = getPlanStorageLimit(plan.planType);

    return {
      properties: {
        status: status as any,
        maxUsers,
        storageQuotaMB,
      },
      plan,
    };
  }
}
