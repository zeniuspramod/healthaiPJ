import { ApplicationClient, ManagementClient, ApplicationTypes } from '@healthai/database'
import { getApplicationClient, getManagementClient } from '../infrastructure/shared-database-client'
import { TenantConfigService } from '../platform/tenant-config-service'
import { encryptConfig } from './encryption'
import {
    createDailyProvider,
    createResendProvider,
    createSendGridProvider,
    createOpenAIProvider,
    createAnthropicProvider,
    createGeminiProvider,
    createTelegramProvider,
    createTwilioProvider,
    createWhatsAppProvider
} from '@healthai/integrations'
import { IntegrationInheritanceService } from './integration-inheritance-service'
import type {
    IntegrationConfig,
    TestConnectionResult,
    HealthCheckResult,
    DailyConfig,
    ResendConfig,
    SendGridConfig,
    OpenAIConfig,
    AnthropicConfig,
    GeminiConfig,
    TelegramConfig,
    TwilioConfig,
    WhatsAppConfig
} from '@healthai/integrations'

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface AvailableIntegration {
    assignment: any // IntegrationAssignment with template
    template: any // IntegrationTemplate
    isConfigured: boolean
    existingInstance?: ApplicationTypes.Integration
    source: 'assigned' | 'inherited'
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
        config: Record<string, any>,
        options?: { dbClient?: any }
    ): Promise<ApplicationTypes.Integration> {
        const managementClient = getManagementClient()
        const applicationClient = options?.dbClient || getApplicationClient()

        // Fetch assignment directly from management DB
        const assignment = await managementClient.integrationAssignment.findUnique({
            where: { id: assignmentId },
            include: { template: true },
        })

        if (!assignment) {
            throw new Error('Integration assignment not found')
        }

        if (assignment.tenantId !== tenantId) {
            throw new Error('Integration assignment does not belong to this tenant')
        }

        if (assignment.revokedAt) {
            throw new Error('Integration assignment has been revoked')
        }

        // Validate configuration against template
        if (assignment.template) {
            const validation = this.validateTemplateConfig(
                assignment.template,
                config
            )

            if (!validation.valid) {
                throw new Error(
                    `Invalid configuration: ${validation.errors.map((e: any) => e.message).join(', ')}`
                )
            }
        }

        // Check if integration already exists
        const existing = await applicationClient.integration.findFirst({
            where: {
                tenantId,
                assignmentId,
                isOverride: false, // Explicitly check for non-override (direct configuration)
            },
        })

        if (existing) {
            throw new Error('Integration is already configured for this assignment')
        }

        // Encrypt the configuration before saving
        const encryptedConfig = encryptConfig(config)

        // Create integration instance
        const integration = await applicationClient.integration.create({
            data: {
                name: `${assignment.template?.name || assignment.template.provider} - ${tenantId}`,
                provider: assignment.template.provider,
                category: assignment.template.category,
                config: encryptedConfig,
                status: 'inactive', // Start as inactive, needs testing
                tenantId,
                assignmentId,
                isPrimary: false,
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
    ): Promise<ApplicationTypes.Integration> {
        const managementClient = getManagementClient()
        const applicationClient = getApplicationClient()

        const integration = await applicationClient.integration.findUnique({
            where: { id: integrationId },
        })

        if (!integration) {
            throw new Error('Integration not found')
        }

        // Validate configuration if template is available
        if (integration.assignmentId) {
            const assignment = await managementClient.integrationAssignment.findUnique({
                where: { id: integration.assignmentId },
                include: { template: true },
            })

            if (assignment?.template) {
                const validation = this.validateTemplateConfig(
                    assignment.template,
                    config
                )

                if (!validation.valid) {
                    throw new Error(
                        `Invalid configuration: ${validation.errors.map((e) => e.message).join(', ')}`
                    )
                }
            }
        }

        // Encrypt the configuration before saving
        const encryptedConfig = encryptConfig(config)

        // Update integration
        const updated = await applicationClient.integration.update({
            where: { id: integrationId },
            data: {
                config: encryptedConfig,
                status: 'inactive', // Reset to inactive, needs re-testing
            },
        })

        return updated
    }

    /**
     * Test an integration connection
     */
    static async testIntegration(
        integrationId: string,
        adminId?: string,
        adminType: 'super_admin' | 'tenant_admin' = 'tenant_admin',
        options?: { dbClient?: any }
    ): Promise<TestConnectionResult> {
        const applicationClient = options?.dbClient || getApplicationClient()
        const startTime = Date.now()

        const integration = await applicationClient.integration.findUnique({
            where: { id: integrationId },
        })

        if (!integration) {
            throw new Error('Integration not found')
        }

        try {
            // 1. Get the adapter
            const adapter = this.getAdapter(integration.provider, integration.config as any)

            // 2. Execute test
            const result = await adapter.testConnection()

            const latency = Date.now() - startTime

            // 3. Update status based on result
            await applicationClient.integration.update({
                where: { id: integrationId },
                data: {
                    // If success is false, we mark as error. If true, active.
                    status: result.success ? 'active' : 'error',
                    healthStatus: result.success ? 'healthy' : 'down',
                    lastHealthCheck: new Date(),
                },
            })

            // 4. Log the test
            await applicationClient.integrationLog.create({
                data: {
                    tenantId: integration.tenantId,
                    integrationId: integration.id,
                    provider: integration.provider,
                    category: integration.category,
                    action: 'test_connection',
                    status: result.success ? 'success' : 'failure',
                    duration: latency,
                    errorMessage: result.message,
                },
            })

            return {
                success: result.success,
                latency: result.latency || latency,
                message: result.message,
                timestamp: new Date(),
                details: result.details,
            }
        } catch (error) {
            const sanitizedError = this.sanitizeErrorMessage(
                error instanceof Error ? error.message : 'Unknown error'
            )

            // Update integration status to error
            await applicationClient.integration.update({
                where: { id: integrationId },
                data: {
                    status: 'error',
                    healthStatus: 'down',
                    lastHealthCheck: new Date(),
                },
            })

            // Log the error
            await applicationClient.integrationLog.create({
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

            return {
                success: false,
                message: sanitizedError,
                timestamp: new Date(),
            }
        }
    }

    /**
     * Get adapter instance for a provider
     */
    private static getAdapter(provider: string, config: any): any {
        switch (provider.toLowerCase()) {
            case 'daily':
                return createDailyProvider(config as DailyConfig)
            case 'resend':
                return createResendProvider(config as ResendConfig)
            case 'sendgrid':
                return createSendGridProvider(config as SendGridConfig)
            case 'openai':
                return createOpenAIProvider(config as OpenAIConfig)
            case 'anthropic':
                return createAnthropicProvider(config as AnthropicConfig)
            case 'gemini':
                return createGeminiProvider(config as GeminiConfig)
            case 'telegram':
                return createTelegramProvider(config as TelegramConfig)
            case 'twilio':
                return createTwilioProvider(config as TwilioConfig)
            case 'whatsapp':
                return createWhatsAppProvider(config as WhatsAppConfig)
            default:
                throw new Error(`Provider ${provider} is not supported or adapter is missing`)
        }
    }

    /**
     * Sanitize error messages
     */
    private static sanitizeErrorMessage(errorMessage: string): string {
        const patterns = [
            /[a-zA-Z0-9_-]{20,}/g,
            /Bearer\s+[a-zA-Z0-9_-]+/gi,
            /Basic\s+[a-zA-Z0-9+/=]+/gi,
            /:\/\/[^:]+:([^@]+)@/g,
            /sk_[a-zA-Z0-9_-]+/g,
            /pk_[a-zA-Z0-9_-]+/g,
            /AKIA[0-9A-Z]{16}/g,
            /(api[_-]?key|token|secret|password|auth)[=:]\s*[^\s&]+/gi,
        ]

        let sanitized = errorMessage
        patterns.forEach((pattern) => {
            sanitized = sanitized.replace(pattern, (match) => {
                if (match.includes('=') || match.includes(':')) {
                    const parts = match.split(/[=:]/)
                    return `${parts[0]}=****`
                }
                return '****'
            })
        })

        return sanitized
    }

    /**
     * Get available integrations for a tenant
     */
    /**
     * Get available integrations for a tenant
     * Fetches directly from management database (like licenses)
     * @param tenantId - The tenant ID
     * @param options - Optional configuration including database client
     */
    static async getAvailableIntegrations(
        tenantId: string,
        options?: { dbClient?: ApplicationClient | any }  // Accept any Prisma client (ApplicationClient or DiagnosticClient)
    ): Promise<AvailableIntegration[]> {
        const managementClient = getManagementClient()
        const dbClient = options?.dbClient || getApplicationClient()  // Default to application client for backward compatibility
        const availableIntegrations: AvailableIntegration[] = []

        try {
            // Fetch integration assignments directly from management DB (like licenses)
            const assignments = await managementClient.integrationAssignment.findMany({
                where: {
                    tenantId,
                    revokedAt: null, // Only active assignments
                },
                include: {
                    template: true,
                },
            })

            // Get existing configured integrations from the provided database client
            const existingIntegrations = await dbClient.integration.findMany({
                where: { tenantId }
            })

            // Map to AvailableIntegration format
            for (const assignment of assignments) {
                const existingInstance = existingIntegrations.find(
                    (i: ApplicationTypes.Integration) => i.assignmentId === assignment.id && !i.isOverride
                )

                availableIntegrations.push({
                    assignment: {
                        id: assignment.id,
                        templateId: assignment.templateId,
                        tenantId: assignment.tenantId,
                        assignedBy: assignment.assignedBy,
                        assignedAt: assignment.assignedAt,
                        isShared: assignment.isShared,
                        requestsPerDay: assignment.requestsPerDay,
                        requestsPerMonth: assignment.requestsPerMonth,
                        rateLimit: assignment.rateLimit,
                        enforcementPolicy: assignment.enforcementPolicy,
                        template: assignment.template,
                    } as any,
                    template: assignment.template as any,
                    isConfigured: !!existingInstance,
                    existingInstance: existingInstance || undefined,
                    source: 'assigned'
                })
            }

            return availableIntegrations
        } catch (error) {
            console.error('[IntegrationConfigurationService] Error fetching available integrations:', error)
            // Graceful degradation - return empty array
            return []
        }
    }

    /**
     * Get configured integrations for a tenant
     */
    static async getConfiguredIntegrations(tenantId: string): Promise<ApplicationTypes.Integration[]> {
        const effectiveIntegrations = await IntegrationInheritanceService.getEffectiveIntegrations(
            tenantId
        )

        return effectiveIntegrations.map((ei) => ei.integration as ApplicationTypes.Integration)
    }

    /**
     * Perform health check on an integration
     */
    static async performHealthCheck(integrationId: string): Promise<HealthCheckResult> {
        const applicationClient = getApplicationClient()
        const startTime = Date.now()

        const integration = await applicationClient.integration.findUnique({
            where: { id: integrationId },
        })

        if (!integration) {
            throw new Error('Integration not found')
        }

        try {
            const adapter = this.getAdapter(integration.provider, integration.config as any)
            const result = await adapter.healthCheck()

            // Update integration health status
            await applicationClient.integration.update({
                where: { id: integrationId },
                data: {
                    healthStatus: result.status,
                    lastHealthCheck: result.timestamp,
                },
            })

            return result
        } catch (error) {
            // Update integration health status
            await applicationClient.integration.update({
                where: { id: integrationId },
                data: {
                    healthStatus: 'down',
                    lastHealthCheck: new Date(),
                },
            })

            return {
                status: 'down',
                message: error instanceof Error ? error.message : 'Unknown error',
                timestamp: new Date(),
            }
        }
    }

    /**
     * Get integration logs with filtering
     */
    static async getIntegrationLogs(integrationId: string, filters: LogFilters = {}) {
        const applicationClient = getApplicationClient()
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

        const logs = await applicationClient.integrationLog.findMany({
            where,
            orderBy: {
                createdAt: 'desc',
            },
            take: filters.limit || 100,
        })

        return logs
    }

    /**
     * Get a specific configured integration by provider
     */
    static async getIntegration(tenantId: string, provider: string): Promise<ApplicationTypes.Integration | null> {
        const integrations = await this.getConfiguredIntegrations(tenantId)
        return integrations.find(i => i.provider === provider && i.status === 'active') || null
    }

    /**
     * Get configured integrations by category
     */
    static async getIntegrationsByCategory(tenantId: string, category: string): Promise<ApplicationTypes.Integration[]> {
        const integrations = await this.getConfiguredIntegrations(tenantId)
        return integrations.filter(i => i.category === category && i.status === 'active')
    }

    /**
     * Validate configuration against template schema
     * (Simplified version of IntegrationTemplateService.validateTemplateConfig)
     */
    private static validateTemplateConfig(
        template: { configSchema: any },
        config: Record<string, any>
    ): { valid: boolean; errors: Array<{ field: string; message: string }> } {
        const errors: Array<{ field: string; message: string }> = []

        // Convert configSchema from object to array if needed
        const configFields = Array.isArray(template.configSchema)
            ? template.configSchema
            : Object.entries(template.configSchema).map(([key, field]: [string, any]) => ({
                key,
                ...field,
            }))

        for (const field of configFields) {
            if (field.required && !config[field.key]) {
                errors.push({
                    field: field.key,
                    message: `${field.label} is required`,
                })
            }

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
                        if (field.options && !field.options.some((opt: any) => opt.value === value)) {
                            errors.push({
                                field: field.key,
                                message: `${field.label} must be one of the allowed options`,
                            })
                        }
                        break

                    case 'text':
                    case 'password':
                    case 'email':
                    case 'phone':
                    case 'secret':
                        if (field.validation) {
                            const regex = new RegExp(field.validation)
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
}
