/**
 * Administrator Creation Service
 *
 * Handles creation of administrator accounts
 */

import { UserCreationService } from "../../auth/user-creation-service";
import { AdministratorOperationLogger } from "./administrator-logger";
import {
  validateEmail,
  validatePasswordStrength,
  determinePortal,
  getUserFromDatabase,
} from "./administrator-utils";
import type { CreateAdminData, Administrator } from "./administrator-types";

export class AdministratorCreationService {
  /**
   * Create administrator account
   *
   * @param tenantId - Tenant identifier
   * @param data - Administrator data
   * @returns Created administrator
   */
  static async create(
    tenantId: string,
    data: CreateAdminData,
  ): Promise<Administrator> {
    const timer = AdministratorOperationLogger.createTimer();

    try {
      // 1. Validate data
      await this.validateData(data);

      AdministratorOperationLogger.logStep("validation_complete", {
        tenantId,
        email: data.email,
      });

      // 2. Determine portal
      const portal = await determinePortal(tenantId);

      // 3. Create user (delegates to UserCreationService)
      const result = await UserCreationService.createUser({
        email: data.email.toLowerCase(),
        firstName: data.firstName,
        lastName: data.lastName,
        role: data.role || "admin",
        tenantId,
        portal,
        phone: data.phone,
        password: data.password,
      });

      // 4. Fetch full user object from database
      const user = await getUserFromDatabase(tenantId, result.userId);

      if (!user) {
        throw new Error("Failed to retrieve created administrator");
      }

      AdministratorOperationLogger.logSuccess(
        "administrator_created",
        {
          tenantId,
          userId: user.id,
          email: user.email,
        },
        timer.duration(),
      );

      return user;
    } catch (error) {
      AdministratorOperationLogger.logError(
        "administrator_creation",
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
   * Validate administrator data
   */
  private static async validateData(data: CreateAdminData): Promise<void> {
    if (!data.email || !validateEmail(data.email)) {
      throw new Error("Invalid email address");
    }

    if (!data.firstName || !data.lastName) {
      throw new Error("First name and last name are required");
    }

    if (data.password) {
      const validation = validatePasswordStrength(data.password);
      if (!validation.isValid) {
        throw new Error(
          `Password validation failed: ${validation.errors.join(", ")}`,
        );
      }
    }
  }
}
