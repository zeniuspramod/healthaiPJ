import { NextRequest, NextResponse } from 'next/server'
import { PlatformCampaignService } from '@healthai/services'
import { getCurrentUser } from '@/lib/auth'

export async function POST(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const params = await context.params
        const campaignId = params.id
        const session = await getCurrentUser()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const result = await PlatformCampaignService.executeCampaign(campaignId)

        return NextResponse.json({
            success: true,
            ...result
        })
    } catch (error) {
        console.error('[API] Error executing campaign:', error)
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Failed to execute campaign' },
            { status: 500 }
        )
    }
}
