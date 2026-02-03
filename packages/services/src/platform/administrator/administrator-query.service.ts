/**
 * Administrator Query Service
 *
 * Handles retrieval of administrators
 */

import { managementDb } from "@healthai/database";
import { AdministratorOperationLogger } from "./administrator-logger";
import {
  getUserFromDatabase,
  listUsersFromDatabase,
} from "./administrator-utils";
import type {
  Administrator,
  AdministratorDetails,
  AdministratorFilters,
} from "./administrator-types";

export class AdministratorQueryService {
  /**
   * List administrators for a tenant
   */
  static async findMany(
    tenantId: string,
    filters: AdministratorFilters = {},
  ): Promise<Administrator[]> {
    try {
      // Use utility function to get users from appropriate database
      const users = await listUsersFromDatabase(tenantId, {
        role: filters.role,
        isActive:
          filters.status === "active"
            ? true
            : filters.status === "inactive"
              ? false
              : undefined,
      });

      AdministratorOperationLogger.logSuccess("list_administrators", {
        tenantId,
        count: users.length,
      });

      return users;
    } catch (error) {
      AdministratorOperationLogger.logError(
        "list_administrators",
        error as Error,
        {
          tenantId,
        },
      );
      throw error;
    }
  }

  /**
   * Get administrator details by ID
   */
  static async findById(
    tenantId: string,
    userId: string,
  ): Promise<AdministratorDetails | null> {
    try {
      // Get user from appropriate database
      const user = await getUserFromDatabase(tenantId, userId);

      if (!user) {
        return null;
      }

      // Get additional details from AuthIdentity
      const authIdentity = await managementDb.authIdentity.findUnique({
        where: { email: user.email },
      });

      const details: AdministratorDetails = {
        ...user,
        lastLoginAt: authIdentity?.lastLoginAt || null,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      };

      return details;
    } catch (error) {
      AdministratorOperationLogger.logError(
        "get_administrator",
        error as Error,
        {
          tenantId,
          userId,
        },
      );
      throw error;
    }
  }

  /**
   * Get administrator by email
   */
  static async findByEmail(
    tenantId: string,
    email: string,
  ): Promise<Administrator | null> {
    try {
      // Get all users and filter by email
      const users = await listUsersFromDatabase(tenantId);
      const user = users.find(
        (u) => u.email.toLowerCase() === email.toLowerCase(),
      );

      return user || null;
    } catch (error) {
      AdministratorOperationLogger.logError(
        "get_administrator_by_email",
        error as Error,
        {
          tenantId,
          email,
        },
      );
      throw error;
    }
  }
}
