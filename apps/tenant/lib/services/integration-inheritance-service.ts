import prisma from '@/lib/db'
import { Integration, IntegrationAssignment, IntegrationTemplate, Tenant } from '@prisma/client'

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface EffectiveIntegration {
  integration: Integration
  source: 'direct' | 'inherited' | 'override'
  parentTenantId?: string
  assignment: IntegrationAssignment & {
    template: IntegrationTemplate
  }
}

export interface SharedIntegrationUsage {
  integration: Integration
  parentTenant: Tenant
  childUsage: Array<{
    tenant: Tenant
    isOverridden: boolean
    usageStats?: {
      requestCount: number
      errorCount: number
      lastUsed?: Date
    }
  }>
}

// ============================================
// SERVICE CLASS
// ============================================

export class IntegrationInheritanceService {
  /**
   * Get effective integrations for a tenant (including inherited from parent)
   * Combines direct assignments, inherited integrations, and overrides
   */
  static async getEffectiveIntegrations(
    tenantId: string,
    category?: string
  ): Promise<EffectiveIntegration[]> {
    // Get tenant with parent relationship
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        parentTenantId: true,
      },
    })

    if (!tenant) {
      throw new Error('Tenant not found')
    }

    const effectiveIntegrations: EffectiveIntegration[] = []

    // 1. Get direct assignments and their configured instances
    const directAssignments = await prisma.integrationAssignment.findMany({
      where: {
        tenantId,
        ...(category && {
          template: {
            category,
          },
        }),
      },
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

    // Add direct integrations
    for (const assignment of directAssignments) {
      for (const integration of assignment.integrations) {
        effectiveIntegrations.push({
          integration,
          source: 'direct',
          assignment: {
            ...assignment,
            template: assignment.template,
          },
        })
      }
    }

    // 2. Get inherited integrations from parent (if tenant has a parent)
    if (tenant.parentTenantId) {
      // Get parent's shared assignments
      const parentSharedAssignments = await prisma.integrationAssignment.findMany({
        where: {
          tenantId: tenant.parentTenantId,
          isShared: true,
          ...(category && {
            template: {
              category,
            },
          }),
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

      // Check if child has overrides for any of these
      const childOverrides = await prisma.integration.findMany({
        where: {
          tenantId,
          isOverride: true,
          overridesIntegrationId: {
            in: parentSharedAssignments.flatMap((a) =>
              a.integrations.map((i) => i.id)
            ),
          },
        },
      })

      const overrideMap = new Map(
        childOverrides.map((o) => [o.overridesIntegrationId, o])
      )

      // Add inherited or overridden integrations
      for (const assignment of parentSharedAssignments) {
        for (const parentIntegration of assignment.integrations) {
          const override = overrideMap.get(parentIntegration.id)

          if (override) {
            // Child has an override
            effectiveIntegrations.push({
              integration: override,
              source: 'override',
              parentTenantId: tenant.parentTenantId,
              assignment: {
                ...assignment,
                template: assignment.template,
              },
            })
          } else {
            // Use parent's integration
            effectiveIntegrations.push({
              integration: parentIntegration,
              source: 'inherited',
              parentTenantId: tenant.parentTenantId,
              assignment: {
                ...assignment,
                template: assignment.template,
              },
            })
          }
        }
      }
    }

    return effectiveIntegrations
  }

  /**
   * Create an override for a shared parent integration
   * Allows child tenant to use different configuration
   */
  static async createOverride(
    tenantId: string,
    sharedIntegrationId: string,
    config: Record<string, any>
  ): Promise<Integration> {
    // Get the shared integration
    const sharedIntegration = await prisma.integration.findUnique({
      where: { id: sharedIntegrationId },
      include: {
        tenant: {
          select: {
            id: true,
            childTenants: {
              where: { id: tenantId },
              select: { id: true },
            },
          },
        },
        assignment: {
          include: {
            template: true,
          },
        },
      },
    })

    if (!sharedIntegration) {
      throw new Error('Shared integration not found')
    }

    // Verify the integration is shared
    if (!sharedIntegration.assignment?.isShared) {
      throw new Error('Integration is not marked as shared')
    }

    // Verify the tenant is a child of the parent
    if (sharedIntegration.tenant.childTenants.length === 0) {
      throw new Error('Tenant is not a child of the parent tenant')
    }

    // Check if override already exists
    const existingOverride = await prisma.integration.findFirst({
      where: {
        tenantId,
        overridesIntegrationId: sharedIntegrationId,
      },
    })

    if (existingOverride) {
      throw new Error('Override already exists for this integration')
    }

    // Validate config against template
    if (sharedIntegration.assignment?.template) {
      const { IntegrationTemplateService } = await import('./integration-template-service')
      const validation = IntegrationTemplateService.validateTemplateConfig(
        sharedIntegration.assignment.template,
        config
      )

      if (!validation.valid) {
        throw new Error(
          `Invalid configuration: ${validation.errors.map((e) => e.message).join(', ')}`
        )
      }
    }

    // Create override integration
    const override = await prisma.integration.create({
      data: {
        name: sharedIntegration.name,
        provider: sharedIntegration.provider,
        category: sharedIntegration.category,
        config,
        status: 'inactive', // Start as inactive, needs testing
        tenantId,
        assignmentId: sharedIntegration.assignmentId,
        isOverride: true,
        overridesIntegrationId: sharedIntegrationId,
      },
    })

    return override
  }

  /**
   * Remove an override and revert to parent's shared integration
   */
  static async removeOverride(tenantId: string, integrationId: string): Promise<void> {
    const override = await prisma.integration.findUnique({
      where: { id: integrationId },
    })

    if (!override) {
      throw new Error('Integration not found')
    }

    if (override.tenantId !== tenantId) {
      throw new Error('Integration does not belong to this tenant')
    }

    if (!override.isOverride) {
      throw new Error('Integration is not an override')
    }

    // Delete the override
    await prisma.integration.delete({
      where: { id: integrationId },
    })
  }

  /**
   * Share an integration with child tenants
   * Marks the assignment as shared
   */
  static async shareIntegrationWithChildren(integrationId: string): Promise<void> {
    const integration = await prisma.integration.findUnique({
      where: { id: integrationId },
      include: {
        assignment: true,
        tenant: {
          select: {
            id: true,
            childTenants: {
              select: { id: true },
            },
          },
        },
      },
    })

    if (!integration) {
      throw new Error('Integration not found')
    }

    if (!integration.assignment) {
      throw new Error('Integration does not have an assignment')
    }

    // Check if tenant has children
    if (integration.tenant.childTenants.length === 0) {
      throw new Error('Tenant has no child tenants')
    }

    // Update assignment to mark as shared
    await prisma.integrationAssignment.update({
      where: { id: integration.assignmentId! },
      data: { isShared: true },
    })
  }

  /**
   * Unshare an integration from child tenants
   * Removes shared flag and deletes child overrides
   */
  static async unshareIntegrationFromChildren(integrationId: string): Promise<void> {
    const integration = await prisma.integration.findUnique({
      where: { id: integrationId },
      include: {
        assignment: true,
      },
    })

    if (!integration) {
      throw new Error('Integration not found')
    }

    if (!integration.assignment) {
      throw new Error('Integration does not have an assignment')
    }

    if (!integration.assignment.isShared) {
      throw new Error('Integration is not currently shared')
    }

    // Delete all child overrides
    await prisma.integration.deleteMany({
      where: {
        overridesIntegrationId: integrationId,
      },
    })

    // Update assignment to remove shared flag
    await prisma.integrationAssignment.update({
      where: { id: integration.assignmentId! },
      data: { isShared: false },
    })
  }

  /**
   * Get usage statistics for a shared integration across all child tenants
   */
  static async getSharedIntegrationUsage(
    integrationId: string
  ): Promise<SharedIntegrationUsage> {
    const integration = await prisma.integration.findUnique({
      where: { id: integrationId },
      include: {
        assignment: true,
        tenant: {
          include: {
            childTenants: true,
          },
        },
      },
    })

    if (!integration) {
      throw new Error('Integration not found')
    }

    if (!integration.assignment?.isShared) {
      throw new Error('Integration is not shared')
    }

    // Get all child overrides
    const childOverrides = await prisma.integration.findMany({
      where: {
        overridesIntegrationId: integrationId,
      },
      include: {
        tenant: true,
      },
    })

    const overrideMap = new Map(childOverrides.map((o) => [o.tenantId, o]))

    // Build usage data for each child
    const childUsage = await Promise.all(
      integration.tenant.childTenants.map(async (child) => {
        const override = overrideMap.get(child.id)
        const integrationToCheck = override || integration

        // Get usage stats from logs
        const logs = await prisma.integrationLog.findMany({
          where: {
            integrationId: integrationToCheck.id,
          },
          select: {
            action: true,
            createdAt: true,
          },
          orderBy: {
            createdAt: 'desc',
          },
          take: 1000, // Limit to recent logs
        })

        const requestCount = logs.filter((l) => l.action === 'request').length
        const errorCount = logs.filter((l) => l.action === 'error').length
        const lastUsed = logs.length > 0 ? logs[0].createdAt : undefined

        return {
          tenant: child,
          isOverridden: !!override,
          usageStats: {
            requestCount,
            errorCount,
            lastUsed,
          },
        }
      })
    )

    return {
      integration,
      parentTenant: integration.tenant,
      childUsage,
    }
  }
}
