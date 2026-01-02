import { managementDb } from '@healthai/database'
import { AuditService } from './audit-service'

export interface GlobalWhatsAppTemplateData {
    name: string
    category: string
    language: string
    defaultHeader?: string
    defaultBody: string
    defaultFooter?: string
    variables: string[]
    description?: string
    isRecommended?: boolean
    buttonType?: string
    buttons?: any
    useRichFormatting?: boolean
}

export interface GlobalWhatsAppTemplateFilters {
    category?: string
    language?: string
    isRecommended?: boolean
    search?: string
}

export class GlobalWhatsAppTemplateService {
    /**
     * List all global WhatsApp templates with optional filtering
     */
    static async listTemplates(filters?: GlobalWhatsAppTemplateFilters) {
        const where: any = {}

        if (filters?.category) {
            where.category = filters.category
        }

        if (filters?.language) {
            where.language = filters.language
        }

        if (filters?.isRecommended !== undefined) {
            where.isRecommended = filters.isRecommended
        }

        if (filters?.search) {
            where.OR = [
                { name: { contains: filters.search, mode: 'insensitive' } },
                { description: { contains: filters.search, mode: 'insensitive' } }
            ]
        }

        return managementDb.globalWhatsAppTemplate.findMany({
            where,
            orderBy: [
                { isRecommended: 'desc' },
                { category: 'asc' },
                { name: 'asc' }
            ]
        })
    }

    /**
     * Get a single global WhatsApp template by ID
     */
    static async getTemplate(id: string) {
        const template = await managementDb.globalWhatsAppTemplate.findUnique({
            where: { id }
        })

        if (!template) {
            throw new Error(`Global WhatsApp template not found: ${id}`)
        }

        return template
    }

    /**
     * Create a new global WhatsApp template
     */
    static async createTemplate(data: GlobalWhatsAppTemplateData, performedBy: string) {
        const template = await managementDb.globalWhatsAppTemplate.create({
            data: {
                name: data.name,
                category: data.category,
                language: data.language,
                defaultHeader: data.defaultHeader,
                defaultBody: data.defaultBody,
                defaultFooter: data.defaultFooter,
                defaultButtons: null, // Reserved for future use
                buttonType: data.buttonType,
                buttons: data.buttons,
                useRichFormatting: data.useRichFormatting !== undefined ? data.useRichFormatting : true,
                variables: data.variables,
                description: data.description,
                isRecommended: data.isRecommended || false
            }
        })

        // Audit log
        await AuditService.logSuperAdminAction(
            performedBy,
            'create',
            'global_whatsapp_template',
            template.id,
            {
                afterState: {
                    name: template.name,
                    category: template.category
                }
            }
        )

        return template
    }

    /**
     * Update an existing global WhatsApp template
     */
    static async updateTemplate(
        id: string,
        data: Partial<GlobalWhatsAppTemplateData>,
        performedBy: string
    ) {
        const existing = await this.getTemplate(id)

        const updated = await managementDb.globalWhatsAppTemplate.update({
            where: { id },
            data: {
                name: data.name,
                category: data.category,
                language: data.language,
                defaultHeader: data.defaultHeader,
                defaultBody: data.defaultBody,
                defaultFooter: data.defaultFooter,
                buttonType: data.buttonType,
                buttons: data.buttons,
                useRichFormatting: data.useRichFormatting,
                variables: data.variables,
                description: data.description,
                isRecommended: data.isRecommended
            }
        })

        // Audit log
        await AuditService.logSuperAdminAction(
            performedBy,
            'update',
            'global_whatsapp_template',
            id,
            {
                beforeState: {
                    name: existing.name,
                    category: existing.category
                },
                afterState: {
                    name: updated.name,
                    category: updated.category
                }
            }
        )

        return updated
    }

    /**
     * Delete a global WhatsApp template
     */
    static async deleteTemplate(id: string, performedBy: string) {
        const template = await this.getTemplate(id)

        await managementDb.globalWhatsAppTemplate.delete({
            where: { id }
        })

        // Audit log
        await AuditService.logSuperAdminAction(
            performedBy,
            'delete',
            'global_whatsapp_template',
            id,
            {
                beforeState: {
                    name: template.name,
                    category: template.category
                }
            }
        )

        return template
    }

    /**
     * Get templates by category
     */
    static async getTemplatesByCategory(category: string) {
        return managementDb.globalWhatsAppTemplate.findMany({
            where: { category },
            orderBy: [
                { isRecommended: 'desc' },
                { name: 'asc' }
            ]
        })
    }

    /**
     * Get all recommended templates
     */
    static async getRecommendedTemplates() {
        return managementDb.globalWhatsAppTemplate.findMany({
            where: { isRecommended: true },
            orderBy: [
                { category: 'asc' },
                { name: 'asc' }
            ]
        })
    }
}
