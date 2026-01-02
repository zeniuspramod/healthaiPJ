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
    }) {
        const db = getManagementClient()

        return db.platformCampaign.create({
            data: {
                ...data,
                status: 'draft',
                channels: ['email']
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

        // Get targeted tenants
        const tenants = await this.getTargetedTenants(campaign.targetAudience)

        console.log(`[PlatformCampaign] Executing campaign for ${tenants.length} tenants`)

        // Create campaign messages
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

        // Update campaign status
        await db.platformCampaign.update({
            where: { id: campaignId },
            data: {
                status: 'active',
                sentCount: tenants.length
            }
        })

        // Process message queue
        await this.processMessageQueue(campaignId)

        return { tenants: tenants.length }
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
            .replace(/{tenant_name}/g, tenant.name)
            .replace(/{tenant_type}/g, tenant.type)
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
