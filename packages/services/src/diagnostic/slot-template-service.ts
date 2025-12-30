import { getDiagnosticTenantContext } from '@healthai/database'

export interface SlotTemplateData {
    name: string
    description?: string
    serviceType: string
    duration: number // minutes
    bufferTime?: number // minutes
    maxBookings?: number
    timeRanges: Array<{
        startTime: string
        endTime: string
    }>
    daysOfWeek: number[] // [1,2,3,4,5] for Mon-Fri
    autoGenerate?: boolean
    generateDaysAhead?: number
    isActive?: boolean
    isDefault?: boolean
}

export interface TemplateFilters {
    serviceType?: string
    isActive?: boolean
    isDefault?: boolean
}

export interface DateRange {
    start: Date
    end: Date
}

export class SlotTemplateService {
    /**
     * Create a slot template
     */
    static async createTemplate(tenantId: string, data: SlotTemplateData) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // If this is set as default, unset other defaults for this service type
        if (data.isDefault) {
            await db.slotTemplate.updateMany({
                where: {
                    tenantId,
                    serviceType: data.serviceType,
                    isDefault: true
                },
                data: { isDefault: false }
            })
        }

        const template = await db.slotTemplate.create({
            data: {
                tenantId,
                name: data.name,
                description: data.description,
                serviceType: data.serviceType,
                duration: data.duration,
                bufferTime: data.bufferTime ?? 0,
                maxBookings: data.maxBookings ?? 1,
                timeRanges: data.timeRanges,
                daysOfWeek: data.daysOfWeek,
                autoGenerate: data.autoGenerate ?? false,
                generateDaysAhead: data.generateDaysAhead ?? 30,
                isActive: data.isActive ?? true,
                isDefault: data.isDefault ?? false
            }
        })

        return template
    }

    /**
     * Update a slot template
     */
    static async updateTemplate(
        tenantId: string,
        templateId: string,
        data: Partial<SlotTemplateData>
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // If setting as default, unset other defaults
        if (data.isDefault) {
            const template = await db.slotTemplate.findUnique({
                where: { id: templateId },
                select: { serviceType: true }
            })

            if (template) {
                await db.slotTemplate.updateMany({
                    where: {
                        tenantId,
                        serviceType: template.serviceType,
                        isDefault: true,
                        id: { not: templateId }
                    },
                    data: { isDefault: false }
                })
            }
        }

        const updated = await db.slotTemplate.update({
            where: { id: templateId },
            data: {
                name: data.name,
                description: data.description,
                serviceType: data.serviceType,
                duration: data.duration,
                bufferTime: data.bufferTime,
                maxBookings: data.maxBookings,
                timeRanges: data.timeRanges,
                daysOfWeek: data.daysOfWeek,
                autoGenerate: data.autoGenerate,
                generateDaysAhead: data.generateDaysAhead,
                isActive: data.isActive,
                isDefault: data.isDefault
            }
        })

        return updated
    }

    /**
     * Delete a slot template
     */
    static async deleteTemplate(tenantId: string, templateId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Check if template has generated slots
        const slotsCount = await db.appointmentSlot.count({
            where: {
                templateId,
                generatedFrom: 'template'
            }
        })

        if (slotsCount > 0) {
            throw new Error(
                `Cannot delete template with ${slotsCount} generated slots. Please delete or reassign slots first.`
            )
        }

        await db.slotTemplate.delete({
            where: { id: templateId }
        })

        return { success: true }
    }

    /**
     * Get templates
     */
    static async getTemplates(tenantId: string, filters?: TemplateFilters) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const where: any = { tenantId }

        if (filters?.serviceType) {
            where.serviceType = filters.serviceType
        }
        if (filters?.isActive !== undefined) {
            where.isActive = filters.isActive
        }
        if (filters?.isDefault !== undefined) {
            where.isDefault = filters.isDefault
        }

        const templates = await db.slotTemplate.findMany({
            where,
            orderBy: [
                { isDefault: 'desc' },
                { serviceType: 'asc' },
                { name: 'asc' }
            ]
        })

        return templates
    }

    /**
     * Get default template for a service type
     */
    static async getDefaultTemplate(tenantId: string, serviceType: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const template = await db.slotTemplate.findFirst({
            where: {
                tenantId,
                serviceType,
                isDefault: true,
                isActive: true
            }
        })

        return template
    }

    /**
     * Apply template to generate slots (placeholder - actual generation in SlotGenerationService)
     */
    static async applyTemplate(
        tenantId: string,
        templateId: string,
        dateRange: DateRange
    ) {
        // This method will be implemented in SlotGenerationService
        // Keeping it here for interface completeness
        throw new Error('Use SlotGenerationService.generateSlotsFromTemplate instead')
    }
}
