import { NextRequest, NextResponse } from 'next/server'
import { DatabaseConfigurationService } from '@/lib/services/database-configuration-service'

export async function POST(request: NextRequest) {
  try {
    const config = await request.json()

    // Validate required fields
    if (!config.host || !config.port || !config.database || !config.username || !config.password) {
      return NextResponse.json(
        {
          success: false,
          message: 'Validation failed',
          error: 'All database configuration fields are required'
        },
        { status: 400 }
      )
    }

    const result = await DatabaseConfigurationService.testConnection(config)

    return NextResponse.json(result)
  } catch (error) {
    console.error('Database connection test error:', error)
    return NextResponse.json(
      {
        success: false,
        message: 'Connection test failed',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      },
      { status: 500 }
    )
  }
}