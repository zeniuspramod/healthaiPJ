import { NextRequest, NextResponse } from 'next/server'
import { PlatformLeadService } from '@healthai/services'
import { getCurrentUser } from '@/lib/auth'

export async function GET(req: NextRequest) {
    try {
        const session = await getCurrentUser()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const searchParams = req.nextUrl.searchParams
        const status = searchParams.get('status') || undefined
        const source = searchParams.get('source') || undefined
        const assignedTo = searchParams.get('assignedTo') || undefined
        const minScore = searchParams.get('minScore') ? parseInt(searchParams.get('minScore')!) : undefined

        const leads = await PlatformLeadService.listLeads({ status, source, assignedTo, minScore })

        return NextResponse.json({ leads })
    } catch (error) {
        console.error('[API] Error listing leads:', error)
        return NextResponse.json(
            { error: 'Failed to list leads' },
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
        const lead = await PlatformLeadService.createLead(body)

        return NextResponse.json({ lead }, { status: 201 })
    } catch (error) {
        console.error('[API] Error creating lead:', error)
        return NextResponse.json(
            { error: 'Failed to create lead' },
            { status: 500 }
        )
    }
}

export async function PUT(req: NextRequest) {
    try {
        const session = await getCurrentUser()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await req.json()
        const { id, data } = body

        if (!id || !data) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
        }

        const lead = await PlatformLeadService.updateLead(id, data)

        return NextResponse.json({ lead })
    } catch (error) {
        console.error('[API] Error updating lead:', error)
        return NextResponse.json({ error: 'Failed to update lead' }, { status: 500 })
    }
}
