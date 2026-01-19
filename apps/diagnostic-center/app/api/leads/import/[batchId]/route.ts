import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from "@/lib/auth"
import { LeadService, withRateLimit, RateLimitPresets } from '@healthai/services'

async function getHandler(
    req: NextRequest,
    context: { params: Promise<{ batchId: string }> }
) {
    try {
        const { batchId } = await context.params
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const batch = await LeadService.getImportBatch(user.tenantId, batchId)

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

// Apply rate limiting: 100 requests per 15 minutes for general API access
export const GET = withRateLimit(getHandler, RateLimitPresets.general)
