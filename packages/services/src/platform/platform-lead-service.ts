import { getManagementClient } from '../infrastructure/shared-database-client'

export class PlatformLeadService {
    /**
     * Create platform lead
     */
    static async createLead(data: {
        organizationName: string
        contactName: string
        email: string
        phone: string
        type: string
        city?: string
        state?: string
        country?: string
        source: string
        sourceDetails?: any
        interestedPlan?: string
        estimatedBudget?: string
        timeline?: string
        notes?: string
    }) {
        const db = getManagementClient()

        // Calculate initial lead score
        const score = this.calculateLeadScore(data)

        return db.platformLead.create({
            data: {
                ...data,
                status: 'new',
                score
            }
        })
    }

    /**
     * Update lead
     */
    static async updateLead(leadId: string, data: any) {
        const db = getManagementClient()

        // Recalculate score if relevant fields changed
        if (data.interestedPlan || data.estimatedBudget || data.timeline) {
            const lead = await db.platformLead.findUnique({ where: { id: leadId } })
            if (lead) {
                data.score = this.calculateLeadScore({ ...lead, ...data })
            }
        }

        return db.platformLead.update({
            where: { id: leadId },
            data
        })
    }

    /**
     * Get lead by ID
     */
    static async getLead(leadId: string) {
        const db = getManagementClient()

        return db.platformLead.findUnique({
            where: { id: leadId },
            include: {
                activities: {
                    orderBy: { createdAt: 'desc' },
                    take: 20
                }
            }
        })
    }

    /**
     * List leads
     */
    static async listLeads(filters?: {
        status?: string
        source?: string
        assignedTo?: string
        minScore?: number
    }) {
        const db = getManagementClient()

        const where: any = {}

        if (filters?.status) where.status = filters.status
        if (filters?.source) where.source = filters.source
        if (filters?.assignedTo) where.assignedTo = filters.assignedTo
        if (filters?.minScore) where.score = { gte: filters.minScore }

        return db.platformLead.findMany({
            where,
            orderBy: [
                { score: 'desc' },
                { createdAt: 'desc' }
            ],
            include: {
                activities: {
                    take: 3,
                    orderBy: { createdAt: 'desc' }
                }
            }
        })
    }

    /**
     * Assign lead to super admin
     */
    static async assignLead(leadId: string, assignedTo: string) {
        const db = getManagementClient()

        return db.platformLead.update({
            where: { id: leadId },
            data: {
                assignedTo,
                assignedAt: new Date()
            }
        })
    }

    /**
     * Add activity to lead
     */
    static async addActivity(leadId: string, data: {
        type: string
        outcome?: string
        notes?: string
        performedBy: string
    }) {
        const db = getManagementClient()

        const activity = await db.platformLeadActivity.create({
            data: {
                leadId,
                ...data
            }
        })

        // Update lead's last contacted date
        await db.platformLead.update({
            where: { id: leadId },
            data: {
                lastContactedAt: new Date()
            }
        })

        return activity
    }

    /**
     * Convert lead to tenant
     */
    static async convertToTenant(leadId: string, tenantId: string) {
        const db = getManagementClient()

        return db.platformLead.update({
            where: { id: leadId },
            data: {
                status: 'converted',
                convertedToTenant: true,
                tenantId,
                convertedAt: new Date()
            }
        })
    }

    /**
     * Mark lead as lost
     */
    static async markAsLost(leadId: string, reason?: string) {
        const db = getManagementClient()

        return db.platformLead.update({
            where: { id: leadId },
            data: {
                status: 'lost',
                notes: reason
            }
        })
    }

    /**
     * Calculate lead score (0-100)
     */
    private static calculateLeadScore(data: any): number {
        let score = 0

        // Organization type scoring
        if (data.type === 'hospital') score += 30
        else if (data.type === 'diagnostic_center') score += 25
        else if (data.type === 'clinic') score += 20

        // Budget scoring
        if (data.estimatedBudget) {
            if (data.estimatedBudget.includes('50000+')) score += 25
            else if (data.estimatedBudget.includes('25000-50000')) score += 20
            else if (data.estimatedBudget.includes('10000-25000')) score += 15
            else score += 10
        }

        // Timeline scoring
        if (data.timeline === 'immediate') score += 25
        else if (data.timeline === '1_month') score += 20
        else if (data.timeline === '3_months') score += 15
        else if (data.timeline === '6_months') score += 10

        // Plan interest scoring
        if (data.interestedPlan) {
            if (data.interestedPlan.includes('enterprise')) score += 20
            else if (data.interestedPlan.includes('professional')) score += 15
            else score += 10
        }

        return Math.min(score, 100)
    }

    /**
     * Get lead statistics
     */
    static async getLeadStats() {
        const db = getManagementClient()

        const [total, newLeads, contacted, demoScheduled, trial, converted, lost] = await Promise.all([
            db.platformLead.count(),
            db.platformLead.count({ where: { status: 'new' } }),
            db.platformLead.count({ where: { status: 'contacted' } }),
            db.platformLead.count({ where: { status: 'demo_scheduled' } }),
            db.platformLead.count({ where: { status: 'trial' } }),
            db.platformLead.count({ where: { status: 'converted' } }),
            db.platformLead.count({ where: { status: 'lost' } })
        ])

        const conversionRate = total > 0 ? ((converted / total) * 100).toFixed(2) + '%' : '0%'

        return {
            total,
            byStatus: {
                new: newLeads,
                contacted,
                demoScheduled,
                trial,
                converted,
                lost
            },
            conversionRate
        }
    }

    /**
     * Create import batch
     */
    static async createImportBatch(data: {
        fileName: string
        totalRows: number
        importedBy: string
    }) {
        const db = getManagementClient()

        return db.leadImportBatch.create({
            data
        })
    }

    /**
     * Update import batch stats
     */
    static async updateImportBatch(batchId: string, data: {
        successCount?: number
        errorCount?: number
        duplicateCount?: number
        errors?: any
    }) {
        const db = getManagementClient()

        return db.leadImportBatch.update({
            where: { id: batchId },
            data
        })
    }

    /**
     * Get import batch
     */
    static async getImportBatch(batchId: string) {
        const db = getManagementClient()

        return db.leadImportBatch.findUnique({
            where: { id: batchId }
        })
    }

    /**
     * Bulk create leads
     */
    static async bulkCreateLeads(leads: Array<{
        organizationName: string
        contactName: string
        email: string
        phone: string
        type: string
        city?: string
        state?: string
        country?: string
        source: string
        sourceDetails?: any
        interestedPlan?: string
        estimatedBudget?: string
        timeline?: string
        notes?: string
        importBatchId?: string
        importedAt?: Date
        importedBy?: string
    }>) {
        const db = getManagementClient()

        // Calculate scores for all leads
        const leadsWithScores = leads.map(lead => ({
            ...lead,
            status: 'new',
            score: this.calculateLeadScore(lead)
        }))

        return db.platformLead.createMany({
            data: leadsWithScores,
            skipDuplicates: true
        })
    }

    /**
     * Check for duplicate leads
     */
    static async checkDuplicates(leads: Array<{ email: string; phone: string }>) {
        const db = getManagementClient()

        const emails = leads.map(l => l.email).filter(Boolean)
        const phones = leads.map(l => l.phone).filter(Boolean)

        const existing = await db.platformLead.findMany({
            where: {
                OR: [
                    { email: { in: emails } },
                    { phone: { in: phones } }
                ]
            },
            select: {
                email: true,
                phone: true
            }
        })

        return existing
    }
}
