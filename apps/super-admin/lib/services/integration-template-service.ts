import { prisma } from '@/lib/db'

export interface CreateIntegrationTemplateData {
  name: string
  provider: string
  category: string
  description: string
  configSchema: any
  isPopular?: boolean
  documentation?: string
}

export interface UpdateIntegrationTemplateData {
  name?: string
  description?: string
  configSchema?: any
  isPopular?: boolean
  documentation?: string
}

export interface IntegrationConfig {
  [key: string]: any
}

export class IntegrationTemplateService {
  /**
   * Create a new integration template
   */
  static async createTemplate(data: CreateIntegrationTemplateData, adminId: string) {
    // Check if template already exists
    const existing = await prisma.integrationTemplate.findUnique({
      where: {
        provider_name: {
          provider: data.provider,
          name: data.name,
        },
      },
    })

    if (existing) {
      throw new Error('An integration template with this provider and name already exists')
    }

    const template = await prisma.integrationTemplate.create({
      data: {
        ...data,
        createdBy: adminId,
      },
    })

    // Log the action
    await prisma.auditLog.create({
      data: {
        adminId,
        adminType: 'super_admin',
        action: 'create_integration_template',
        entityType: 'integration',
        entityId: template.id,
        afterState: template,
        severity: 'info',
      },
    })

    return template
  }

  /**
   * Update integration template
   */
  static async updateTemplate(
    templateId: string,
    data: UpdateIntegrationTemplateData,
    adminId: string
  ) {
    const template = await prisma.integrationTemplate.findUnique({
      where: { id: templateId },
    })

    if (!template) {
      throw new Error('Integration template not found')
    }

    const beforeState = template

    const updatedTemplate = await prisma.integrationTemplate.update({
      where: { id: templateId },
      data,
    })

    // Log the action
    await prisma.auditLog.create({
      data: {
        adminId,
        adminType: 'super_admin',
        action: 'update_integration_template',
        entityType: 'integration',
        entityId: templateId,
        beforeState,
        afterState: updatedTemplate,
        severity: 'info',
      },
    })

    return updatedTemplate
  }

  /**
   * Assign integration to tenant
   */
  static async assignIntegration(
    tenantId: string,
    templateId: string,
    config: {
      isShared?: boolean
      requestsPerDay?: number
      requestsPerMonth?: number
      rateLimit?: number
      enforcementPolicy?: string
    },
    adminId: string
  ) {
    // Check if tenant exists
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
    })

    if (!tenant) {
      throw new Error('Tenant not found')
    }

    // Check if template exists
    const template = await prisma.integrationTemplate.findUnique({
      where: { id: templateId },
    })

    if (!template) {
      throw new Error('Integration template not found')
    }

    // Check if already assigned
    const existing = await prisma.integrationAssignment.findUnique({
      where: {
        templateId_tenantId: {
          templateId,
          tenantId,
        },
      },
    })

    if (existing) {
      throw new Error('Integration already assigned to this tenant')
    }

    const assignment = await prisma.integrationAssignment.create({
      data: {
        templateId,
        tenantId,
        assignedBy: adminId,
        ...config,
      },
    })

    // Log the action
    await prisma.auditLog.create({
      data: {
        adminId,
        adminType: 'super_admin',
        action: 'assign_integration',
        entityType: 'integration',
        entityId: assignment.id,
        afterState: {
          templateId,
          tenantId,
          ...config,
        },
        severity: 'info',
      },
    })

    return assignment
  }

  /**
   * Revoke integration from tenant
   */
  static async revokeIntegration(
    tenantId: string,
    templateId: string,
    reason: string,
    adminId: string
  ) {
    const assignment = await prisma.integrationAssignment.findUnique({
      where: {
        templateId_tenantId: {
          templateId,
          tenantId,
        },
      },
    })

    if (!assignment) {
      throw new Error('Integration assignment not found')
    }

    const updatedAssignment = await prisma.integrationAssignment.update({
      where: {
        templateId_tenantId: {
          templateId,
          tenantId,
        },
      },
      data: {
        revokedAt: new Date(),
        revokedBy: adminId,
        revocationReason: reason,
      },
    })

    // Log the action
    await prisma.auditLog.create({
      data: {
        adminId,
        adminType: 'super_admin',
        action: 'revoke_integration',
        entityType: 'integration',
        entityId: assignment.id,
        beforeState: assignment,
        afterState: { ...updatedAssignment, revocationReason: reason },
        severity: 'warning',
      },
    })

    return updatedAssignment
  }

  /**
   * Get integrations for tenant
   */
  static async getIntegrationsForTenant(tenantId: string) {
    const assignments = await prisma.integrationAssignment.findMany({
      where: {
        tenantId,
        revokedAt: null,
      },
      include: {
        template: true,
      },
    })

    return assignments.map((assignment) => ({
      ...assignment.template,
      isShared: assignment.isShared,
      requestsPerDay: assignment.requestsPerDay,
      requestsPerMonth: assignment.requestsPerMonth,
      rateLimit: assignment.rateLimit,
      enforcementPolicy: assignment.enforcementPolicy,
      assignedAt: assignment.assignedAt,
    }))
  }

  /**
   * List all integration templates with pagination support
   */
  static async listTemplates(filters: { 
    category?: string; 
    isDeprecated?: boolean;
    page?: number;
    pageSize?: number;
  } = {}) {
    const where: any = {}

    if (filters.category) {
      where.category = filters.category
    }

    if (filters.isDeprecated !== undefined) {
      where.isDeprecated = filters.isDeprecated
    }

    // Handle pagination
    const page = filters.page || 1
    const pageSize = filters.pageSize || 10
    const skip = (page - 1) * pageSize

    // Get total count for pagination
    const total = await prisma.integrationTemplate.count({ where })

    // Get paginated results
    const templates = await prisma.integrationTemplate.findMany({
      where,
      orderBy: [{ isPopular: 'desc' }, { name: 'asc' }],
      skip,
      take: pageSize,
      include: {
        assignments: {
          where: { revokedAt: null },
          select: { id: true }
        }
      }
    })

    // Add assignment count to each template
    const templatesWithCounts = templates.map(template => ({
      ...template,
      assignments: template.assignments || []
    }))

    const totalPages = Math.ceil(total / pageSize)

    return {
      templates: templatesWithCounts,
      pagination: {
        page,
        pageSize,
        total,
        totalPages
      }
    }
  }

  /**
   * Deprecate integration template
   */
  static async deprecateTemplate(
    templateId: string,
    reason: string,
    recommendedAlternative: string | null,
    endOfLifeDate: Date | null,
    adminId: string
  ) {
    const template = await prisma.integrationTemplate.findUnique({
      where: { id: templateId },
    })

    if (!template) {
      throw new Error('Integration template not found')
    }

    const updatedTemplate = await prisma.integrationTemplate.update({
      where: { id: templateId },
      data: {
        isDeprecated: true,
        deprecatedAt: new Date(),
        deprecationReason: reason,
        recommendedAlternative,
        endOfLifeDate,
      },
    })

    // Log the action
    await prisma.auditLog.create({
      data: {
        adminId,
        adminType: 'super_admin',
        action: 'deprecate_integration_template',
        entityType: 'integration',
        entityId: templateId,
        beforeState: template,
        afterState: updatedTemplate,
        severity: 'warning',
      },
    })

    return updatedTemplate
  }
}
