/**
 * Tenant Subscription Service
 *
 * Responsibility: Manage tenant subscriptions and licenses
 *
 * Business Rules:
 * - Creates subscriptions from plans
 * - Creates license assignments
 * - Refreshes license cache
 * - Calculates subscription dates based on billing cycle
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { managementDb } from "@healthai/database";
import { calculateEndDate } from "./tenant-utils";
import { TenantOperationLogger } from "./tenant-logger";
import { LicenseValidationService } from "../license-validation-service";

/**
 * TenantSubscriptionService
 *
 * Purpose: Handle tenant subscription management
 *
 * Responsibilities:
 * - Create subscriptions
 * - Create license assignments
 * - Refresh license cache
 */
export class TenantSubscriptionService {
  /**
   * Create subscription for tenant
   *
   * @param tenantId - Tenant identifier
   * @param plan - Subscription plan
   * @returns Created subscription
   *
   * Business Logic:
   * - Calculates subscription dates based on billing cycle
   * - Creates subscription record
   * - Creates license assignments from plan
   * - Refreshes license cache (non-blocking)
   */
  static async createSubscription(tenantId: string, plan: any): Promise<any> {
    const timer = TenantOperationLogger.createTimer();
    timer.start();

    try {
      TenantOperationLogger.logStep("subscription_creation_start", {
        tenantId,
        planName: plan.name,
        planType: plan.planType,
      });

      // Calculate dates
      const startDate = new Date();
      const endDate = calculateEndDate(startDate, plan.billingCycle);

      // Create subscription
      const subscription = await managementDb.subscription.create({
        data: {
          tenantId,
          planId: plan.id,
          planName: plan.name,
          planType: plan.planType,
          status: "active",
          billingCycle: plan.billingCycle,
          price: plan.price,
          currency: plan.currency,
          startDate,
          endDate,
          autoRenew: true,
        },
      });

      TenantOperationLogger.logStep("subscription_created", {
        tenantId,
        subscriptionId: subscription.id,
      });

      // Create license assignments
      if (plan.licenseTypes && plan.licenseTypes.length > 0) {
        await this.createLicenseAssignments(subscription.id, plan.licenseTypes);
      }

      // NOTE: License cache refresh is deferred - it will happen when licenses are first validated
      // Immediate refresh fails because tenant config may not be fully initialized yet

      const duration = timer.stop();
      TenantOperationLogger.logSuccess(
        "subscription_creation",
        {
          tenantId,
          subscriptionId: subscription.id,
          planName: plan.name,
        },
        duration,
      );

      return subscription;
    } catch (error) {
      TenantOperationLogger.logError("subscription_creation", error as Error, {
        tenantId,
        planName: plan.name,
      });
      throw error;
    }
  }

  /**
   * Create license assignments for subscription
   *
   * @param subscriptionId - Subscription ID
   * @param licenses - License types from plan
   * @returns Promise<void>
   */
  static async createLicenseAssignments(
    subscriptionId: string,
    licenses: any[],
  ): Promise<void> {
    try {
      for (const planLicense of licenses) {
        await managementDb.subscriptionLicense.create({
          data: {
            subscriptionId,
            licenseTypeId: planLicense.licenseTypeId,
            quantity: planLicense.quantity || 1,
            isActive: true,
            activatedAt: new Date(),
          },
        });
      }

      TenantOperationLogger.logStep("license_assignments_created", {
        subscriptionId,
        count: licenses.length,
      });
    } catch (error) {
      TenantOperationLogger.logError("license_assignments", error as Error, {
        subscriptionId,
      });
      throw error;
    }
  }

  /**
   * Refresh license cache for tenant
   *
   * @param tenantId - Tenant identifier
   * @returns Promise<void>
   */
  static async refreshLicenseCache(tenantId: string): Promise<void> {
    try {
      await LicenseValidationService.forceRefreshLicenses(tenantId);
      TenantOperationLogger.logStep("license_cache_refreshed", {
        tenantId,
      });
    } catch (error) {
      TenantOperationLogger.logError("license_cache_refresh", error as Error, {
        tenantId,
      });
      // Don't throw - this is non-critical
    }
  }
}
