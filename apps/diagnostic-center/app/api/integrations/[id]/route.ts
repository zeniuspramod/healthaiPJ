import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from "@/lib/auth"
import { getDiagnosticTenantContext } from '@healthai/database'

export async function GET(
    req: NextRequest,
    props: { params: Promise<{ id: string }> }
) {
    const params = await props.params;
    const user = await getCurrentUser()
    if (!user?.tenantId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
        const { db } = await getDiagnosticTenantContext(user.tenantId)

        const integration = await db.integration.findUnique({
            where: {
                id: params.id,
                tenantId: user.tenantId,
            },
        })

        if (!integration) {
            return NextResponse.json({ error: 'Integration not found' }, { status: 404 })
        }

        // Fetch assignment details from Application DB (since it's not in Diagnostic DB relations)
        let assignment = null;
        if (integration.assignmentId) {
            try {
                const { getApplicationClient } = await import('@healthai/database')
                const appDb = getApplicationClient()

                assignment = await appDb.integrationAssignment.findUnique({
                    where: { id: integration.assignmentId },
                    include: {
                        template: true
                    }
                })
            } catch (error) {
                console.error('Failed to fetch assignment details:', error)
            }
        }

        return NextResponse.json({
            integration: {
                ...integration,
                assignment
            }
        })
    } catch (error) {
        console.error('[INTEGRATION_GET]', error)
        return NextResponse.json({ error: 'Internal error' }, { status: 500 })
    }
}

export async function PATCH(
    req: NextRequest,
    props: { params: Promise<{ id: string }> }
) {
    const params = await props.params;
    const user = await getCurrentUser()
    if (!user?.tenantId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
        const { db } = await getDiagnosticTenantContext(user.tenantId)

        const body = await req.json()
        const { name, config, status, isPrimary, priority } = body

        const integration = await db.integration.update({
            where: {
                id: params.id,
                tenantId: user.tenantId,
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
    props: { params: Promise<{ id: string }> }
) {
    const params = await props.params;
    const user = await getCurrentUser()
    if (!user?.tenantId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
        const { db } = await getDiagnosticTenantContext(user.tenantId)

        await db.integration.delete({
            where: {
                id: params.id,
                tenantId: user.tenantId,
            },
        })

        return new NextResponse(null, { status: 204 })
    } catch (error) {
        console.error('[INTEGRATION_DELETE]', error)
        return NextResponse.json({ error: 'Internal error' }, { status: 500 })
    }
}
