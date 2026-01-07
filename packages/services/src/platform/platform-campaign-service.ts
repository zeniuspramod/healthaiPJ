import { getManagementClient } from '../infrastructure/shared-database-client'
import { PlatformIntegrationService } from './platform-integration-service'

export class PlatformCampaignService {
    /**
     * Create platform campaign
     */
    static async createCampaign(data: {
        name: string
        description?: string
        type: string
        targetAudience: any
        emailSubject?: string
        emailContent?: string
        inAppMessage?: string
        ctaText?: string
        ctaUrl?: string
        startDate: Date
        endDate?: Date
        createdBy: string
        triggerType?: string
        triggerEvent?: string
        steps?: Array<{
            order: number
            delayMinutes: number
            type: string
            subject?: string
            content: string
        }>
    }) {
        const db = getManagementClient()

        return db.platformCampaign.create({
            data: {
                ...data,
                targetType: (data as any).targetType || 'tenant', // Default to tenant for backward compatibility
                status: 'draft',
                channels: ['email'],
                steps: data.steps ? {
                    create: data.steps.map(step => ({
                        stepOrder: step.order,
                        delayMinutes: step.delayMinutes,
                        type: step.type,
                        subject: step.subject,
                        content: step.content,
                        templateId: (step as any).templateId || undefined
                    }))
                } : undefined
            }
        })
    }

    /**
     * Update campaign
     */
    static async updateCampaign(campaignId: string, data: any) {
        const db = getManagementClient()

        return db.platformCampaign.update({
            where: { id: campaignId },
            data
        })
    }

    /**
     * Get campaign by ID
     */
    static async getCampaign(campaignId: string) {
        const db = getManagementClient()

        return db.platformCampaign.findUnique({
            where: { id: campaignId },
            include: {
                steps: {
                    orderBy: { stepOrder: 'asc' }
                },
                messages: {
                    take: 10,
                    orderBy: { createdAt: 'desc' }
                }
            }
        })
    }

    /**
     * List campaigns
     */
    static async listCampaigns(filters?: {
        status?: string
        type?: string
    }) {
        const db = getManagementClient()

        return db.platformCampaign.findMany({
            where: {
                status: filters?.status,
                type: filters?.type
            },
            orderBy: { createdAt: 'desc' }
        })
    }

    /**
     * Execute campaign (send to targeted tenants)
     */
    static async executeCampaign(campaignId: string) {
        const db = getManagementClient()

        const campaign = await db.platformCampaign.findUnique({
            where: { id: campaignId }
        })

        if (!campaign) throw new Error('Campaign not found')
        if (campaign.status !== 'draft' && campaign.status !== 'scheduled') {
            throw new Error('Campaign already executed or not ready')
        }

        // Get targeted audience
        let targetCount = 0

        if (campaign.targetType === 'lead') {
            const leads = await this.getTargetedLeads(campaign.targetAudience)
            console.log(`[PlatformCampaign] Executing lead campaign for ${leads.length} leads`)

            for (const lead of leads) {
                await db.platformCampaignMessage.create({
                    data: {
                        campaignId,
                        leadId: lead.id,
                        recipientEmail: lead.email,
                        recipientName: lead.contactName,
                        channel: 'email',
                        subject: campaign.emailSubject || campaign.name,
                        content: this.personalizeContent(campaign.emailContent || '', { name: lead.contactName, type: lead.type }),
                        status: 'queued'
                    }
                })
            }
            targetCount = leads.length
        } else {
            const tenants = await this.getTargetedTenants(campaign.targetAudience)
            console.log(`[PlatformCampaign] Executing tenant campaign for ${tenants.length} tenants`)

            for (const tenant of tenants) {
                await db.platformCampaignMessage.create({
                    data: {
                        campaignId,
                        tenantId: tenant.id,
                        recipientEmail: tenant.email,
                        recipientName: tenant.name,
                        channel: 'email',
                        subject: campaign.emailSubject || campaign.name,
                        content: this.personalizeContent(campaign.emailContent || '', tenant),
                        status: 'queued'
                    }
                })
            }
            targetCount = tenants.length
        }

        // Update campaign status
        await db.platformCampaign.update({
            where: { id: campaignId },
            data: {
                status: 'active',
                sentCount: targetCount
            }
        })

        // Process message queue
        await this.processMessageQueue(campaignId)

        return { targets: targetCount }
    }

    /**
     * Get leads matching target criteria
     */
    private static async getTargetedLeads(criteria: any) {
        const db = getManagementClient()

        const where: any = {}
        // If criteria is empty/null, do strict safety check or allow all? Usually allow all active.
        // But for leads, maybe strictly status 'new' if nothing specified?

        if (criteria.status && criteria.status !== 'all') where.status = criteria.status
        if (criteria.statuses && criteria.statuses.length > 0) where.status = { in: criteria.statuses }

        if (criteria.source && criteria.source !== 'all') where.source = criteria.source

        if (criteria.minScore) where.score = { gte: criteria.minScore }

        if (criteria.types && criteria.types.length > 0) where.type = { in: criteria.types }

        return db.platformLead.findMany({
            where,
            select: {
                id: true,
                contactName: true,
                email: true,
                type: true
            }
        })
    }

    /**
     * Get tenants matching target criteria
     */
    private static async getTargetedTenants(criteria: any) {
        const db = getManagementClient()

        // Build where clause from criteria
        const where: any = { status: 'active' }

        if (criteria.tenantTypes && criteria.tenantTypes.length > 0) {
            where.type = { in: criteria.tenantTypes }
        }

        if (criteria.planTypes && criteria.planTypes.length > 0) {
            where.subscriptions = {
                some: {
                    planType: { in: criteria.planTypes },
                    status: 'active'
                }
            }
        }

        if (criteria.trialEnding) {
            const daysFromNow = new Date()
            daysFromNow.setDate(daysFromNow.getDate() + criteria.trialEnding)
            where.trialEndsAt = {
                lte: daysFromNow,
                gte: new Date()
            }
        }

        return db.tenant.findMany({
            where,
            select: {
                id: true,
                name: true,
                email: true,
                type: true
            }
        })
    }

    /**
     * Personalize message content
     */
    private static personalizeContent(template: string, tenant: any): string {
        return template
            .replace(/{tenant_name}/g, tenant.name || 'Tenant')
            .replace(/{tenant_type}/g, tenant.type || 'Company')
    }

    /**
     * Start campaign for a specific entity (Tenant or Lead)
     */
    static async enrollInCampaign(campaignId: string, entityId: string, entityType: 'tenant' | 'lead') {
        const db = getManagementClient()

        // 1. Get Campaign
        const campaign = await db.platformCampaign.findUnique({
            where: { id: campaignId },
            include: { steps: { orderBy: { stepOrder: 'asc' }, take: 1 } }
        })

        if (!campaign || campaign.status !== 'active' || campaign.steps.length === 0) {
            console.warn(`[Campaign] Cannot enroll ${entityType} ${entityId}. Campaign ${campaignId} invalid or has no steps.`)
            return
        }

        // Ensure campaign type matches entity type (Safety check)
        if (campaign.targetType !== entityType) {
            console.warn(`[Campaign] Mismatch: Campaign targets ${campaign.targetType} but trying to enroll ${entityType}`)
            return
        }

        // 2. Check if already enrolled
        const whereClause: any = { campaignId }
        if (entityType === 'tenant') whereClause.tenantId = entityId
        else whereClause.leadId = entityId

        const existing = await db.platformCampaignEnrollment.findFirst({
            where: whereClause
        })

        if (existing) return

        // 3. Create Enrollment
        const firstStep = campaign.steps[0]
        const nextDue = new Date()
        nextDue.setMinutes(nextDue.getMinutes() + firstStep.delayMinutes)

        const data: any = {
            campaignId,
            currentStep: 1,
            nextStepDueAt: nextDue,
            status: 'active'
        }
        if (entityType === 'tenant') data.tenantId = entityId
        else data.leadId = entityId

        await db.platformCampaignEnrollment.create({ data })
    }

    /**
     * Process all active enrollments (Cron Job Logic)
     */
    static async processEnrollments() {
        const db = getManagementClient()
        const now = new Date()

        // 1. Find enrollments due for processing
        const enrollments = await db.platformCampaignEnrollment.findMany({
            where: {
                status: 'active',
                nextStepDueAt: { lte: now }
            },
            include: {
                campaign: {
                    include: { steps: true }
                }
            },
            take: 50 // Batch size
        })

        for (const enrollment of enrollments) {
            const step = enrollment.campaign.steps.find(s => s.stepOrder === enrollment.currentStep)

            if (!step) {
                // No more steps, complete enrollment
                await db.platformCampaignEnrollment.update({
                    where: { id: enrollment.id },
                    data: { status: 'completed' }
                })
                continue
            }

            // 2. Fetch Entity Details
            let email = ''
            let name = ''
            let entityType = 'Tenant'

            if (enrollment.tenantId) {
                const tenant = await db.tenant.findUnique({ where: { id: enrollment.tenantId } })
                if (tenant) {
                    email = tenant.email
                    name = tenant.name
                    entityType = 'Tenant'
                }
            } else if (enrollment.leadId) {
                const lead = await db.platformLead.findUnique({ where: { id: enrollment.leadId } })
                if (lead) {
                    email = lead.email
                    name = lead.contactName
                    entityType = 'Lead' // Or logic to map lead type
                }
            }

            if (email) {
                // 3. Send Message
                await this.sendMessage({
                    campaignId: enrollment.campaignId,
                    tenantId: enrollment.tenantId || undefined,
                    leadId: enrollment.leadId || undefined,
                    email: email,
                    name: name,
                    subject: step.subject || enrollment.campaign.emailSubject || enrollment.campaign.name,
                    content: step.content,
                    type: step.type
                })
            }

            // 4. Advance Step
            const nextStep = enrollment.campaign.steps.find(s => s.stepOrder === enrollment.currentStep + 1)

            if (nextStep) {
                const nextDue = new Date()
                nextDue.setMinutes(nextDue.getMinutes() + nextStep.delayMinutes)

                await db.platformCampaignEnrollment.update({
                    where: { id: enrollment.id },
                    data: {
                        currentStep: enrollment.currentStep + 1,
                        nextStepDueAt: nextDue
                    }
                })
            } else {
                await db.platformCampaignEnrollment.update({
                    where: { id: enrollment.id },
                    data: { status: 'completed' }
                })
            }
        }
    }

    private static async sendMessage(params: {
        campaignId: string,
        tenantId?: string,
        leadId?: string,
        email: string,
        name: string,
        subject: string,
        content: string,
        type: string
    }) {
        const db = getManagementClient()

        // For now only email is supported
        const result = await PlatformIntegrationService.sendEmail({
            to: params.email,
            subject: params.subject,
            html: this.personalizeContent(params.content, { name: params.name, type: 'Tenant' }) // Basic personalization
        })

        await db.platformCampaignMessage.create({
            data: {
                campaignId: params.campaignId,
                tenantId: params.tenantId,
                leadId: params.leadId,
                recipientEmail: params.email,
                recipientName: params.name,
                channel: params.type,
                subject: params.subject,
                content: params.content, // Storing raw content 
                status: result.success ? 'sent' : 'failed',
                sentAt: result.success ? new Date() : null,
                errorMessage: result.error
            }
        })
    }

    /**
     * Process campaign message queue
     */
    private static async processMessageQueue(campaignId: string) {
        const db = getManagementClient()

        const messages = await db.platformCampaignMessage.findMany({
            where: {
                campaignId,
                status: 'queued'
            },
            take: 100
        })

        for (const message of messages) {
            try {
                // Send email
                const result = await PlatformIntegrationService.sendEmail({
                    to: message.recipientEmail,
                    subject: message.subject || '',
                    html: message.content
                })

                if (result.success) {
                    await db.platformCampaignMessage.update({
                        where: { id: message.id },
                        data: {
                            status: 'sent',
                            sentAt: new Date()
                        }
                    })

                    // Update campaign metrics
                    await db.platformCampaign.update({
                        where: { id: campaignId },
                        data: {
                            sentCount: { increment: 1 }
                        }
                    })
                } else {
                    await db.platformCampaignMessage.update({
                        where: { id: message.id },
                        data: {
                            status: 'failed',
                            failedAt: new Date(),
                            errorMessage: result.error
                        }
                    })
                }
            } catch (error) {
                console.error(`Failed to send campaign message ${message.id}:`, error)
            }
        }
    }

    /**
     * Get campaign analytics
     */
    static async getCampaignAnalytics(campaignId: string) {
        const db = getManagementClient()

        const campaign = await db.platformCampaign.findUnique({
            where: { id: campaignId }
        })

        if (!campaign) throw new Error('Campaign not found')

        const [sent, delivered, opened, clicked, failed] = await Promise.all([
            db.platformCampaignMessage.count({ where: { campaignId, status: 'sent' } }),
            db.platformCampaignMessage.count({ where: { campaignId, deliveredAt: { not: null } } }),
            db.platformCampaignMessage.count({ where: { campaignId, openedAt: { not: null } } }),
            db.platformCampaignMessage.count({ where: { campaignId, clickedAt: { not: null } } }),
            db.platformCampaignMessage.count({ where: { campaignId, status: 'failed' } })
        ])

        return {
            campaign: {
                id: campaign.id,
                name: campaign.name,
                type: campaign.type,
                status: campaign.status
            },
            metrics: {
                sent,
                delivered,
                opened,
                clicked,
                failed,
                openRate: sent > 0 ? (opened / sent * 100).toFixed(2) + '%' : '0%',
                clickRate: sent > 0 ? (clicked / sent * 100).toFixed(2) + '%' : '0%'
            }
        }
    }

    /**
     * Delete campaign
     */
    static async deleteCampaign(campaignId: string) {
        const db = getManagementClient()

        return db.platformCampaign.delete({
            where: { id: campaignId }
        })
    }
}
