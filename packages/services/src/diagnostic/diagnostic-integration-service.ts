/**
 * Diagnostic Integration Service
 *
 * MANDATORY: Follows service-template.ts structure
 *
 * Service for managing integrations
 * Follows ADR-001: Service Layer Pattern
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import type { DiagnosticTypes } from "@healthai/database";

type Integration = DiagnosticTypes.Integration;

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Input types for service methods
 * Use ONLY fields that exist in Prisma schema
 */

/**
 * Available integration template information
 */
export interface AvailableIntegration {
  assignmentId: string;
  templateId: string;
  templateName: string;
  templateProvider: string;
  templateCategory: string;
  templateDescription: string;
  configFields: ConfigField[];
  source: string;
  isDeprecated?: boolean;
  deprecationReason?: string;
  recommendedAlternative?: string;
}

/**
 * Configuration field definition
 */
export interface ConfigField {
  key: string;
  label: string;
  type: string;
  required: boolean;
  placeholder: string;
  description?: string;
  options?: any[];
}

/**
 * Filters for querying integrations
 */
export interface IntegrationFilters {
  includeAvailable?: boolean;
}

/**
 * Response type for getIntegrations
 */
export interface GetIntegrationsResponse {
  integrations: Integration[];
  available?: AvailableIntegration[];
}

/**
 * Input for creating an integration
 */
export interface CreateIntegrationInput {
  assignmentId: string;
  name?: string;
  config: any;
  isPrimary?: boolean;
  priority?: number;
}

// ============================================================================
// SECTION 2: SERVICE CLASS (Required)
// ============================================================================

/**
 * DiagnosticIntegrationService
 *
 * Purpose: Manage integrations for diagnostic centers
 *
 * Responsibilities:
 * - Retrieve configured integrations
 * - Retrieve available integration templates
 * - Provide integration configuration data
 *
 * Business Rules:
 * - Maintain tenant isolation
 * - Support optional inclusion of available integrations
 * - Transform config schemas to frontend format
 */
export class DiagnosticIntegrationService {
  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  /**
   * Get integrations for a tenant
   *
   * @param tenantId - Tenant identifier
   * @param filters - Filter options
   * @returns Integrations and optionally available templates
   *
   * Business Logic:
   * - Fetches configured integrations from diagnostic database
   * - Optionally fetches available integration templates
   * - Transforms config schemas to frontend format
   *
   * Validations:
   * - Tenant ID must be provided
   *
   * Side Effects:
   * - None
   */
  static async getIntegrations(
    tenantId: string,
    filters: IntegrationFilters = {},
  ): Promise<GetIntegrationsResponse> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Fetch configured integrations from diagnostic database
    const integrations = await db.integration.findMany({
      where: {
        tenantId: tenantId,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    // If includeAvailable is not requested, return only integrations
    if (!filters.includeAvailable) {
      return { integrations };
    }

    // Fetch available integrations using IntegrationConfigurationService
    const { IntegrationConfigurationService } =
      await import("@healthai/services");
    const availableIntegrations =
      await IntegrationConfigurationService.getAvailableIntegrations(tenantId, {
        dbClient: db,
      });

    // Transform to match frontend expectations
    const available = availableIntegrations
      .filter((ai) => !ai.isConfigured) // Only show unconfigured ones
      .map((ai) => {
        let configFields = ai.template.configSchema;

        // Normalize configSchema to array format
        if (
          configFields &&
          !Array.isArray(configFields) &&
          typeof configFields === "object"
        ) {
          // Inherit from JSON Schema format
          const schema = configFields as any;
          if (schema.properties) {
            configFields = Object.keys(schema.properties).map((key) => {
              const prop = schema.properties[key];
              return {
                key: key,
                label: prop.title || prop.label || key, // Fallback to key
                type:
                  prop.format === "password" ||
                  key.toLowerCase().includes("key") ||
                  key.toLowerCase().includes("secret")
                    ? "password"
                    : prop.type || "text",
                required: schema.required
                  ? schema.required.includes(key)
                  : false,
                placeholder: prop.description || "", // Use description as placeholder if no explicit placeholder
                description: prop.description,
              };
            });
          } else {
            // Handle direct Key-Value object format (Super Admin style)
            configFields = Object.entries(schema).map(
              ([key, config]: [string, any]) => ({
                key: key,
                label: config.label || key,
                type:
                  config.type === "secret"
                    ? "password"
                    : config.type === "select"
                      ? "select"
                      : config.type === "number"
                        ? "number"
                        : config.type === "url"
                          ? "url"
                          : "text",
                required: config.required || false,
                placeholder: config.helpText || config.placeholder || "",
                description: config.helpText || config.description || "",
                options: config.options, // Preserve options for select types
              }),
            );
          }
        }

        // Fallback if still not an array (e.g. empty or malformed)
        if (!Array.isArray(configFields)) {
          configFields = [];
        }

        return {
          assignmentId: ai.assignment.id,
          templateId: ai.template.id,
          templateName: ai.template.name,
          templateProvider: ai.template.provider,
          templateCategory: ai.template.category,
          templateDescription: ai.template.description,
          configFields: configFields,
          source: ai.source,
          isDeprecated: ai.template.isDeprecated,
          deprecationReason: ai.template.deprecationReason,
          recommendedAlternative: ai.template.recommendedAlternative,
        };
      });

    return {
      integrations,
      available,
    };
  }

  // ==========================================================================
  // CREATE OPERATIONS
  // ==========================================================================

  /**
   * Create a new integration
   *
   * @param tenantId - Tenant identifier
   * @param data - Integration creation data
   * @returns Created integration
   *
   * Business Logic:
   * - Uses IntegrationConfigurationService to configure the integration
   * - Updates additional fields (name, isPrimary, priority) if provided
   * - Returns the final integration object
   *
   * Validations:
   * - Assignment ID is required
   *
   * Side Effects:
   * - Creates integration record in database
   * - May update integration with additional fields
   */
  static async createIntegration(
    tenantId: string,
    data: CreateIntegrationInput,
  ): Promise<Integration> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Validate required fields
    if (!data.assignmentId) {
      throw new Error("Assignment ID is required");
    }

    // Use the IntegrationConfigurationService to configure the integration
    const { IntegrationConfigurationService } =
      await import("@healthai/services");

    const integration =
      await IntegrationConfigurationService.configureIntegration(
        tenantId,
        data.assignmentId,
        data.config,
        { dbClient: db },
      );

    // Update additional fields if provided
    if (
      data.name ||
      data.isPrimary !== undefined ||
      data.priority !== undefined
    ) {
      const updated = await db.integration.update({
        where: { id: integration.id },
        data: {
          ...(data.name && { name: data.name }),
          ...(data.isPrimary !== undefined && { isPrimary: data.isPrimary }),
          ...(data.priority !== undefined && {
            priority: parseInt(String(data.priority)) || 0,
          }),
        },
      });
      return updated;
    }

    return integration;
  }

  /**
   * Get integration by ID with optional assignment details
   *
   * @param tenantId - Tenant identifier
   * @param id - Integration ID
   * @returns Integration with assignment details or null
   *
   * Business Logic:
   * - Fetches integration from diagnostic database
   * - If integration has assignmentId, fetches assignment details from management database
   * - Returns integration with embedded assignment data
   *
   * Validations:
   * - Tenant ID must be provided
   * - Integration ID must be provided
   * - Verifies tenant ownership
   *
   * Side Effects:
   * - None
   */
  static async getIntegrationById(
    tenantId: string,
    id: string,
  ): Promise<{ integration: Integration & { assignment?: any } } | null> {
    const { db, management } = await getDiagnosticTenantContext(tenantId);

    // Fetch integration with tenant isolation
    const integration = await db.integration.findUnique({
      where: {
        id: id,
        tenantId: tenantId,
      },
    });

    if (!integration) {
      return null;
    }

    // Fetch assignment details from Management DB if assignmentId exists
    let assignment = null;
    if (integration.assignmentId) {
      try {
        assignment = await management.integrationAssignment.findUnique({
          where: { id: integration.assignmentId },
          include: {
            template: true,
          },
        });
      } catch (error) {
        console.error("Failed to fetch assignment details:", error);
        // Continue without assignment details rather than failing
      }
    }

    return {
      integration: {
        ...integration,
        assignment,
      },
    };
  }

  /**
   * Update integration by ID
   *
   * @param tenantId - Tenant identifier
   * @param id - Integration ID
   * @param data - Update data
   * @returns Updated integration
   *
   * Business Logic:
   * - Updates integration fields
   * - Verifies tenant ownership
   * - Supports partial updates
   *
   * Validations:
   * - Tenant ID must be provided
   * - Integration ID must be provided
   * - Integration must belong to tenant
   *
   * Side Effects:
   * - Updates integration record in database
   */
  static async updateIntegration(
    tenantId: string,
    id: string,
    data: {
      name?: string;
      config?: any;
      status?: string;
      isPrimary?: boolean;
      priority?: number;
    },
  ): Promise<Integration> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const integration = await db.integration.update({
      where: {
        id: id,
        tenantId: tenantId,
      },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.config && { config: data.config }),
        ...(data.status && { status: data.status }),
        ...(data.isPrimary !== undefined && { isPrimary: data.isPrimary }),
        ...(data.priority !== undefined && {
          priority: parseInt(String(data.priority)) || 0,
        }),
      },
    });

    return integration;
  }

  /**
   * Test integration connection
   *
   * @param tenantId - Tenant identifier
   * @param integrationId - Integration ID
   * @param userId - User ID performing the test
   * @param userRole - User role
   * @returns Test result
   *
   * Business Logic:
   * - Tests integration connection using IntegrationConfigurationService
   * - Verifies tenant ownership
   *
   * Validations:
   * - Tenant ID must be provided
   * - Integration ID must be provided
   * - User ID must be provided
   *
   * Side Effects:
   * - May trigger external API calls to test integration
   */
  static async testIntegration(
    tenantId: string,
    integrationId: string,
    userId: string,
    userRole: "super_admin" | "tenant_admin",
  ): Promise<any> {
    const { db } = await getDiagnosticTenantContext(tenantId);
    const { IntegrationConfigurationService } =
      await import("@healthai/services");

    const result = await IntegrationConfigurationService.testIntegration(
      integrationId,
      userId,
      userRole,
      { dbClient: db },
    );

    return result;
  }

  /**
   * Delete integration by ID
   *
   * @param tenantId - Tenant identifier
   * @param id - Integration ID
   * @returns void
   *
   * Business Logic:
   * - Deletes integration
   * - Verifies tenant ownership
   *
   * Validations:
   * - Tenant ID must be provided
   * - Integration ID must be provided
   * - Integration must belong to tenant
   *
   * Side Effects:
   * - Deletes integration record from database
   */
  static async deleteIntegration(tenantId: string, id: string): Promise<void> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    await db.integration.delete({
      where: {
        id: id,
        tenantId: tenantId,
      },
    });
  }

  /**
   * Find integration by ID
   *
   * @param tenantId - Tenant identifier
   * @param id - Integration ID
   * @returns Integration or null
   */
  static async findById(
    tenantId: string,
    id: string,
  ): Promise<Integration | null> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const integration = await db.integration.findUnique({
      where: { id, tenantId },
    });

    return integration;
  }

  /**
   * Find multiple integrations with filters
   *
   * @param tenantId - Tenant identifier
   * @param filters - Filter options
   * @returns Array of integrations
   */
  static async findMany(
    tenantId: string,
    filters: { category?: string; status?: string; isPrimary?: boolean } = {},
  ): Promise<Integration[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Build where clause
    const where: any = { tenantId };

    // Apply filters
    if (filters.category !== undefined) {
      where.category = filters.category;
    }

    if (filters.status !== undefined) {
      where.status = filters.status;
    }

    if (filters.isPrimary !== undefined) {
      where.isPrimary = filters.isPrimary;
    }

    const integrations = await db.integration.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    return integrations;
  }
}
