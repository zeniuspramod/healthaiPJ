```typescript
import { NextRequest, NextResponse } from 'next/server'
import { CampaignService } from '@healthai/services'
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
    
    const result = await CampaignService.executeCampaign(context.tenantId, params.id)
    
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
```
