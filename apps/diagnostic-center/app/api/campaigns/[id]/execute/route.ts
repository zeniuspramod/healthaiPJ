import { NextRequest, NextResponse } from 'next/server'
import { CampaignService, withRateLimit, RateLimitPresets } from '@healthai/services'
import { getDiagnosticTenantContext } from '@/lib/middleware/tenant-context'

async function postHandler(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const tenantContext = await getDiagnosticTenantContext()

    if (!tenantContext) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const result = await CampaignService.executeCampaign(tenantContext.tenantId, id)

    return NextResponse.json({
      success: true,
      ...result
    })
  } catch (error) {
    console.error('[API] Error executing campaign:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to execute campaign' },
      { status: 500 }
    )
  }
}

// Apply rate limiting: 10 campaign executions per 15 minutes
export const POST = withRateLimit(postHandler, RateLimitPresets.userManagement)
