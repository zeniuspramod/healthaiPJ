/**
 * Administrator Orchestrator Service
 *
 * Facade service that maintains backward compatibility with original API
 * while delegating to specialized services
 */

import { AuthIdentityService } from "../../auth/auth-identity-service";
import { AdministratorCreationService } from "./administrator-creation.service";
import { AdministratorLifecycleService } from "./administrator-lifecycle.service";
import { AdministratorQueryService } from "./administrator-query.service";
import { AdministratorNotificationService } from "./administrator-notification.service";
import { AdministratorOperationLogger } from "./administrator-logger";
import { ServiceURLs } from "@healthai/config";
import type {
  CreateAdministratorDto,
  AdministratorResult,
  Administrator,
  AdministratorDetails,
  AdministratorFilters,
} from "./administrator-types";

export class AdministratorOrchestratorService {
  /**
   * Create administrator (main entry point)
   */
  static async createAdministrator(
    tenantId: string,
    data: CreateAdministratorDto,
  ): Promise<AdministratorResult> {
    const timer = AdministratorOperationLogger.createTimer();

    try {
      // 1. Create administrator (includes AuthIdentity creation via UserCreationService)
      const admin = await AdministratorCreationService.create(tenantId, {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        role: data.role || "admin",
        phone: data.phone,
        password: data.passwordMethod === "manual" ? data.password : undefined,
      });

      // 2. Setup password/activation token (via AuthIdentityService)
      let activationToken: string | undefined;
      let expiresAt: Date | undefined;

      if (data.passwordMethod !== "manual") {
        // Generate activation token
        activationToken = AuthIdentityService.generateActivationToken();
        expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

        // Store verification token
        await AuthIdentityService.storeVerificationToken(
          admin.email,
          activationToken,
          expiresAt,
          "ACTIVATION",
          tenantId,
        );
      } else {
        // Manual password - set expiry to 24 hours from now
        expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      }

      // 3. Send welcome email (if activation)
      if (activationToken) {
        const activationLink = this.buildActivationLink(
          admin.email,
          activationToken,
          tenantId,
        );

        await AdministratorNotificationService.sendWelcomeEmail(
          admin,
          activationLink,
        );
      }

      AdministratorOperationLogger.logSuccess(
        "create_administrator",
        {
          tenantId,
          userId: admin.id,
          email: admin.email,
        },
        timer.duration(),
      );

      return {
        user: {
          id: admin.id,
          name: `${admin.firstName} ${admin.lastName}`,
          email: admin.email,
          role: (admin as { role?: string }).role || data.role || "admin",
        },
        temporaryPassword: activationToken || "",
        passwordExpiresAt: expiresAt!,
      };
    } catch (error) {
      AdministratorOperationLogger.logError(
        "create_administrator",
        error as Error,
        {
          tenantId,
          email: data.email,
        },
      );
      throw error;
    }
  }

  /**
   * List administrators
   */
  static async listAdministrators(
    tenantId: string,
    filters?: AdministratorFilters,
  ): Promise<Administrator[]> {
    return AdministratorQueryService.findMany(tenantId, filters);
  }

  /**
   * Get administrator details
   */
  static async getAdministratorDetails(
    tenantId: string,
    userId: string,
  ): Promise<AdministratorDetails | null> {
    return AdministratorQueryService.findById(tenantId, userId);
  }

  /**
   * Deactivate administrator
   */
  static async deactivateAdministrator(
    tenantId: string,
    userId: string,
  ): Promise<Administrator> {
    return AdministratorLifecycleService.deactivate(tenantId, userId);
  }

  /**
   * Reactivate administrator
   */
  static async reactivateAdministrator(
    tenantId: string,
    userId: string,
  ): Promise<Administrator> {
    return AdministratorLifecycleService.reactivate(tenantId, userId);
  }

  /**
   * Delete administrator
   */
  static async deleteAdministrator(
    tenantId: string,
    userId: string,
  ): Promise<void> {
    return AdministratorLifecycleService.delete(tenantId, userId);
  }

  /**
   * Reset password (generate reset token)
   */
  static async resetPassword(
    tenantId: string,
    userId: string,
  ): Promise<{ resetToken: string; expiresAt: Date }> {
    try {
      // Get administrator
      const admin = await AdministratorQueryService.findById(tenantId, userId);
      if (!admin) {
        throw new Error("Administrator not found");
      }

      // Generate reset token (via AuthIdentityService)
      const resetToken = AuthIdentityService.generateActivationToken();
      const expiresAt = new Date(Date.now() + 1 * 60 * 60 * 1000); // 1 hour

      // Store verification token
      await AuthIdentityService.storeVerificationToken(
        admin.email,
        resetToken,
        expiresAt,
        "RESET_PASSWORD",
        tenantId,
      );

      // Send password reset email
      const resetLink = this.buildPasswordResetLink(
        admin.email,
        resetToken,
        tenantId,
      );

      await AdministratorNotificationService.sendPasswordResetEmail(
        admin,
        resetLink,
      );

      AdministratorOperationLogger.logSuccess("reset_password", {
        tenantId,
        userId,
        email: admin.email,
      });

      return { resetToken, expiresAt };
    } catch (error) {
      AdministratorOperationLogger.logError("reset_password", error as Error, {
        tenantId,
        userId,
      });
      throw error;
    }
  }

  /**
   * Build activation link
   *
   * Uses auth gateway URL from ServiceURLs configuration
   * The auth gateway handles activation for all portals
   */
  private static buildActivationLink(
    email: string,
    token: string,
    tenantId: string,
  ): string {
    const baseUrl = ServiceURLs.authGateway.public;
    return `${baseUrl}/activate?email=${encodeURIComponent(email)}&token=${token}&tenantId=${tenantId}`;
  }

  /**
   * Build password reset link
   *
   * Uses auth gateway URL from ServiceURLs configuration
   * The auth gateway handles password reset for all portals
   */
  private static buildPasswordResetLink(
    email: string,
    token: string,
    tenantId: string,
  ): string {
    const baseUrl = ServiceURLs.authGateway.public;
    return `${baseUrl}/reset-password?email=${encodeURIComponent(email)}&token=${token}&tenantId=${tenantId}`;
  }
}
