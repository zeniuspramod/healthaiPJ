/**
 * Tenant Orchestrator Service
 *
 * Facade maintaining original API while delegating to specialized services
 * Follows ADR-001: Service Layer Pattern
 *
 * Purpose: Coordinate tenant operations and maintain backward compatibility
 *
 * Responsibilities:
 * - Orchestrate tenant creation workflow
 * - Delegate queries to TenantQueryService
 * - Delegate modifications to TenantModificationService
 * - Provide unified API for tenant operations
 */

import type {
  Tenant,
  TenantWithDetails,
  CreateTenantData,
  UpdateTenantInput,
  TenantFilters,
  AdminData,
  LogContext,
} from "./tenant-types";
import { TenantCreationService } from "./tenant-creation.service";
import { TenantProvisioningService } from "./tenant-provisioning.service";
import { TenantConfigService } from "./tenant-config.service";
import { TenantSubscriptionService } from "./tenant-subscription.service";
import { TenantQueryService } from "./tenant-query.service";
import { TenantModificationService } from "./tenant-modification.service";
import { TenantOperationLogger } from "./tenant-logger";
import { TenantCreationError } from "./tenant-types";
import { managementDb } from "@healthai/database";
import { AuditService } from "../audit-service";
import { DatabaseEncryptionService } from "../../infrastructure/database-encryption-service";

/**
 * TenantOrchestratorService
 *
 * Orchestrator service for tenant operations
 * Maintains original API while delegating to specialized services
 */
export class TenantOrchestratorService {
  // ==========================================================================
  // TENANT CREATION METHODS
  // ==========================================================================

  /**
   * Create a new tenant (main entry point)
   *
   * @param data - Tenant creation data
   * @param performedBy - User ID performing the action
   * @param initialAdmin - Optional initial administrator
   * @returns Created tenant
   *
   * Workflow:
   * 1. Create tenant record (TenantCreationService)
   * 2. Branch based on deployment model:
   *    - Isolated: Provision DB → Run migrations → Seed config
   *    - Shared: Seed config only
   * 3. Create subscription (if plan provided)
   * 4. Create initial admin (if provided)
   * 5. Return tenant
   */
  static async createTenant(
    data: CreateTenantData,
    performedBy: string,
    initialAdmin?: AdminData,
  ): Promise<Tenant> {
    const timer = TenantOperationLogger.createTimer();
    timer.start();

    const context = {
      tenantName: data.name,
      tenantType: data.type,
      deploymentModel: data.deploymentModel,
    };

    try {
      TenantOperationLogger.logStep("tenant_creation_workflow_start", context);

      // Step 1: Create tenant record
      TenantOperationLogger.logStep("step_1_create_tenant_record", context);
      const tenant = await TenantCreationService.create(data, performedBy);

      const enrichedContext = {
        ...context,
        tenantId: tenant.id,
        tenantName: tenant.name,
      };

      // Step 2: Branch based on deployment model
      if (tenant.deploymentModel === "isolated") {
        await this.handleIsolatedTenantFlow(tenant, performedBy, enrichedContext);
      } else {
        await this.handleSharedTenantFlow(tenant, enrichedContext);
      }

      // Step 3: Create subscription (if plan provided)
      if (data.subscriptionPlanId) {
        await this.createSubscriptionForTenant(
          tenant.id,
          data.subscriptionPlanId,
          performedBy,
          enrichedContext,
        );
      }

      // Step 4: Create initial admin (if provided)
      if (initialAdmin) {
        await this.createInitialAdmin(
          tenant.id,
          initialAdmin,
          performedBy,
          enrichedContext,
        );
      }

      // Success
      const duration = timer.stop();
      TenantOperationLogger.logSummary(
        "tenant_creation_workflow",
        enrichedContext,
        duration,
      );

      return tenant;
    } catch (error) {
      const duration = timer.stop();
      TenantOperationLogger.logError(
        "tenant_creation_workflow",
        error as Error,
        {
          ...context,
          duration,
        },
      );

      throw new TenantCreationError(
        `Failed to create tenant: ${(error as Error).message}`,
        context,
      );
    }
  }

  /**
   * Handle isolated tenant flow
   *
   * Note: If any step fails, the tenant record remains in management DB.
   * The tenant status can be used to retry provisioning or trigger cleanup.
   *
   * @param tenant - Tenant record
   * @param performedBy - User ID performing the action
   * @param context - Log context
   */
  private static async handleIsolatedTenantFlow(
    tenant: Tenant,
    performedBy: string,
    context: LogContext,
  ): Promise<void> {
    TenantOperationLogger.logStep("isolated_tenant_flow_start", context);

    // Step 2a: Provision database
    TenantOperationLogger.logStep("step_2a_provision_database", context);
    const provisioningResult =
      await TenantProvisioningService.provisionDatabase(tenant, performedBy);

    if (!provisioningResult.success) {
      throw new Error(
        `Database provisioning failed: ${provisioningResult.error}`,
      );
    }

    // Step 2b: Run migrations
    if (provisioningResult.config) {
      TenantOperationLogger.logStep("step_2b_run_migrations", context);
      const connectionString = DatabaseEncryptionService.buildConnectionString(
        provisioningResult.config,
      );
      await TenantProvisioningService.runMigrations(tenant, connectionString, performedBy);
    }

    // Step 2c: Seed config
    TenantOperationLogger.logStep("step_2c_seed_config", context);
    await TenantConfigService.seedConfig(tenant.id, tenant);

    TenantOperationLogger.logStep("isolated_tenant_flow_complete", context);
  }

  /**
   * Handle shared tenant flow
   *
   * @param tenant - Tenant record
   * @param context - Log context
   */
  private static async handleSharedTenantFlow(
    tenant: Tenant,
    context: LogContext,
  ): Promise<void> {
    TenantOperationLogger.logStep("shared_tenant_flow_start", context);

    // Step 2: Seed config (shared DB already exists)
    TenantOperationLogger.logStep("step_2_seed_config", context);
    await TenantConfigService.seedConfig(tenant.id, tenant);

    TenantOperationLogger.logStep("shared_tenant_flow_complete", context);
  }

  /**
   * Create subscription for tenant
   *
   * @param tenantId - Tenant ID
   * @param subscriptionPlanId - Subscription plan ID
   * @param performedBy - User ID performing the action
   * @param context - Log context
   */
  private static async createSubscriptionForTenant(
    tenantId: string,
    subscriptionPlanId: string,
    performedBy: string,
    context: LogContext,
  ): Promise<void> {
    try {
      TenantOperationLogger.logStep("step_3_create_subscription", context);

      // Fetch subscription plan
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
        TenantOperationLogger.logWarning(
          "subscription_plan_not_found",
          `Subscription plan not found: ${subscriptionPlanId}`,
          context,
        );
        return;
      }

      await TenantSubscriptionService.createSubscription(tenantId, plan);
    } catch (error) {
      TenantOperationLogger.logWarning(
        "subscription_creation",
        "Failed to create subscription (non-critical)",
        {
          ...context,
          error: (error as Error).message,
        },
      );

      // Log to audit system with actual user ID
      AuditService.logAction(
        performedBy,
        "subscription_creation_failed",
        "subscription",
        tenantId,
        {
          severity: "warning",
          afterState: {
            ...context,
            error: (error as Error).message,
          },
        },
      ).catch(console.error);

      // Don't throw - subscription can be added later
    }
  }

  /**
   * Create initial administrator
   *
   * @param tenantId - Tenant ID
   * @param admin - Admin data
   * @param performedBy - User ID performing the action
   * @param context - Log context
   */
  private static async createInitialAdmin(
    tenantId: string,
    admin: AdminData,
    performedBy: string,
    context: LogContext,
  ): Promise<void> {
    try {
      TenantOperationLogger.logStep("step_4_create_initial_admin", context);

      // Import dynamically to avoid circular dependencies
      const { AdministratorOrchestratorService } =
        await import("../administrator/administrator-orchestrator.service");

      await AdministratorOrchestratorService.createAdministrator(tenantId, {
        ...admin,
        passwordMethod: "generate", // Generate activation token for initial admin
      });
    } catch (error) {
      TenantOperationLogger.logWarning(
        "admin_creation",
        "Failed to create initial admin (non-critical)",
        {
          ...context,
          error: (error as Error).message,
        },
      );

      // Log to audit system with actual user ID
      AuditService.logAction(
        performedBy,
        "admin_creation_failed",
        "user",
        tenantId,
        {
          severity: "warning",
          afterState: {
            ...context,
            error: (error as Error).message,
          },
        },
      ).catch(console.error);

      // Don't throw - admin can be added later
    }
  }

  // ==========================================================================
  // QUERY METHODS (Delegate to TenantQueryService)
  // ==========================================================================

  /**
   * Get tenant by ID
   *
   * @param id - Tenant ID
   * @returns Tenant with details or null
   */
  static async getTenant(id: string): Promise<TenantWithDetails | null> {
    return TenantQueryService.findById(id);
  }

  /**
   * Get tenant by subdomain
   *
   * @param subdomain - Tenant subdomain
   * @returns Tenant or null
   */
  static async getTenantBySubdomain(subdomain: string): Promise<Tenant | null> {
    return TenantQueryService.findBySubdomain(subdomain);
  }

  /**
   * List tenants with filters
   *
   * @param params - Filter parameters
   * @returns Object with tenants array and total count
   */
  static async listTenants(params: TenantFilters = {}): Promise<{
    tenants: TenantWithDetails[];
    total: number;
  }> {
    return TenantQueryService.findMany(params);
  }

  /**
   * Find tenant by ID (alias for getTenant)
   *
   * @param id - Tenant ID
   * @returns Tenant with details or null
   */
  static async findById(id: string): Promise<TenantWithDetails | null> {
    return TenantQueryService.findById(id);
  }

  /**
   * Find tenant by subdomain (alias for getTenantBySubdomain)
   *
   * @param subdomain - Tenant subdomain
   * @returns Tenant or null
   */
  static async findBySubdomain(subdomain: string): Promise<Tenant | null> {
    return TenantQueryService.findBySubdomain(subdomain);
  }

  /**
   * Find multiple tenants (alias for listTenants)
   *
   * @param filters - Filter options
   * @returns Object with tenants array and total count
   */
  static async findMany(filters: TenantFilters = {}): Promise<{
    tenants: TenantWithDetails[];
    total: number;
  }> {
    return TenantQueryService.findMany(filters);
  }

  // ==========================================================================
  // MODIFICATION METHODS (Delegate to TenantModificationService)
  // ==========================================================================

  /**
   * Update tenant
   *
   * @param id - Tenant ID
   * @param data - Update data
   * @param performedBy - User ID performing the action
   * @returns Updated tenant
   */
  static async updateTenant(
    id: string,
    data: UpdateTenantInput,
    performedBy: string,
  ): Promise<Tenant> {
    return TenantModificationService.update(id, data, performedBy);
  }

  /**
   * Update tenant status
   *
   * @param tenantId - Tenant ID
   * @param status - New status
   * @param reason - Reason for status change (optional)
   * @param performedBy - User ID performing the action (optional)
   * @returns Updated tenant
   */
  static async updateTenantStatus(
    tenantId: string,
    status: "active" | "suspended" | "trial" | "deactivated",
    reason?: string,
    performedBy?: string,
  ): Promise<Tenant> {
    return TenantModificationService.updateStatus(
      tenantId,
      status,
      reason,
      performedBy,
    );
  }

  /**
   * Delete tenant (soft delete)
   *
   * @param id - Tenant ID
   * @param performedBy - User ID performing the action
   * @returns Deleted tenant
   */
  static async deleteTenant(id: string, performedBy: string): Promise<Tenant> {
    return TenantModificationService.delete(id, performedBy);
  }

  /**
   * Update tenant settings
   *
   * @param tenantId - Tenant ID
   * @param settings - Settings to update
   * @param performedBy - User ID performing the action
   * @returns Promise<void>
   */
  static async updateTenantSettings(
    tenantId: string,
    settings: any,
    performedBy: string,
  ): Promise<void> {
    return TenantModificationService.updateSettings(
      tenantId,
      settings,
      performedBy,
    );
  }

  // ==========================================================================
  // LEGACY COMPATIBILITY METHODS
  // ==========================================================================

  /**
   * Get all tenants (legacy method)
   * @deprecated Use listTenants instead
   */
  static async getAllTenants(params: TenantFilters = {}): Promise<{
    tenants: TenantWithDetails[];
    total: number;
  }> {
    return TenantQueryService.findMany(params);
  }

  /**
   * Update tenant (legacy method)
   * @deprecated Use updateTenant instead
   */
  static async update(
    id: string,
    data: UpdateTenantInput,
    performedBy: string,
  ): Promise<Tenant> {
    return TenantModificationService.update(id, data, performedBy);
  }

  /**
   * Delete tenant (legacy method)
   * @deprecated Use deleteTenant instead
   */
  static async delete(id: string, performedBy: string): Promise<Tenant> {
    return TenantModificationService.delete(id, performedBy);
  }
}
