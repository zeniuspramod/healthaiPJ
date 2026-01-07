import { getDiagnosticTenantContext } from '@healthai/database'
import { getManagementClient } from '../infrastructure/shared-database-client'

export class WhatsAppTemplateService {
    /**
     * Provision default templates for new tenant
     */
    static async provisionDefaultTemplates(tenantId: string) {
        const managementDb = getManagementClient()
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Get recommended global templates (WHATSAPP type)
        const globalTemplates = await managementDb.communicationTemplate.findMany({
            where: {
                type: 'WHATSAPP',
                isRecommended: true
            }
        })

        console.log(`[TemplateService] Provisioning ${globalTemplates.length} templates for tenant ${tenantId}`)

        // Create tenant-specific copies
        for (const global of globalTemplates) {
            // Extract buttons from metadata if present
            const metadata = global.metadata as Record<string, any> | null
            const buttons = metadata?.buttons || []
            const buttonType = metadata?.buttonType || null

            await db.whatsAppTemplate.create({
                data: {
                    tenantId,
                    name: global.name,
                    category: global.category,
                    language: global.language,
                    header: global.header,
                    body: global.content, // Map content to body
                    footer: global.footer,
                    buttons: buttons,
                    buttonType: buttonType,

                    // Phase 1 fields defaults (CommunicationTemplate doesn't have useRichFormatting yet, assume true)
                    useRichFormatting: true,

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

        const global = await managementDb.communicationTemplate.findUnique({
            where: { id: globalTemplateId }
        })

        if (!global) throw new Error('Global template not found')

        // Extract buttons from metadata if present
        const metadata = global.metadata as Record<string, any> | null
        const buttons = metadata?.buttons || []

        return db.whatsAppTemplate.create({
            data: {
                tenantId,
                name: global.name,
                category: global.category,
                language: global.language,
                header: global.header,
                body: global.content,
                footer: global.footer,
                buttons: buttons,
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

        const templates = await managementDb.communicationTemplate.findMany({
            where: {
                type: 'WHATSAPP',
                isShared: true // Only show shared templates
            },
            orderBy: [
                { isRecommended: 'desc' },
                { createdAt: 'desc' }
            ]
        })

        // Map to backward-compatible format for UI
        return templates.map(t => ({
            ...t,
            defaultBody: t.content,
            defaultHeader: t.header,
            defaultFooter: t.footer,
            defaultButtons: (t.metadata as Record<string, any>)?.buttons || []
        }))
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
