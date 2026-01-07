import { ManagementClient, ManagementTypes } from '@healthai/database'
import { getManagementClient } from '../infrastructure/shared-database-client'

export type CreateCommunicationTemplateInput = {
    name: string
    type: 'EMAIL' | 'SMS' | 'WHATSAPP' | 'VOICE'
    category: string
    language?: string
    subject?: string
    content: string
    header?: string
    footer?: string
    metadata?: Record<string, any>
    variables?: string[]
    description?: string
    isSystem?: boolean
    isShared?: boolean
    isRecommended?: boolean
    createdBy: string
}

export type UpdateCommunicationTemplateInput = Partial<CreateCommunicationTemplateInput> & {
    id: string
}

export class CommunicationTemplateService {

    /**
     * Create a new communication template
     */
    static async createTemplate(input: CreateCommunicationTemplateInput) {
        const managementClient = getManagementClient()

        // Extract variables from content if not provided
        const variables = input.variables || this.extractVariables(input.content)

        return await managementClient.communicationTemplate.create({
            data: {
                name: input.name,
                type: input.type,
                category: input.category,
                language: input.language || 'en',
                subject: input.subject,
                content: input.content,
                header: input.header,
                footer: input.footer,
                metadata: input.metadata || {},
                variables: variables,
                description: input.description,
                isSystem: input.isSystem || false,
                isShared: input.isShared || false,
                isRecommended: input.isRecommended || false
            }
        })
    }

    /**
     * Update an existing template
     */
    static async updateTemplate(input: UpdateCommunicationTemplateInput) {
        const managementClient = getManagementClient()

        const data: any = { ...input }
        delete data.id
        delete data.createdBy

        if (data.content && !data.variables) {
            data.variables = this.extractVariables(data.content)
        }

        return await managementClient.communicationTemplate.update({
            where: { id: input.id },
            data: data
        })
    }

    /**
     * Delete a template
     */
    static async deleteTemplate(id: string) {
        const managementClient = getManagementClient()
        return await managementClient.communicationTemplate.delete({
            where: { id }
        })
    }

    /**
     * Get a template by ID
     */
    static async getTemplate(id: string) {
        const managementClient = getManagementClient()
        return await managementClient.communicationTemplate.findUnique({
            where: { id }
        })
    }

    /**
     * List templates with filters and pagination
     */
    static async listTemplates(filters: {
        type?: 'EMAIL' | 'SMS' | 'WHATSAPP' | 'VOICE'
        category?: string
        language?: string
        isSystem?: boolean
        isShared?: boolean
        search?: string
        page?: number
        pageSize?: number
    }) {
        const managementClient = getManagementClient()

        const where: any = {}

        if (filters.type) where.type = filters.type
        if (filters.category) where.category = filters.category
        if (filters.language) where.language = filters.language
        if (filters.isSystem !== undefined) where.isSystem = filters.isSystem
        if (filters.isShared !== undefined) where.isShared = filters.isShared

        if (filters.search) {
            where.OR = [
                { name: { contains: filters.search, mode: 'insensitive' } },
                { description: { contains: filters.search, mode: 'insensitive' } },
                { content: { contains: filters.search, mode: 'insensitive' } }
            ]
        }

        const page = filters.page || 1
        const pageSize = filters.pageSize || 10
        const skip = (page - 1) * pageSize

        const [templates, total] = await Promise.all([
            managementClient.communicationTemplate.findMany({
                where,
                orderBy: { createdAt: 'desc' },
                skip,
                take: pageSize
            }),
            managementClient.communicationTemplate.count({ where })
        ])

        return { templates, total, page, pageSize, totalPages: Math.ceil(total / pageSize) }
    }

    /**
     * Extract {{variable}} pattern from text
     */
    private static extractVariables(text: string): string[] {
        const regex = /\{\{([^}]+)\}\}/g
        const matches = new Set<string>()
        let match

        while ((match = regex.exec(text)) !== null) {
            matches.add(match[1].trim())
        }

        return Array.from(matches)
    }
}
