import { NextRequest, NextResponse } from 'next/server'
import { EmailConfigurationService } from '@/lib/services/email-configuration-service'

/**
 * GET /api/settings/email-config/status
 * 
 * Get comprehensive email configuration status
 * 
 * Requirements: 1.5, 2.1, 2.4
 */
export async function GET(request: NextRequest) {
  try {
    const emailService = new EmailConfigurationService()
    
    // Get comprehensive status
    const status = await emailService.getConfigurationStatus()
    
    return NextResponse.json(status)
  } catch (error) {
    console.error('Failed to get email configuration status:', error)
    
    return NextResponse.json(
      { 
        error: 'Failed to get configuration status',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

/**
 * POST /api/settings/email-config/status/refresh
 * 
 * Force refresh of email configuration status
 * 
 * Requirements: 5.5
 */
export async function POST(request: NextRequest) {
  try {
    const emailService = new EmailConfigurationService()
    
    // Force refresh status
    const status = await emailService.refreshConfigurationStatus()
    
    return NextResponse.json({
      success: true,
      status,
      refreshedAt: new Date().toISOString()
    })
  } catch (error) {
    console.error('Failed to refresh email configuration status:', error)
    
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to refresh configuration status',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}