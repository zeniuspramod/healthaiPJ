import { getDiagnosticTenantContext } from '@healthai/database'
import { getManagementClient } from '../infrastructure/shared-database-client'

export class WhatsAppTemplateService {
    /**
     * Provision default templates for new tenant
     */
    static async provisionDefaultTemplates(tenantId: string) {
        const managementDb = getManagementClient()
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Get recommended global templates
        const globalTemplates = await managementDb.globalWhatsAppTemplate.findMany({
            where: { isRecommended: true }
        })

        console.log(`[TemplateService] Provisioning ${globalTemplates.length} templates for tenant ${tenantId}`)

        // Create tenant-specific copies
        for (const global of globalTemplates) {
            await db.whatsAppTemplate.create({
                data: {
                    tenantId,
                    name: global.name,
                    category: global.category,
                    language: global.language,
                    header: global.defaultHeader,
                    body: global.defaultBody,
                    footer: global.defaultFooter,
                    buttons: global.defaultButtons,
                    buttonType: global.buttonType,
                    // Handle dynamic typing for JSON fields if needed, or rely on Prisma types
                    // buttons is already in data above, but we need the specific buttonType and structured buttons
                    // Note: 'buttons' field in diagnostic schema is JSON, same as defaultButtons in global

                    // Copy Phase 1 fields
                    useRichFormatting: global.useRichFormatting,

                    // Specific fields mapping if names differ - diagnostic has 'buttons' (Json) and 'buttonType' (String?)
                    // global has 'buttons' (Json) and 'buttonType' (String?) matched

                    // Explicit mapping to be safe
                    // buttonType: global.buttonType, // Already added

                    variables: global.variables,
                    globalTemplateId: global.id,
                    isCustom: false,
                    isActive: true
                }
            })
        }

        return globalTemplates.length
    }

    /**
     * Create custom template
     */
    static async createTemplate(tenantId: string, data: {
        name: string
        category: string
        language?: string
        header?: string
        body: string
        footer?: string
        footer?: string
        buttonType?: string
        buttons?: any
        useRichFormatting?: boolean
        variables?: string[]
        includeClinicName?: boolean
        includeLocation?: boolean
        customSignature?: string
    }) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.whatsAppTemplate.create({
            data: {
                tenantId,
                ...data,
                isCustom: true,
                isActive: true,
                waStatus: 'pending' // Needs WhatsApp approval
            }
        })
    }

    /**
     * Update template
     */
    static async updateTemplate(tenantId: string, templateId: string, data: any) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // If content changed, mark as pending approval
        if (data.body || data.header || data.footer) {
            data.waStatus = 'pending'
        }

        return db.whatsAppTemplate.update({
            where: { id: templateId },
            data
        })
    }

    /**
     * Get template by ID
     */
    static async getTemplate(tenantId: string, templateId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.whatsAppTemplate.findUnique({
            where: { id: templateId }
        })
    }

    /**
     * List templates
     */
    static async listTemplates(tenantId: string, filters?: {
        category?: string
        isActive?: boolean
    }) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.whatsAppTemplate.findMany({
            where: {
                tenantId,
                category: filters?.category,
                isActive: filters?.isActive
            },
            orderBy: { createdAt: 'desc' }
        })
    }

    /**
     * Import global template
     */
    static async importGlobalTemplate(tenantId: string, globalTemplateId: string) {
        const managementDb = getManagementClient()
        const { db } = await getDiagnosticTenantContext(tenantId)

        const global = await managementDb.globalWhatsAppTemplate.findUnique({
            where: { id: globalTemplateId }
        })

        if (!global) throw new Error('Global template not found')

        return db.whatsAppTemplate.create({
            data: {
                tenantId,
                name: global.name,
                category: global.category,
                language: global.language,
                header: global.defaultHeader,
                body: global.defaultBody,
                footer: global.defaultFooter,
                buttons: global.defaultButtons,
                variables: global.variables,
                globalTemplateId: global.id,
                isCustom: false,
                isActive: true
            }
        })
    }

    /**
     * Browse available global templates
     */
    static async browseGlobalTemplates() {
        const managementDb = getManagementClient()

        return managementDb.globalWhatsAppTemplate.findMany({
            orderBy: [
                { isRecommended: 'desc' },
                { createdAt: 'desc' }
            ]
        })
    }

    /**
     * Render template with variables
     */
    static renderTemplate(template: any, variables: Record<string, string>): string {
        let content = template.body

        // Replace variables
        for (const [key, value] of Object.entries(variables)) {
            const regex = new RegExp(`{${key}}`, 'g')
            content = content.replace(regex, value)
        }

        // Add clinic branding
        if (template.includeClinicName && variables.clinic_name) {
            content = `${variables.clinic_name}\n\n${content}`
        }

        // Add footer
        if (template.footer) {
            content = `${content}\n\n${template.footer}`
        }

        // Add custom signature
        if (template.customSignature) {
            content = `${content}\n\n${template.customSignature}`
        }

        return content
    }

    /**
     * Delete template
     */
    static async deleteTemplate(tenantId: string, templateId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.whatsAppTemplate.delete({
            where: { id: templateId }
        })
    }
}
