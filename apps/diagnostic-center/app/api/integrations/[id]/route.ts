import { NextRequest, NextResponse } from 'next/server'
import { getDiagnosticTenantContext } from '@/lib/middleware/tenant-context'
import { diagnosticDb } from '@healthai/database'

export async function GET(
    req: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const context = await getDiagnosticTenantContext()

        if (!context) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const integration = await diagnosticDb.integration.findUnique({
            where: {
                id: params.id,
                tenantId: context.tenantId,
            },
        })

        if (!integration) {
            return NextResponse.json({ error: 'Integration not found' }, { status: 404 })
        }

        return NextResponse.json({ integration })
    } catch (error) {
        console.error('[INTEGRATION_GET]', error)
        return NextResponse.json({ error: 'Internal error' }, { status: 500 })
    }
}

export async function PATCH(
    req: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const context = await getDiagnosticTenantContext()

        if (!context) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await req.json()
        const { name, config, status, isPrimary, priority } = body

        const integration = await diagnosticDb.integration.update({
            where: {
                id: params.id,
                tenantId: context.tenantId,
            },
            data: {
                ...(name && { name }),
                ...(config && { config }),
                ...(status && { status }),
                ...(isPrimary !== undefined && { isPrimary }),
                ...(priority !== undefined && { priority: parseInt(priority) || 0 }),
            },
        })

        return NextResponse.json(integration)
    } catch (error) {
        console.error('[INTEGRATION_UPDATE]', error)
        return NextResponse.json({ error: 'Internal error' }, { status: 500 })
    }
}

export async function DELETE(
    req: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const context = await getDiagnosticTenantContext()

        if (!context) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        await diagnosticDb.integration.delete({
            where: {
                id: params.id,
                tenantId: context.tenantId,
            },
        })

        return new NextResponse(null, { status: 204 })
    } catch (error) {
        console.error('[INTEGRATION_DELETE]', error)
        return NextResponse.json({ error: 'Internal error' }, { status: 500 })
    }
}
