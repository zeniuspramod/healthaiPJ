import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from "@/lib/auth"
import { getDiagnosticTenantContext } from '@healthai/database'

export async function POST(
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
        const { IntegrationConfigurationService } = await import('@healthai/services')

        const result = await IntegrationConfigurationService.testIntegration(
            params.id,
            user.id,
            'tenant_admin',
            { dbClient: db }
        )

        return NextResponse.json({ result })
    } catch (error: any) {
        console.error('[INTEGRATION_TEST]', error)
        return NextResponse.json(
            { error: error.message || 'Test failed' },
            { status: 500 }
        )
    }
}
