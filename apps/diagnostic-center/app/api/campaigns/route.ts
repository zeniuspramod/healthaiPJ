import { NextRequest, NextResponse } from 'next/server'
import { CampaignService } from '@healthai/services'
import { getDiagnosticTenantContext } from '@/lib/middleware/tenant-context'

export async function GET(req: NextRequest) {
    try {
        const context = await getDiagnosticTenantContext()

        if (!context) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const searchParams = req.nextUrl.searchParams
        const status = searchParams.get('status') || undefined
        const type = searchParams.get('type') || undefined

        const campaigns = await CampaignService.listCampaigns(context.tenantId, { status, type })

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
        const context = await getDiagnosticTenantContext()

        if (!context) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await req.json()

        const campaign = await CampaignService.createCampaign(context.tenantId, {
            ...body,
            createdBy: context.userId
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
