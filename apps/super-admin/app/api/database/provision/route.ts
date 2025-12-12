import { NextRequest, NextResponse } from 'next/server'
import { DatabaseConfigurationService } from '@/lib/services/database-configuration-service'

export async function POST(request: NextRequest) {
  try {
    const { tenantId, region } = await request.json()

    if (!tenantId) {
      return NextResponse.json(
        { error: 'Tenant ID is required' },
        { status: 400 }
      )
    }

    const result = await DatabaseConfigurationService.provisionNewDatabase(tenantId, region)

    return NextResponse.json(result)
  } catch (error) {
    console.error('Database provisioning error:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      },
      { status: 500 }
    )
  }
}