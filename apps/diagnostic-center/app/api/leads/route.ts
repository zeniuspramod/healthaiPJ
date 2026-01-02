import { NextRequest, NextResponse } from 'next/server'
import { LeadService } from '@healthai/services'
import { getDiagnosticTenantContext } from '@/lib/middleware/tenant-context'

export async function GET(req: NextRequest) {
    try {
        const context = await getDiagnosticTenantContext()

        if (!context) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const searchParams = req.nextUrl.searchParams
        const status = searchParams.get('status') || undefined
        const source = searchParams.get('source') || undefined
        const minScore = searchParams.get('minScore') ? parseInt(searchParams.get('minScore')!) : undefined

        const leads = await LeadService.listLeads(context.tenantId, { status, source, minScore })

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
        const context = await getDiagnosticTenantContext()

        if (!context) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await req.json()
        const lead = await LeadService.createLead(context.tenantId, body)

        return NextResponse.json({ lead }, { status: 201 })
    } catch (error) {
        console.error('[API] Error creating lead:', error)
        return NextResponse.json(
            { error: 'Failed to create lead' },
            { status: 500 }
        )
    }
}
