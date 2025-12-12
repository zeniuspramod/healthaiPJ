import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { EmailConfigurationService } from '@/lib/services/email-configuration-service'
import { z } from 'zod'

/**
 * Email Configuration API
 * 
 * GET /api/settings/email-config - Retrieve email configuration
 * POST /api/settings/email-config - Save email configuration
 * 
 * Requirements: 3.5, 3.6, 6.2, 6.5
 */

// Validation schema for email configuration
const emailConfigSchema = z.object({
  provider: z.string().min(1, 'Provider is required').default('resend'),
  apiKey: z.string().min(1, 'API key is required'),
  fromEmail: z.string().email('Invalid from email format'),
  fromName: z.string().min(1, 'From name is required').max(100, 'From name too long'),
  replyToEmail: z.string().email('Invalid reply-to email format').optional(),
  emailSendingEnabled: z.boolean().default(true)
})

/**
 * GET /api/settings/email-config
 * Retrieve the current email configuration
 */
export async function GET(request: NextRequest) {
  try {
    // Verify authentication
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Get query parameters
    const { searchParams } = new URL(request.url)
    const provider = searchParams.get('provider') || 'resend'

    // Retrieve email configuration
    const service = new EmailConfigurationService()
    const config = await service.getEmailConfig(provider)

    if (!config) {
      return NextResponse.json({
        success: true,
        config: null,
        message: 'No email configuration found'
      })
    }

    // Get configuration status
    const status = await service.getConfigurationStatus(provider)

    return NextResponse.json({
      success: true,
      config,
      status
    })

  } catch (error) {
    console.error('Error retrieving email config:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/settings/email-config
 * Save email configuration
 */
export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Parse and validate request body
    const body = await request.json()
    const validationResult = emailConfigSchema.safeParse(body)
    
    if (!validationResult.success) {
      return NextResponse.json(
        { 
          error: 'Validation failed',
          details: validationResult.error.issues
        },
        { status: 400 }
      )
    }

    const configData = validationResult.data

    // Save email configuration
    const service = new EmailConfigurationService()
    const saveResult = await service.saveEmailConfig(configData, session.user.id)

    if (!saveResult.success) {
      return NextResponse.json({
        success: false,
        error: saveResult.error,
        debugInfo: saveResult.debugInfo
      }, { status: 400 })
    }

    // Automatically test the new configuration
    let testResult = null
    try {
      testResult = await service.testEmailConnection(configData)
    } catch (testError) {
      // Log test error but don't fail the save operation
      console.error('Error testing email configuration:', testError)
    }

    return NextResponse.json({
      success: true,
      config: saveResult.config,
      status: saveResult.status,
      testResult,
      transactionId: saveResult.transactionId,
      debugInfo: saveResult.debugInfo,
      message: 'Email configuration saved successfully'
    }, { status: 201 })

  } catch (error) {
    console.error('Error saving email config:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}