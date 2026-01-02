import { getDiagnosticTenantContext } from '@healthai/database'
import { MessageQueueService } from './message-queue-service'

export class CampaignService {
    /**
     * Create campaign
     */
    static async createCampaign(tenantId: string, data: {
        name: string
        description?: string
        type: string
        objective: string
        targetAudience: any
        channels: string[]
        whatsappTemplate?: string
        smsTemplate?: string
        emailSubject?: string
        emailTemplate?: string
        offerType?: string
        offerValue?: string
        offerCode?: string
        startDate: Date
        endDate?: Date
        createdBy: string
    }) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Estimate reach based on target audience
        const estimatedReach = await this.estimateReach(tenantId, data.targetAudience)

        return db.campaign.create({
            data: {
                tenantId,
                ...data,
                estimatedReach,
                status: 'draft'
            }
        })
    }

    /**
     * Update campaign
     */
    static async updateCampaign(tenantId: string, campaignId: string, data: any) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.campaign.update({
            where: { id: campaignId },
            data
        })
    }

    /**
     * Get campaign by ID
     */
    static async getCampaign(tenantId: string, campaignId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.campaign.findUnique({
            where: { id: campaignId },
            include: {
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
    static async listCampaigns(tenantId: string, filters?: {
        status?: string
        type?: string
    }) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.campaign.findMany({
            where: {
                tenantId,
                status: filters?.status,
                type: filters?.type
            },
            orderBy: { createdAt: 'desc' }
        })
    }

    /**
     * Execute campaign
     */
    static async executeCampaign(tenantId: string, campaignId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const campaign = await db.campaign.findUnique({
            where: { id: campaignId }
        })

        if (!campaign) throw new Error('Campaign not found')
        if (campaign.status !== 'draft' && campaign.status !== 'scheduled') {
            throw new Error('Campaign already executed or not ready')
        }

        // Get targeted recipients (patients and leads)
        const targets = await this.getTargetedRecipients(tenantId, campaign.targetAudience)

        console.log(`[Campaign] Executing campaign for ${targets.length} recipients`)

        // Create campaign messages
        for (const target of targets) {
            for (const channel of campaign.channels) {
                let content = ''
                let subject = ''

                if (channel === 'whatsapp') content = campaign.whatsappTemplate || ''
                if (channel === 'sms') content = campaign.smsTemplate || ''
                if (channel === 'email') {
                    content = campaign.emailTemplate || ''
                    subject = campaign.emailSubject || ''
                }

                // Personalize content
                content = this.personalizeContent(content, target, campaign)
                subject = this.personalizeContent(subject, target, campaign)

                // Create campaign message record
                const campaignMessage = await db.campaignMessage.create({
                    data: {
                        tenantId,
                        campaignId,
                        recipientType: target.type,
                        recipientId: target.id,
                        recipientName: target.name,
                        phone: target.phone,
                        email: target.email,
                        channel,
                        content,
                        status: 'queued'
                    }
                })

                // Queue for delivery via MessageQueueService
                await MessageQueueService.queueMessage(tenantId, {
                    recipientType: target.type as any,
                    recipientId: target.id,
                    phone: target.phone,
                    email: target.email,
                    channel: channel as any,
                    messageType: 'promotional',
                    subject,
                    content,
                    priority: 5,
                    campaignId
                })
            }
        }

        // Update campaign
        await db.campaign.update({
            where: { id: campaignId },
            data: {
                status: 'active',
                sentCount: targets.length * campaign.channels.length
            }
        })

        return { recipients: targets.length, messages: targets.length * campaign.channels.length }
    }

    /**
     * Get targeted recipients (patients and leads)
     */
    private static async getTargetedRecipients(tenantId: string, criteria: any) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const recipients: any[] = []

        // Build patient filters
        const patientWhere: any = { tenantId, isActive: true }

        if (criteria.ageMin || criteria.ageMax) {
            patientWhere.age = {}
            if (criteria.ageMin) patientWhere.age.gte = criteria.ageMin
            if (criteria.ageMax) patientWhere.age.lte = criteria.ageMax
        }

        if (criteria.gender) {
            patientWhere.gender = criteria.gender
        }

        if (criteria.city) {
            patientWhere.city = criteria.city
        }

        if (criteria.whatsappConsent !== undefined) {
            patientWhere.whatsappConsent = criteria.whatsappConsent
        }

        // Get patients
        const patients = await db.patient.findMany({
            where: patientWhere,
            select: {
                id: true,
                firstName: true,
                lastName: true,
                phone: true,
                email: true,
                whatsappConsent: true
            }
        })

        recipients.push(...patients.map(p => ({
            type: 'patient',
            id: p.id,
            name: `${p.firstName} ${p.lastName}`,
            phone: p.phone,
            email: p.email
        })))

        // Get leads if targeting leads
        if (criteria.includeLeads) {
            const leadWhere: any = { tenantId, status: { in: ['new', 'contacted', 'interested'] } }

            const leads = await db.lead.findMany({
                where: leadWhere,
                select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    phone: true,
                    email: true
                }
            })

            recipients.push(...leads.map(l => ({
                type: 'lead',
                id: l.id,
                name: `${l.firstName} ${l.lastName}`,
                phone: l.phone,
                email: l.email
            })))
        }

        return recipients
    }

    /**
     * Estimate campaign reach
     */
    private static async estimateReach(tenantId: string, criteria: any): Promise<number> {
        const targets = await this.getTargetedRecipients(tenantId, criteria)
        return targets.length
    }

    /**
     * Personalize message content
     */
    private static personalizeContent(template: string, recipient: any, campaign: any): string {
        let content = template
            .replace(/{patient_name}/g, recipient.name)
            .replace(/{first_name}/g, recipient.name.split(' ')[0])

        if (campaign.offerCode) {
            content = content.replace(/{offer_code}/g, campaign.offerCode)
        }

        if (campaign.offerValue) {
            content = content.replace(/{offer_value}/g, campaign.offerValue)
        }

        return content
    }

    /**
     * Track campaign message delivery
     */
    static async trackMessageDelivery(tenantId: string, messageId: string, status: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const updateData: any = { status }

        if (status === 'delivered') {
            updateData.deliveredAt = new Date()
        } else if (status === 'read') {
            updateData.readAt = new Date()
        } else if (status === 'clicked') {
            updateData.clickedAt = new Date()
        } else if (status === 'failed') {
            updateData.failedAt = new Date()
        }

        return db.campaignMessage.update({
            where: { id: messageId },
            data: updateData
        })
    }

    /**
     * Get campaign analytics
     */
    static async getCampaignAnalytics(tenantId: string, campaignId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const campaign = await db.campaign.findUnique({
            where: { id: campaignId }
        })

        if (!campaign) throw new Error('Campaign not found')

        const [sent, delivered, read, clicked, failed] = await Promise.all([
            db.campaignMessage.count({ where: { campaignId, status: { in: ['sent', 'delivered', 'read', 'clicked'] } } }),
            db.campaignMessage.count({ where: { campaignId, deliveredAt: { not: null } } }),
            db.campaignMessage.count({ where: { campaignId, readAt: { not: null } } }),
            db.campaignMessage.count({ where: { campaignId, clickedAt: { not: null } } }),
            db.campaignMessage.count({ where: { campaignId, status: 'failed' } })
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
                read,
                clicked,
                failed,
                deliveryRate: sent > 0 ? ((delivered / sent) * 100).toFixed(2) + '%' : '0%',
                readRate: sent > 0 ? ((read / sent) * 100).toFixed(2) + '%' : '0%',
                clickRate: sent > 0 ? ((clicked / sent) * 100).toFixed(2) + '%' : '0%',
                revenue: campaign.revenue
            }
        }
    }

    /**
     * Delete campaign
     */
    static async deleteCampaign(tenantId: string, campaignId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.campaign.delete({
            where: { id: campaignId }
        })
    }
}
