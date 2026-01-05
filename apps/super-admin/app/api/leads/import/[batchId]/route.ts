import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { PlatformLeadService } from '@healthai/services'

export async function GET(
    req: NextRequest,
    context: { params: Promise<{ batchId: string }> }
) {
    try {
        const session = await getCurrentUser()
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const params = await context.params
        const batch = await PlatformLeadService.getImportBatch(params.batchId)

        if (!batch) {
            return NextResponse.json({ error: 'Batch not found' }, { status: 404 })
        }

        return NextResponse.json({ batch })
    } catch (error: any) {
        console.error('[API] Get import batch error:', error)
        return NextResponse.json(
            { error: 'Failed to get import batch' },
            { status: 500 }
        )
    }
}
