import prisma from '@/lib/db'
import { Prisma } from '@prisma/client'

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface ConfigFieldDefinition {
  key: string
  label: string
  type: 'text' | 'password' | 'number' | 'select' | 'url'
  placeholder?: string
  description?: string
  required: boolean
  options?: { label: string; value: string }[]
  validation?: {
    pattern?: string
    min?: number
    max?: number
  }
}

export interface CreateTemplateData {
  name: string
  provider: string
  category: string
  description: string
  configFields: ConfigFieldDefinition[]
  isPopular?: boolean
  documentation?: string
  createdBy: string
}

export interface UpdateTemplateData {
  name?: string
  description?: string
  configFields?: ConfigFieldDefinition[]
  isPopular?: boolean
  documentation?: string
}

export interface DeprecationData {
  deprecatedAt: Date
  deprecationReason: string
  recommendedAlternative?: string
  endOfLifeDate?: Date
}

export interface TemplateFilters {
  search?: string
  category?: string
  isDeprecated?: boolean
  isPopular?: boolean
  page?: number
  pageSize?: number
}

export interface TemplateUsageStats {
  templateId: string
  template: {
    name: string
    provider: string
    category: string
  }
  totalAssignments: number
  activeInstances: number
  inactiveInstances: number
  errorInstances: number
  tenantCount: number
}

export interface ValidationResult {
  valid: boolean
  errors: Array<{
    field: string
    message: string
  }>
}

// ============================================
// SERVICE CLASS
// ============================================

export class IntegrationTemplateService {
  /**
   * Create a new integration template
   * Validates required fields and provider uniqueness
   */
  static async createTemplate(data: CreateTemplateData) {
    // Validate required fields
    if (!data.name || !data.provider || !data.category || !data.description) {
      throw new Error('Missing required fields: name, provider, category, and description are required')
    }

    // Validate provider uniqueness
    const existing = await prisma.integrationTemplate.findUnique({
      where: {
        provider_name: {
          provider: data.provider,
          name: data.name,
        },
      },
    })

    if (existing) {
      throw new Error(`Integration template with provider "${data.provider}" and name "${data.name}" already exists`)
    }

    // Validate config fields
    const configValidation = this.validateConfigFields(data.configFields)
    if (!configValidation.valid) {
      throw new Error(`Invalid configuration fields: ${configValidation.errors.map(e => e.message).join(', ')}`)
    }

    // Create template
    const template = await prisma.integrationTemplate.create({
      data: {
        name: data.name,
        provider: data.provider,
        category: data.category,
        description: data.description,
        configSchema: data.configFields as any,
        isPopular: data.isPopular || false,
        documentation: data.documentation,
        createdBy: data.createdBy,
      },
    })

    return template
  }

  /**
   * Update an existing integration template
   * Validates changes and marks affected instances if needed
   */
  static async updateTemplate(id: string, data: UpdateTemplateData) {
    // Check if template exists
    const existing = await prisma.integrationTemplate.findUnique({
      where: { id },
      include: {
        assignments: {
          include: {
            integrations: true,
          },
        },
      },
    })

    if (!existing) {
      throw new Error('Integration template not found')
    }

    // If deprecated, prevent updates
    if (existing.isDeprecated) {
      throw new Error('Cannot update a deprecated template')
    }

    // Validate config fields if provided
    if (data.configFields) {
      const configValidation = this.validateConfigFields(data.configFields)
      if (!configValidation.valid) {
        throw new Error(`Invalid configuration fields: ${configValidation.errors.map(e => e.message).join(', ')}`)
      }

      // Check if new required fields were added
      const oldFields = existing.configSchema as ConfigFieldDefinition[]
      const newRequiredFields = data.configFields.filter(
        (newField) =>
          newField.required &&
          !oldFields.some((oldField) => oldField.key === newField.key && oldField.required)
      )

      // If new required fields were added, we should mark instances as needing reconfiguration
      // This is handled by the metadata field in Integration instances
      if (newRequiredFields.length > 0) {
        // Update all integration instances to mark them as requiring reconfiguration
        const affectedIntegrations = existing.assignments.flatMap((a) => a.integrations)
        
        for (const integration of affectedIntegrations) {
          await prisma.integration.update({
            where: { id: integration.id },
            data: {
              metadata: {
                ...(integration.metadata as any),
                requiresReconfiguration: true,
                reconfigurationReason: 'Template updated with new required fields',
                updatedAt: new Date().toISOString(),
              },
            },
          })
        }
      }
    }

    // Update template
    const updated = await prisma.integrationTemplate.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.description && { description: data.description }),
        ...(data.configFields && { configSchema: data.configFields as any }),
        ...(data.isPopular !== undefined && { isPopular: data.isPopular }),
        ...(data.documentation !== undefined && { documentation: data.documentation }),
      },
    })

    return updated
  }

  /**
   * Get a single template by ID with full details including usage stats
   */
  static async getTemplate(id: string) {
    const template = await prisma.integrationTemplate.findUnique({
      where: { id },
      include: {
        assignments: {
          include: {
            tenant: {
              select: {
                id: true,
                name: true,
                type: true,
              },
            },
            integrations: {
              select: {
                id: true,
                status: true,
              },
            },
          },
        },
        _count: {
          select: {
            assignments: true,
          },
        },
      },
    })

    if (!template) {
      throw new Error('Integration template not found')
    }

    // Get usage stats
    const usageStats = await this.getTemplateUsageStats(id)

    // Map tenant type to organizationType for frontend compatibility
    const mappedTemplate = {
      ...template,
      usageStats,
      assignments: template.assignments.map(assignment => ({
        ...assignment,
        tenant: {
          ...assignment.tenant,
          organizationType: assignment.tenant.type,
        },
      })),
    }

    return mappedTemplate
  }

  /**
   * List templates with pagination and filtering
   */
  static async listTemplates(filters: TemplateFilters = {}) {
    const page = filters.page || 1
    const pageSize = filters.pageSize || 20
    const skip = (page - 1) * pageSize

    const where: Prisma.IntegrationTemplateWhereInput = {}

    // Search filter
    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { provider: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
      ]
    }

    // Category filter
    if (filters.category) {
      where.category = filters.category
    }

    // Deprecated filter
    if (filters.isDeprecated !== undefined) {
      where.isDeprecated = filters.isDeprecated
    }

    // Popular filter
    if (filters.isPopular !== undefined) {
      where.isPopular = filters.isPopular
    }

    const [templates, total] = await Promise.all([
      prisma.integrationTemplate.findMany({
        where,
        skip,
        take: pageSize,
        include: {
          _count: {
            select: {
              assignments: true,
            },
          },
        },
        orderBy: [
          { isPopular: 'desc' },
          { createdAt: 'desc' },
        ],
      }),
      prisma.integrationTemplate.count({ where }),
    ])

    return {
      templates,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    }
  }

  /**
   * Delete template (soft delete via deprecation)
   */
  static async deleteTemplate(id: string, reason: string, deprecatedBy: string) {
    const template = await prisma.integrationTemplate.findUnique({
      where: { id },
      include: {
        assignments: {
          include: {
            integrations: {
              where: {
                status: 'active',
              },
            },
          },
        },
      },
    })

    if (!template) {
      throw new Error('Integration template not found')
    }

    // Check for active instances
    const activeInstances = template.assignments.flatMap((a) => a.integrations).length
    if (activeInstances > 0) {
      throw new Error(
        `Cannot delete template with ${activeInstances} active instances. Please deprecate instead.`
      )
    }

    // Soft delete by marking as deprecated
    const deprecated = await prisma.integrationTemplate.update({
      where: { id },
      data: {
        isDeprecated: true,
        deprecatedAt: new Date(),
        deprecationReason: reason,
      },
    })

    return deprecated
  }

  /**
   * Deprecate a template
   * Prevents new assignments but maintains existing instances
   */
  static async deprecateTemplate(id: string, data: DeprecationData) {
    const template = await prisma.integrationTemplate.findUnique({
      where: { id },
    })

    if (!template) {
      throw new Error('Integration template not found')
    }

    if (template.isDeprecated) {
      throw new Error('Template is already deprecated')
    }

    const deprecated = await prisma.integrationTemplate.update({
      where: { id },
      data: {
        isDeprecated: true,
        deprecatedAt: data.deprecatedAt,
        deprecationReason: data.deprecationReason,
        recommendedAlternative: data.recommendedAlternative,
        endOfLifeDate: data.endOfLifeDate,
      },
    })

    return deprecated
  }

  /**
   * Validate template configuration against a config object
   */
  static validateTemplateConfig(
    template: { configSchema: any },
    config: Record<string, any>
  ): ValidationResult {
    const errors: Array<{ field: string; message: string }> = []
    const configFields = template.configSchema as ConfigFieldDefinition[]

    // Check required fields
    for (const field of configFields) {
      if (field.required && !config[field.key]) {
        errors.push({
          field: field.key,
          message: `${field.label} is required`,
        })
      }

      // Validate field type if value is provided
      if (config[field.key] !== undefined && config[field.key] !== null) {
        const value = config[field.key]

        switch (field.type) {
          case 'number':
            if (typeof value !== 'number' && isNaN(Number(value))) {
              errors.push({
                field: field.key,
                message: `${field.label} must be a number`,
              })
            }
            // Check min/max validation
            if (field.validation) {
              const numValue = Number(value)
              if (field.validation.min !== undefined && numValue < field.validation.min) {
                errors.push({
                  field: field.key,
                  message: `${field.label} must be at least ${field.validation.min}`,
                })
              }
              if (field.validation.max !== undefined && numValue > field.validation.max) {
                errors.push({
                  field: field.key,
                  message: `${field.label} must be at most ${field.validation.max}`,
                })
              }
            }
            break

          case 'url':
            try {
              new URL(value)
            } catch {
              errors.push({
                field: field.key,
                message: `${field.label} must be a valid URL`,
              })
            }
            break

          case 'select':
            if (field.options && !field.options.some((opt) => opt.value === value)) {
              errors.push({
                field: field.key,
                message: `${field.label} must be one of the allowed options`,
              })
            }
            break

          case 'text':
          case 'password':
            if (typeof value !== 'string') {
              errors.push({
                field: field.key,
                message: `${field.label} must be a string`,
              })
            }
            // Check pattern validation
            if (field.validation?.pattern && typeof value === 'string') {
              const regex = new RegExp(field.validation.pattern)
              if (!regex.test(value)) {
                errors.push({
                  field: field.key,
                  message: `${field.label} format is invalid`,
                })
              }
            }
            break
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    }
  }

  /**
   * Get template usage statistics
   */
  static async getTemplateUsageStats(templateId: string): Promise<TemplateUsageStats> {
    const template = await prisma.integrationTemplate.findUnique({
      where: { id: templateId },
      include: {
        assignments: {
          include: {
            integrations: true,
            tenant: {
              select: {
                id: true,
              },
            },
          },
        },
      },
    })

    if (!template) {
      throw new Error('Integration template not found')
    }

    const allIntegrations = template.assignments.flatMap((a) => a.integrations)
    const uniqueTenants = new Set(template.assignments.map((a) => a.tenantId))

    return {
      templateId: template.id,
      template: {
        name: template.name,
        provider: template.provider,
        category: template.category,
      },
      totalAssignments: template.assignments.length,
      activeInstances: allIntegrations.filter((i) => i.status === 'active').length,
      inactiveInstances: allIntegrations.filter((i) => i.status === 'inactive').length,
      errorInstances: allIntegrations.filter((i) => i.status === 'error').length,
      tenantCount: uniqueTenants.size,
    }
  }

  /**
   * Validate config field definitions
   */
  private static validateConfigFields(fields: ConfigFieldDefinition[]): ValidationResult {
    const errors: Array<{ field: string; message: string }> = []

    for (const field of fields) {
      // Check required properties
      if (!field.key) {
        errors.push({ field: 'key', message: 'Field key is required' })
      }
      if (!field.label) {
        errors.push({ field: field.key || 'unknown', message: 'Field label is required' })
      }
      if (!field.type) {
        errors.push({ field: field.key || 'unknown', message: 'Field type is required' })
      }

      // Validate select fields have options
      if (field.type === 'select') {
        if (!field.options || field.options.length === 0) {
          errors.push({
            field: field.key,
            message: 'Select fields must have at least one option',
          })
        } else {
          // Validate each option has label and value
          for (const option of field.options) {
            if (!option.label || !option.value) {
              errors.push({
                field: field.key,
                message: 'Select options must have both label and value',
              })
            }
          }
        }
      }

      // Validate field type is valid
      const validTypes = ['text', 'password', 'number', 'select', 'url']
      if (field.type && !validTypes.includes(field.type)) {
        errors.push({
          field: field.key,
          message: `Invalid field type: ${field.type}. Must be one of: ${validTypes.join(', ')}`,
        })
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    }
  }
}
