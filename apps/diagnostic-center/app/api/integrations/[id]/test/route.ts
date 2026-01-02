import { NextRequest, NextResponse } from 'next/server'
import { getDiagnosticTenantContext } from '@/lib/middleware/tenant-context'

export async function POST(
    req: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const context = await getDiagnosticTenantContext()

        if (!context) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { IntegrationConfigurationService } = await import('@healthai/services')

        const result = await IntegrationConfigurationService.testIntegration(
            context.tenantId,
            params.id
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
