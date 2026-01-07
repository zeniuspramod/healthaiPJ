import { NextRequest, NextResponse } from 'next/server'
import { PlatformCampaignService } from '@healthai/services'
import { getCurrentUser } from '@/lib/auth'

export async function GET(req: NextRequest) {
    try {
        const session = await getCurrentUser()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const searchParams = req.nextUrl.searchParams
        const status = searchParams.get('status') || undefined
        const type = searchParams.get('type') || undefined

        const campaigns = await PlatformCampaignService.listCampaigns({ status, type })

        return NextResponse.json({ campaigns })
    } catch (error) {
        console.error('[API] Error listing campaigns:', error)
        return NextResponse.json(
            { error: 'Failed to list campaigns' },
            { status: 500 }
        )
    }
}

export async function POST(req: NextRequest) {
    try {
        const session = await getCurrentUser()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await req.json()

        const campaign = await PlatformCampaignService.createCampaign({
            ...body,
            startDate: new Date(body.startDate),
            endDate: body.endDate ? new Date(body.endDate) : undefined,
            targetType: body.targetType || 'tenant',
            createdBy: session.user?.id || 'system'
        })

        return NextResponse.json({ campaign }, { status: 201 })
    } catch (error) {
        console.error('[API] Error creating campaign:', error)
        return NextResponse.json(
            { error: 'Failed to create campaign' },
            { status: 500 }
        )
    }
}
