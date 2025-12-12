/**
 * Integration Inheritance Service
 * 
 * NOTE: This service is currently not fully functional in the Super Admin Portal
 * because integration instances are stored in Tenant databases, not the Super Admin database.
 * 
 * The Super Admin Portal manages:
 * - Integration Templates (IntegrationTemplate model)
 * - Integration Assignments (IntegrationAssignment model with isShared flag)
 * 
 * Actual integration inheritance and overrides are managed by the Tenant Portal.
 * This service is kept for reference and future API integration with Tenant Portals.
 */

import { prisma } from '@/lib/db'

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface InheritedIntegration {
  assignment: any // IntegrationAssignment
  template: any // IntegrationTemplate
  source: 'parent' | 'grandparent'
  parentTenantId: string
  parentTenantName: string
  hasOverride: boolean
}

export interface SharedIntegrationUsage {
  integration: any
  childTenants: Array<{
    tenantId: string
    tenantName: string
    hasOverride: boolean
    usageCount: number
    lastUsed?: Date
  }>
}

// ============================================
// SERVICE CLASS
// ============================================

export class IntegrationInheritanceService {
  /**
   * Get all integrations available to a tenant (direct + inherited)
   * This would typically call the Tenant Portal API
   */
  static async getAvailableIntegrations(tenantId: string) {
    // Get direct assignments
    const directAssignments = await prisma.integrationAssignment.findMany({
      where: { tenantId },
      include: {
        template: true,
      },
    })

    // Get tenant to check for parent
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        parentTenantId: true,
        parentTenant: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    })

    const inherited: InheritedIntegration[] = []

    // Get parent's shared assignments if tenant has a parent
    if (tenant?.parentTenantId) {
      const parentSharedAssignments = await prisma.integrationAssignment.findMany({
        where: {
          tenantId: tenant.parentTenantId,
          isShared: true,
        },
        include: {
          template: true,
        },
      })

      inherited.push(
        ...parentSharedAssignments.map((assignment) => ({
          assignment,
          template: assignment.template,
          source: 'parent' as const,
          parentTenantId: tenant.parentTenantId!,
          parentTenantName: tenant.parentTenant?.name || 'Unknown',
          hasOverride: false, // Would need to check Tenant Portal
        }))
      )
    }

    return {
      direct: directAssignments.map((assignment) => ({
        assignment,
        template: assignment.template,
        isConfigured: false, // Would need to check Tenant Portal
      })),
      inherited,
    }
  }

  /**
   * Share an integration with child tenants
   */
  static async shareIntegrationWithChildren(assignmentId: string): Promise<void> {
    await prisma.integrationAssignment.update({
      where: { id: assignmentId },
      data: { isShared: true },
    })
  }

  /**
   * Unshare an integration from child tenants
   */
  static async unshareIntegrationFromChildren(assignmentId: string): Promise<void> {
    await prisma.integrationAssignment.update({
      where: { id: assignmentId },
      data: { isShared: false },
    })
  }

  /**
   * Get usage statistics for a shared integration
   * This would typically call the Tenant Portal API
   */
  static async getSharedIntegrationUsage(
    assignmentId: string
  ): Promise<SharedIntegrationUsage> {
    const assignment = await prisma.integrationAssignment.findUnique({
      where: { id: assignmentId },
      include: {
        template: true,
        tenant: {
          include: {
            childTenants: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    })

    if (!assignment) {
      throw new Error('Integration assignment not found')
    }

    // Would need to call Tenant Portal API to get actual usage data
    return {
      integration: assignment,
      childTenants: assignment.tenant.childTenants.map((child) => ({
        tenantId: child.id,
        tenantName: child.name,
        hasOverride: false,
        usageCount: 0,
      })),
    }
  }
}
