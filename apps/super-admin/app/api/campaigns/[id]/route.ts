import { NextRequest, NextResponse } from 'next/server'
import { PlatformCampaignService } from '@healthai/services'
import { getCurrentUser } from '@/lib/auth'

export async function GET(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const params = await context.params
        const session = await getCurrentUser()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const campaign = await PlatformCampaignService.getCampaign(params.id)

        if (!campaign) {
            return NextResponse.json({ error: 'Campaign not found' }, { status: 404 })
        }

        return NextResponse.json({ campaign })
    } catch (error) {
        console.error('[API] Error getting campaign:', error)
        return NextResponse.json(
            { error: 'Failed to get campaign' },
            { status: 500 }
        )
    }
}

export async function PATCH(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const params = await context.params
        const session = await getCurrentUser()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await req.json()
        const campaign = await PlatformCampaignService.updateCampaign(params.id, body)

        return NextResponse.json({ campaign })
    } catch (error) {
        console.error('[API] Error updating campaign:', error)
        return NextResponse.json(
            { error: 'Failed to update campaign' },
            { status: 500 }
        )
    }
}

export async function DELETE(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const params = await context.params
        const session = await getCurrentUser()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        await PlatformCampaignService.deleteCampaign(params.id)

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('[API] Error deleting campaign:', error)
        return NextResponse.json(
            { error: 'Failed to delete campaign' },
            { status: 500 }
        )
    }
}
