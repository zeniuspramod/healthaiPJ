import { getDiagnosticTenantContext } from '@healthai/database'

export class LeadService {
    /**
     * Create lead
     */
    static async createLead(tenantId: string, data: {
        firstName: string
        lastName: string
        phone: string
        email?: string
        whatsappNumber?: string
        age?: number
        gender?: string
        city?: string
        pincode?: string
        source: string
        sourceDetails?: any
        interestedTests?: string[]
        interestedPackages?: string[]
        preferredDate?: Date
        preferredTime?: string
        budget?: string
        whatsappConsent?: boolean
        smsConsent?: boolean
        emailConsent?: boolean
        notes?: string
    }) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Calculate initial lead score
        const score = this.calculateLeadScore(data)

        return db.lead.create({
            data: {
                tenantId,
                ...data,
                status: 'new',
                score
            }
        })
    }

    /**
     * Update lead
     */
    static async updateLead(tenantId: string, leadId: string, data: any) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Recalculate score if relevant fields changed
        if (data.interestedTests || data.interestedPackages || data.preferredDate || data.budget) {
            const lead = await db.lead.findUnique({ where: { id: leadId } })
            if (lead) {
                data.score = this.calculateLeadScore({ ...lead, ...data })
            }
        }

        return db.lead.update({
            where: { id: leadId },
            data
        })
    }

    /**
     * Get lead by ID
     */
    static async getLead(tenantId: string, leadId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.lead.findUnique({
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
    static async listLeads(tenantId: string, filters?: {
        status?: string
        source?: string
        assignedTo?: string
        minScore?: number
    }) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const where: any = { tenantId }

        if (filters?.status) where.status = filters.status
        if (filters?.source) where.source = filters.source
        if (filters?.assignedTo) where.assignedTo = filters.assignedTo
        if (filters?.minScore) where.score = { gte: filters.minScore }

        return db.lead.findMany({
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
     * Assign lead to staff member
     */
    static async assignLead(tenantId: string, leadId: string, assignedTo: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.lead.update({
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
    static async addActivity(tenantId: string, leadId: string, data: {
        type: string
        direction: string
        content?: string
        outcome?: string
        performedBy?: string
    }) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const activity = await db.leadActivity.create({
            data: {
                tenantId,
                leadId,
                ...data
            }
        })

        // Update lead's last contacted date
        await db.lead.update({
            where: { id: leadId },
            data: {
                lastContactedAt: new Date()
            }
        })

        return activity
    }

    /**
     * Convert lead to patient
     */
    static async convertToPatient(tenantId: string, leadId: string, patientId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.lead.update({
            where: { id: leadId },
            data: {
                status: 'converted',
                convertedToPatient: true,
                patientId,
                convertedAt: new Date()
            }
        })
    }

    /**
     * Mark lead as lost
     */
    static async markAsLost(tenantId: string, leadId: string, reason?: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.lead.update({
            where: { id: leadId },
            data: {
                status: 'lost',
                notes: reason
            }
        })
    }

    /**
     * Schedule follow-up
     */
    static async scheduleFollowUp(tenantId: string, leadId: string, followUpDate: Date) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.lead.update({
            where: { id: leadId },
            data: {
                nextFollowUpAt: followUpDate
            }
        })
    }

    /**
     * Calculate lead score (0-100)
     */
    private static calculateLeadScore(data: any): number {
        let score = 0

        // Source scoring
        if (data.source === 'whatsapp_bot') score += 25
        else if (data.source === 'website') score += 20
        else if (data.source === 'walk_in') score += 30
        else if (data.source === 'referral') score += 35
        else if (data.source === 'campaign') score += 15

        // Interest level scoring
        if (data.interestedTests && data.interestedTests.length > 0) {
            score += Math.min(data.interestedTests.length * 5, 20)
        }

        if (data.interestedPackages && data.interestedPackages.length > 0) {
            score += Math.min(data.interestedPackages.length * 10, 25)
        }

        // Timing scoring
        if (data.preferredDate) {
            const daysUntil = Math.floor((new Date(data.preferredDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
            if (daysUntil <= 3) score += 20
            else if (daysUntil <= 7) score += 15
            else if (daysUntil <= 14) score += 10
            else score += 5
        }

        // Budget scoring
        if (data.budget) {
            if (data.budget.includes('10000+')) score += 15
            else if (data.budget.includes('5000-10000')) score += 10
            else score += 5
        }

        // Consent scoring (shows engagement)
        if (data.whatsappConsent) score += 5
        if (data.smsConsent) score += 3
        if (data.emailConsent) score += 2

        return Math.min(score, 100)
    }

    /**
     * Get lead statistics
     */
    static async getLeadStats(tenantId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const [total, newLeads, contacted, interested, appointmentBooked, converted, lost] = await Promise.all([
            db.lead.count({ where: { tenantId } }),
            db.lead.count({ where: { tenantId, status: 'new' } }),
            db.lead.count({ where: { tenantId, status: 'contacted' } }),
            db.lead.count({ where: { tenantId, status: 'interested' } }),
            db.lead.count({ where: { tenantId, status: 'appointment_booked' } }),
            db.lead.count({ where: { tenantId, status: 'converted' } }),
            db.lead.count({ where: { tenantId, status: 'lost' } })
        ])

        const conversionRate = total > 0 ? ((converted / total) * 100).toFixed(2) + '%' : '0%'

        // Get leads by source
        const leadsBySource = await db.lead.groupBy({
            by: ['source'],
            where: { tenantId },
            _count: true
        })

        return {
            total,
            byStatus: {
                new: newLeads,
                contacted,
                interested,
                appointmentBooked,
                converted,
                lost
            },
            bySource: leadsBySource.reduce((acc: any, item: any) => {
                acc[item.source] = item._count
                return acc
            }, {}),
            conversionRate
        }
    }

    /**
     * Get hot leads (high score, recent, not contacted)
     */
    static async getHotLeads(tenantId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const threeDaysAgo = new Date()
        threeDaysAgo.setDate(threeDaysAgo.getDate() - 3)

        return db.lead.findMany({
            where: {
                tenantId,
                status: { in: ['new', 'contacted'] },
                score: { gte: 70 },
                createdAt: { gte: threeDaysAgo }
            },
            orderBy: { score: 'desc' },
            take: 20
        })
    }

    /**
     * Create import batch
     */
    static async createImportBatch(tenantId: string, data: {
        fileName: string
        totalRows: number
        importedBy: string
    }) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.leadImportBatch.create({
            data: {
                tenantId,
                ...data
            }
        })
    }

    /**
     * Update import batch stats
     */
    static async updateImportBatch(tenantId: string, batchId: string, data: {
        successCount?: number
        errorCount?: number
        duplicateCount?: number
        errors?: any
    }) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.leadImportBatch.update({
            where: { id: batchId },
            data
        })
    }

    /**
     * Get import batch
     */
    static async getImportBatch(tenantId: string, batchId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.leadImportBatch.findUnique({
            where: { id: batchId }
        })
    }

    /**
     * Bulk create leads
     */
    static async bulkCreateLeads(tenantId: string, leads: Array<{
        firstName: string
        lastName: string
        phone: string
        email?: string
        whatsappNumber?: string
        age?: number
        gender?: string
        city?: string
        pincode?: string
        source: string
        sourceDetails?: any
        interestedTests?: string[]
        interestedPackages?: string[]
        preferredDate?: Date
        preferredTime?: string
        budget?: string
        whatsappConsent?: boolean
        smsConsent?: boolean
        emailConsent?: boolean
        notes?: string
        importBatchId?: string
        importedAt?: Date
        importedBy?: string
    }>) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Calculate scores for all leads
        const leadsWithScores = leads.map(lead => ({
            tenantId,
            ...lead,
            status: 'new',
            score: this.calculateLeadScore(lead)
        }))

        return db.lead.createMany({
            data: leadsWithScores,
            skipDuplicates: true
        })
    }

    /**
     * Check for duplicate leads
     */
    static async checkDuplicates(tenantId: string, leads: Array<{ phone: string; email?: string }>) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const phones = leads.map(l => l.phone).filter((p): p is string => !!p)
        const emails = leads.map(l => l.email).filter((e): e is string => !!e)

        const existing = await db.lead.findMany({
            where: {
                tenantId,
                OR: [
                    { phone: { in: phones } },
                    ...(emails.length > 0 ? [{ email: { in: emails } }] : [])
                ]
            },
            select: {
                phone: true,
                email: true
            }
        })

        return existing
    }
}
