
import { getManagementClient } from '../infrastructure/shared-database-client'
import { PlatformCampaignService } from './platform-campaign-service'

export class CampaignTriggerService {
    /**
     * Fire a system event that might trigger a campaign
     * @param eventName Name of the event (e.g. 'TENANT_CREATED')
     * @param payload Data associated with event (must have id/tenantId)
     */
    static async fireEvent(eventName: string, payload: any) {
        if (!payload || !payload.id) {
            console.warn(`[CampaignTrigger] Event ${eventName} fired with invalid payload`, payload)
            return
        }

        const db = getManagementClient()

        // 1. Find active campaigns listening to this event
        const campaigns = await db.platformCampaign.findMany({
            where: {
                triggerType: 'event',
                triggerEvent: eventName,
                isActive: true, // Only active campaigns
                status: 'active'
            }
        })

        if (campaigns.length === 0) return

        console.log(`[CampaignTrigger] Event ${eventName} triggered ${campaigns.length} campaigns for target ${payload.id}`)

        // 2. Enroll target in all matching campaigns
        for (const campaign of campaigns) {
            // Determine target ID (Tenant ID usually)
            const targetId = payload.id // Assuming payload is Tenant object or has ID

            await PlatformCampaignService.enrollInCampaign(campaign.id, targetId, 'tenant')
        }
    }
}
