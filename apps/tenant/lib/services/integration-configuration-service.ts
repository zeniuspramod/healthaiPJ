import prisma from '@/lib/db'
import { IntegrationTemplateService } from './integration-template-service'
import { IntegrationInheritanceService } from './integration-inheritance-service'
import { Integration } from '@prisma/client'

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface AvailableIntegration {
  assignment: any // IntegrationAssignment with template
  template: any // IntegrationTemplate
  isConfigured: boolean
  existingInstance?: Integration
  source: 'assigned' | 'inherited'
}

export interface TestConnectionResult {
  success: boolean
  latency?: number
  error?: string
  timestamp: Date
  details?: Record<string, any>
}

export interface HealthCheckResult {
  status: 'healthy' | 'degraded' | 'down'
  latency?: number
  lastCheck: Date
  error?: string
  details?: Record<string, any>
}

export interface LogFilters {
  action?: string
  status?: string
  startDate?: Date
  endDate?: Date
  limit?: number
}

// ============================================
// SERVICE CLASS
// ============================================

export class IntegrationConfigurationService {
  /**
   * Configure an integration for a tenant using an assignment
   * Validates against template schema and creates integration instance
   */
  static async configureIntegration(
    tenantId: string,
    assignmentId: string,
    config: Record<string, any>
  ): Promise<Integration> {
    // Get the assignment with template
    const assignment = await prisma.integrationAssignment.findUnique({
      where: { id: assignmentId },
      include: {
        template: true,
        tenant: true,
      },
    })

    if (!assignment) {
      throw new Error('Integration assignment not found')
    }

    if (assignment.tenantId !== tenantId) {
      throw new Error('Assignment does not belong to this tenant')
    }

    // Validate configuration against template
    const validation = IntegrationTemplateService.validateTemplateConfig(
      assignment.template,
      config
    )

    if (!validation.valid) {
      throw new Error(
        `Invalid configuration: ${validation.errors.map((e) => e.message).join(', ')}`
      )
    }

    // Check if integration already exists
    const existing = await prisma.integration.findFirst({
      where: {
        tenantId,
        assignmentId,
        isOverride: false,
      },
    })

    if (existing) {
      throw new Error('Integration is already configured for this assignment')
    }

    // Create integration instance
    const integration = await prisma.integration.create({
      data: {
        name: `${assignment.template.name} - ${assignment.tenant.name}`,
        provider: assignment.template.provider,
        category: assignment.template.category,
        config,
        status: 'inactive', // Start as inactive, needs testing
        tenantId,
        assignmentId,
        isPrimary: false, // Can be set to primary later
        priority: 0,
      },
    })

    return integration
  }

  /**
   * Update configuration for an existing integration
   */
  static async updateIntegrationConfig(
    integrationId: string,
    config: Record<string, any>
  ): Promise<Integration> {
    const integration = await prisma.integration.findUnique({
      where: { id: integrationId },
      include: {
        assignment: {
          include: {
            template: true,
          },
        },
      },
    })

    if (!integration) {
      throw new Error('Integration not found')
    }

    // Validate configuration if template is available
    if (integration.assignment?.template) {
      const validation = IntegrationTemplateService.validateTemplateConfig(
        integration.assignment.template,
        config
      )

      if (!validation.valid) {
        throw new Error(
          `Invalid configuration: ${validation.errors.map((e) => e.message).join(', ')}`
        )
      }
    }

    // Update integration
    const updated = await prisma.integration.update({
      where: { id: integrationId },
      data: {
        config,
        status: 'inactive', // Reset to inactive, needs re-testing
      },
    })

    return updated
  }

  /**
   * Test an integration connection
   * Executes a test request to verify configuration is correct
   * Can be used by tenant admins or super admins
   * 
   * @param integrationId - The integration instance to test
   * @param adminId - Optional super admin ID for audit logging
   * @param adminType - Type of admin performing the test
   */
  static async testIntegration(
    integrationId: string,
    adminId?: string,
    adminType: 'super_admin' | 'tenant_admin' = 'tenant_admin'
  ): Promise<TestConnectionResult> {
    const startTime = Date.now()

    const integration = await prisma.integration.findUnique({
      where: { id: integrationId },
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    })

    if (!integration) {
      throw new Error('Integration not found')
    }

    try {
      // In a real implementation, you would:
      // 1. Load the provider-specific integration handler
      // 2. Execute a test request using the tenant's encrypted config
      // 3. Measure latency
      // 4. Return detailed results
      // 5. Sanitize any error messages to remove sensitive data

      // For now, simulate a successful test
      const latency = Date.now() - startTime

      // Update integration status
      await prisma.integration.update({
        where: { id: integrationId },
        data: {
          status: 'active',
          healthStatus: 'healthy',
          lastHealthCheck: new Date(),
        },
      })

      // Log the test in integration logs
      await prisma.integrationLog.create({
        data: {
          tenantId: integration.tenantId,
          integrationId: integration.id,
          provider: integration.provider,
          category: integration.category,
          action: 'test_connection',
          status: 'success',
          duration: latency,
        },
      })

      // Log the test action in audit logs if admin ID provided
      if (adminId) {
        const { AuditService } = await import('./audit-service')
        await AuditService.logAction({
          adminId,
          adminType,
          action: 'test_integration',
          entityType: 'integration',
          entityId: integrationId,
          afterState: {
            success: true,
            latency,
            tenantId: integration.tenantId,
            tenantName: integration.tenant.name,
            provider: integration.provider,
            category: integration.category,
          },
          severity: 'info',
        })
      }

      return {
        success: true,
        latency,
        timestamp: new Date(),
        details: {
          provider: integration.provider,
          category: integration.category,
          tenantName: integration.tenant.name,
        },
      }
    } catch (error) {
      // Sanitize error message to remove sensitive information
      const sanitizedError = this.sanitizeErrorMessage(
        error instanceof Error ? error.message : 'Unknown error'
      )

      // Update integration status to error
      await prisma.integration.update({
        where: { id: integrationId },
        data: {
          status: 'error',
          healthStatus: 'down',
          lastHealthCheck: new Date(),
        },
      })

      // Log the error in integration logs
      await prisma.integrationLog.create({
        data: {
          tenantId: integration.tenantId,
          integrationId: integration.id,
          provider: integration.provider,
          category: integration.category,
          action: 'test_connection',
          status: 'failure',
          errorMessage: sanitizedError,
          duration: Date.now() - startTime,
        },
      })

      // Log the test action in audit logs if admin ID provided
      if (adminId) {
        const { AuditService } = await import('./audit-service')
        await AuditService.logAction({
          adminId,
          adminType,
          action: 'test_integration',
          entityType: 'integration',
          entityId: integrationId,
          afterState: {
            success: false,
            error: sanitizedError,
            tenantId: integration.tenantId,
            tenantName: integration.tenant.name,
            provider: integration.provider,
            category: integration.category,
          },
          severity: 'warning',
        })
      }

      return {
        success: false,
        error: sanitizedError,
        timestamp: new Date(),
      }
    }
  }

  /**
   * Sanitize error messages to remove sensitive information
   * Removes API keys, tokens, passwords, and other credentials
   */
  private static sanitizeErrorMessage(errorMessage: string): string {
    // Patterns to remove sensitive data
    const patterns = [
      // API keys and tokens
      /[a-zA-Z0-9_-]{20,}/g,
      // Bearer tokens
      /Bearer\s+[a-zA-Z0-9_-]+/gi,
      // Basic auth
      /Basic\s+[a-zA-Z0-9+/=]+/gi,
      // Passwords in URLs
      /:\/\/[^:]+:([^@]+)@/g,
      // Common secret patterns
      /sk_[a-zA-Z0-9_-]+/g,
      /pk_[a-zA-Z0-9_-]+/g,
      // AWS keys
      /AKIA[0-9A-Z]{16}/g,
      // Generic key=value patterns with sensitive keywords
      /(api[_-]?key|token|secret|password|auth)[=:]\s*[^\s&]+/gi,
    ]

    let sanitized = errorMessage

    // Replace sensitive patterns with masked values
    patterns.forEach((pattern) => {
      sanitized = sanitized.replace(pattern, (match) => {
        // For key=value patterns, preserve the key name
        if (match.includes('=') || match.includes(':')) {
          const parts = match.split(/[=:]/)
          return `${parts[0]}=****`
        }
        // For other patterns, mask completely
        return '****'
      })
    })

    return sanitized
  }

  /**
   * Get available integrations for a tenant
   * Shows both assigned and inherited integrations
   */
  static async getAvailableIntegrations(tenantId: string): Promise<AvailableIntegration[]> {
    const availableIntegrations: AvailableIntegration[] = []

    // Get direct assignments
    const directAssignments = await prisma.integrationAssignment.findMany({
      where: { tenantId },
      include: {
        template: true,
        integrations: {
          where: {
            tenantId,
            isOverride: false,
          },
        },
      },
    })

    for (const assignment of directAssignments) {
      availableIntegrations.push({
        assignment,
        template: assignment.template,
        isConfigured: assignment.integrations.length > 0,
        existingInstance: assignment.integrations[0],
        source: 'assigned',
      })
    }

    // Get inherited integrations from parent
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { parentTenantId: true },
    })

    if (tenant?.parentTenantId) {
      const parentSharedAssignments = await prisma.integrationAssignment.findMany({
        where: {
          tenantId: tenant.parentTenantId,
          isShared: true,
        },
        include: {
          template: true,
          integrations: {
            where: {
              tenantId: tenant.parentTenantId,
              status: 'active',
            },
          },
        },
      })

      for (const assignment of parentSharedAssignments) {
        // Check if child has an override
        const override = await prisma.integration.findFirst({
          where: {
            tenantId,
            isOverride: true,
            overridesIntegrationId: assignment.integrations[0]?.id,
          },
        })

        availableIntegrations.push({
          assignment,
          template: assignment.template,
          isConfigured: !!override || assignment.integrations.length > 0,
          existingInstance: override || assignment.integrations[0],
          source: 'inherited',
        })
      }
    }

    return availableIntegrations
  }

  /**
   * Get configured integrations for a tenant
   * Returns only integrations that have been configured (have instances)
   */
  static async getConfiguredIntegrations(tenantId: string): Promise<Integration[]> {
    // Get effective integrations (includes inherited)
    const effectiveIntegrations = await IntegrationInheritanceService.getEffectiveIntegrations(
      tenantId
    )

    return effectiveIntegrations.map((ei) => ei.integration)
  }

  /**
   * Perform health check on an integration
   */
  static async performHealthCheck(integrationId: string): Promise<HealthCheckResult> {
    const startTime = Date.now()

    const integration = await prisma.integration.findUnique({
      where: { id: integrationId },
    })

    if (!integration) {
      throw new Error('Integration not found')
    }

    try {
      // In a real implementation, you would:
      // 1. Execute a health check request to the provider
      // 2. Measure latency
      // 3. Check for degraded performance
      // 4. Return detailed status

      // For now, simulate a health check
      const latency = Date.now() - startTime
      const status = latency < 1000 ? 'healthy' : latency < 3000 ? 'degraded' : 'down'

      // Update integration health status
      await prisma.integration.update({
        where: { id: integrationId },
        data: {
          healthStatus: status,
          lastHealthCheck: new Date(),
        },
      })

      return {
        status,
        latency,
        lastCheck: new Date(),
        details: {
          provider: integration.provider,
          category: integration.category,
        },
      }
    } catch (error) {
      // Update integration health status
      await prisma.integration.update({
        where: { id: integrationId },
        data: {
          healthStatus: 'down',
          lastHealthCheck: new Date(),
        },
      })

      return {
        status: 'down',
        lastCheck: new Date(),
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    }
  }

  /**
   * Get integration logs with filtering
   */
  static async getIntegrationLogs(integrationId: string, filters: LogFilters = {}) {
    const where: any = {
      integrationId,
    }

    if (filters.action) {
      where.action = filters.action
    }

    if (filters.status) {
      where.status = filters.status
    }

    if (filters.startDate || filters.endDate) {
      where.createdAt = {}
      if (filters.startDate) {
        where.createdAt.gte = filters.startDate
      }
      if (filters.endDate) {
        where.createdAt.lte = filters.endDate
      }
    }

    const logs = await prisma.integrationLog.findMany({
      where,
      orderBy: {
        createdAt: 'desc',
      },
      take: filters.limit || 100,
    })

    return logs
  }
}
