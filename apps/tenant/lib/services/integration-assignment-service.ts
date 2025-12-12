import prisma from '@/lib/db'
import { AuditService } from './audit-service'

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface AssignmentOptions {
  isShared?: boolean // For parent tenants
  usageQuota?: UsageQuota
  priority?: number
  metadata?: Record<string, any>
}

export interface UsageQuota {
  requestsPerDay?: number
  requestsPerMonth?: number
  rateLimit?: number // requests per minute
  enforcementPolicy: 'throttle' | 'block' | 'notify'
}

export interface BulkAssignmentResult {
  successful: Array<{
    assignmentId: string
    templateId: string
    tenantId: string
  }>
  skipped: Array<{
    templateId: string
    tenantId: string
    reason: string
  }>
  failed: Array<{
    templateId: string
    tenantId: string
    error: string
  }>
}

export interface QuotaUsageStatus {
  assignmentId: string
  quota: UsageQuota
  currentUsage: {
    today: number
    thisMonth: number
    currentRate: number // requests per minute
  }
  limits: {
    dailyRemaining: number | null
    monthlyRemaining: number | null
    isThrottled: boolean
  }
  warnings: string[]
}

// ============================================
// SERVICE CLASS
// ============================================

export class IntegrationAssignmentService {
  /**
   * Assign an integration template to a tenant
   */
  static async assignToTenant(
    templateId: string,
    tenantId: string,
    assignedBy: string,
    options: AssignmentOptions = {}
  ) {
    // Validate template exists and is not deprecated
    const template = await prisma.integrationTemplate.findUnique({
      where: { id: templateId },
    })

    if (!template) {
      throw new Error('Integration template not found')
    }

    if (template.isDeprecated) {
      throw new Error('Cannot assign deprecated template to tenant')
    }

    // Validate tenant exists
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
    })

    if (!tenant) {
      throw new Error('Tenant not found')
    }

    // Check for existing assignment
    const existing = await prisma.integrationAssignment.findUnique({
      where: {
        templateId_tenantId: {
          templateId,
          tenantId,
        },
      },
    })

    if (existing) {
      throw new Error('Integration template is already assigned to this tenant')
    }

    // Create assignment
    const assignment = await prisma.integrationAssignment.create({
      data: {
        templateId,
        tenantId,
        assignedBy,
        isShared: options.isShared || false,
        requestsPerDay: options.usageQuota?.requestsPerDay,
        requestsPerMonth: options.usageQuota?.requestsPerMonth,
        rateLimit: options.usageQuota?.rateLimit,
        enforcementPolicy: options.usageQuota?.enforcementPolicy,
      },
      include: {
        template: true,
        tenant: true,
      },
    })

    // Log audit entry
    await AuditService.logAction({
      adminId: assignedBy,
      adminType: 'super_admin',
      action: 'integration_assigned',
      entityType: 'integration_assignment',
      entityId: assignment.id,
      afterState: {
        templateId,
        templateName: template.name,
        provider: template.provider,
        tenantId,
        isShared: options.isShared,
      },
    })

    return assignment
  }

  /**
   * Bulk assign templates to multiple tenants
   */
  static async bulkAssign(
    templateIds: string[],
    tenantIds: string[],
    assignedBy: string,
    options: AssignmentOptions = {}
  ): Promise<BulkAssignmentResult> {
    const result: BulkAssignmentResult = {
      successful: [],
      skipped: [],
      failed: [],
    }

    // Validate all templates exist and are not deprecated
    const templates = await prisma.integrationTemplate.findMany({
      where: {
        id: { in: templateIds },
      },
    })

    const templateMap = new Map(templates.map((t) => [t.id, t]))
    const deprecatedTemplates = templates.filter((t) => t.isDeprecated)

    if (deprecatedTemplates.length > 0) {
      for (const template of deprecatedTemplates) {
        for (const tenantId of tenantIds) {
          result.skipped.push({
            templateId: template.id,
            tenantId,
            reason: 'Template is deprecated',
          })
        }
      }
    }

    // Get existing assignments to avoid duplicates
    const existingAssignments = await prisma.integrationAssignment.findMany({
      where: {
        templateId: { in: templateIds },
        tenantId: { in: tenantIds },
      },
    })

    const existingSet = new Set(
      existingAssignments.map((a) => `${a.templateId}:${a.tenantId}`)
    )

    // Process each template-tenant combination
    for (const templateId of templateIds) {
      const template = templateMap.get(templateId)
      
      if (!template) {
        for (const tenantId of tenantIds) {
          result.failed.push({
            templateId,
            tenantId,
            error: 'Template not found',
          })
        }
        continue
      }

      if (template.isDeprecated) {
        continue // Already handled above
      }

      for (const tenantId of tenantIds) {
        const key = `${templateId}:${tenantId}`

        // Skip if already assigned
        if (existingSet.has(key)) {
          result.skipped.push({
            templateId,
            tenantId,
            reason: 'Already assigned',
          })
          continue
        }

        try {
          const assignment = await prisma.integrationAssignment.create({
            data: {
              templateId,
              tenantId,
              assignedBy,
              isShared: options.isShared || false,
              requestsPerDay: options.usageQuota?.requestsPerDay,
              requestsPerMonth: options.usageQuota?.requestsPerMonth,
              rateLimit: options.usageQuota?.rateLimit,
              enforcementPolicy: options.usageQuota?.enforcementPolicy,
            },
          })

          result.successful.push({
            assignmentId: assignment.id,
            templateId,
            tenantId,
          })

          // Log audit entry
          await AuditService.logAction({
            adminId: assignedBy,
            adminType: 'super_admin',
            action: 'integration_assigned',
            entityType: 'integration_assignment',
            entityId: assignment.id,
            afterState: {
              templateId,
              templateName: template.name,
              provider: template.provider,
              tenantId,
              bulkOperation: true,
            },
          })
        } catch (error) {
          result.failed.push({
            templateId,
            tenantId,
            error: error instanceof Error ? error.message : 'Unknown error',
          })
        }
      }
    }

    return result
  }

  /**
   * Revoke an integration assignment
   */
  static async revokeAssignment(
    assignmentId: string,
    revokedBy: string,
    reason?: string
  ) {
    const assignment = await prisma.integrationAssignment.findUnique({
      where: { id: assignmentId },
      include: {
        integrations: true,
        template: true,
        tenant: true,
      },
    })

    if (!assignment) {
      throw new Error('Integration assignment not found')
    }

    // Deactivate all integration instances
    if (assignment.integrations.length > 0) {
      await prisma.integration.updateMany({
        where: {
          assignmentId: assignment.id,
        },
        data: {
          status: 'inactive',
        },
      })
    }

    // Delete the assignment
    await prisma.integrationAssignment.delete({
      where: { id: assignmentId },
    })

    // Log audit entry
    await AuditService.logAction({
      adminId: revokedBy,
      adminType: 'super_admin',
      action: 'integration_revoked',
      entityType: 'integration_assignment',
      entityId: assignmentId,
      afterState: {
        templateId: assignment.templateId,
        templateName: assignment.template.name,
        provider: assignment.template.provider,
        tenantId: assignment.tenantId,
        reason,
        activeInstancesDeactivated: assignment.integrations.length,
      },
    })
  }

  /**
   * Get all assignments for a tenant
   */
  static async getAssignmentsForTenant(tenantId: string) {
    const assignments = await prisma.integrationAssignment.findMany({
      where: { tenantId },
      include: {
        template: true,
        integrations: true,
      },
      orderBy: {
        assignedAt: 'desc',
      },
    })

    return assignments
  }

  /**
   * Get all assignments for a template
   */
  static async getAssignmentsForTemplate(templateId: string) {
    const assignments = await prisma.integrationAssignment.findMany({
      where: { templateId },
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            type: true,
            status: true,
          },
        },
        integrations: true,
      },
      orderBy: {
        assignedAt: 'desc',
      },
    })

    return assignments
  }

  /**
   * Set usage quota for an assignment
   */
  static async setUsageQuota(
    assignmentId: string,
    quota: UsageQuota,
    updatedBy: string
  ) {
    const assignment = await prisma.integrationAssignment.findUnique({
      where: { id: assignmentId },
      include: {
        template: true,
      },
    })

    if (!assignment) {
      throw new Error('Integration assignment not found')
    }

    const updated = await prisma.integrationAssignment.update({
      where: { id: assignmentId },
      data: {
        requestsPerDay: quota.requestsPerDay,
        requestsPerMonth: quota.requestsPerMonth,
        rateLimit: quota.rateLimit,
        enforcementPolicy: quota.enforcementPolicy,
      },
    })

    // Log audit entry
    await AuditService.logAction({
      adminId: updatedBy,
      adminType: 'super_admin',
      action: 'quota_updated',
      entityType: 'integration_assignment',
      entityId: assignmentId,
      beforeState: {
        requestsPerDay: assignment.requestsPerDay,
        requestsPerMonth: assignment.requestsPerMonth,
        rateLimit: assignment.rateLimit,
        enforcementPolicy: assignment.enforcementPolicy,
      },
      afterState: quota,
    })

    return updated
  }

  /**
   * Check quota usage for an assignment
   */
  static async checkQuotaUsage(assignmentId: string): Promise<QuotaUsageStatus> {
    const assignment = await prisma.integrationAssignment.findUnique({
      where: { id: assignmentId },
      include: {
        integrations: true,
      },
    })

    if (!assignment) {
      throw new Error('Integration assignment not found')
    }

    // Get integration IDs for this assignment
    const integrationIds = assignment.integrations.map((i) => i.id)

    // Calculate current usage from logs
    const now = new Date()
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const oneMinuteAgo = new Date(now.getTime() - 60 * 1000)

    const [todayLogs, monthLogs, recentLogs] = await Promise.all([
      prisma.integrationLog.count({
        where: {
          integrationId: { in: integrationIds },
          action: 'request',
          createdAt: { gte: startOfDay },
        },
      }),
      prisma.integrationLog.count({
        where: {
          integrationId: { in: integrationIds },
          action: 'request',
          createdAt: { gte: startOfMonth },
        },
      }),
      prisma.integrationLog.count({
        where: {
          integrationId: { in: integrationIds },
          action: 'request',
          createdAt: { gte: oneMinuteAgo },
        },
      }),
    ])

    const quota: UsageQuota = {
      requestsPerDay: assignment.requestsPerDay || undefined,
      requestsPerMonth: assignment.requestsPerMonth || undefined,
      rateLimit: assignment.rateLimit || undefined,
      enforcementPolicy: (assignment.enforcementPolicy as any) || 'notify',
    }

    const warnings: string[] = []
    let isThrottled = false

    // Check daily limit
    const dailyRemaining = quota.requestsPerDay
      ? quota.requestsPerDay - todayLogs
      : null

    if (dailyRemaining !== null && dailyRemaining <= 0) {
      warnings.push('Daily quota exceeded')
      if (quota.enforcementPolicy === 'block' || quota.enforcementPolicy === 'throttle') {
        isThrottled = true
      }
    } else if (dailyRemaining !== null && dailyRemaining < (quota.requestsPerDay! * 0.1)) {
      warnings.push('Daily quota nearly exhausted (< 10% remaining)')
    }

    // Check monthly limit
    const monthlyRemaining = quota.requestsPerMonth
      ? quota.requestsPerMonth - monthLogs
      : null

    if (monthlyRemaining !== null && monthlyRemaining <= 0) {
      warnings.push('Monthly quota exceeded')
      if (quota.enforcementPolicy === 'block' || quota.enforcementPolicy === 'throttle') {
        isThrottled = true
      }
    } else if (monthlyRemaining !== null && monthlyRemaining < (quota.requestsPerMonth! * 0.1)) {
      warnings.push('Monthly quota nearly exhausted (< 10% remaining)')
    }

    // Check rate limit
    if (quota.rateLimit && recentLogs >= quota.rateLimit) {
      warnings.push('Rate limit exceeded')
      if (quota.enforcementPolicy === 'block' || quota.enforcementPolicy === 'throttle') {
        isThrottled = true
      }
    }

    return {
      assignmentId,
      quota,
      currentUsage: {
        today: todayLogs,
        thisMonth: monthLogs,
        currentRate: recentLogs,
      },
      limits: {
        dailyRemaining,
        monthlyRemaining,
        isThrottled,
      },
      warnings,
    }
  }

  /**
   * Bulk assign templates to all tenants of a specific organization type
   */
  static async bulkAssignByOrganizationType(
    templateIds: string[],
    organizationType: 'hospital' | 'clinic' | 'practice',
    assignedBy: string,
    options: AssignmentOptions = {},
    excludeTenantIds: string[] = []
  ): Promise<BulkAssignmentResult> {
    // Get all tenants of the specified organization type
    const tenants = await prisma.tenant.findMany({
      where: {
        type: organizationType,
        id: {
          notIn: excludeTenantIds,
        },
      },
      select: {
        id: true,
      },
    })

    const tenantIds = tenants.map((t) => t.id)

    // Use existing bulk assign method
    return this.bulkAssign(templateIds, tenantIds, assignedBy, options)
  }

  /**
   * Bulk assign templates to all tenants with a specific specialty
   */
  static async bulkAssignBySpecialty(
    templateIds: string[],
    specialtyId: string,
    assignedBy: string,
    options: AssignmentOptions = {},
    excludeTenantIds: string[] = []
  ): Promise<BulkAssignmentResult> {
    // Get all tenants with the specified specialty
    const tenantSpecialties = await prisma.tenantSpecialty.findMany({
      where: {
        specialtyId,
        tenantId: {
          notIn: excludeTenantIds,
        },
      },
      select: {
        tenantId: true,
      },
    })

    const tenantIds = tenantSpecialties.map((ts) => ts.tenantId)

    // Use existing bulk assign method
    return this.bulkAssign(templateIds, tenantIds, assignedBy, options)
  }
}
