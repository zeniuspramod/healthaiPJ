import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { EmailConfigurationService } from '@/lib/services/email-configuration-service'
import { z } from 'zod'

/**
 * Test Email Sending API
 * 
 * POST /api/settings/email-config/send-test - Send test email
 * 
 * Requirements: 6.2, 6.5
 */

// Validation schema for test email sending
const sendTestEmailSchema = z.object({
  to: z.string().email('Invalid recipient email format'),
  subject: z.string().min(1, 'Subject is required').max(200, 'Subject too long').optional()
})

/**
 * POST /api/settings/email-config/send-test
 * Send a test email to verify email configuration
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
    const validationResult = sendTestEmailSchema.safeParse(body)
    
    if (!validationResult.success) {
      return NextResponse.json(
        { 
          error: 'Validation failed',
          details: validationResult.error.issues
        },
        { status: 400 }
      )
    }

    const { to, subject } = validationResult.data

    // Send test email
    const service = new EmailConfigurationService()
    const result = await service.sendTestEmail(to, subject)

    if (!result.success) {
      return NextResponse.json(
        { 
          error: result.error,
          result
        },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      result,
      message: 'Test email sent successfully'
    })

  } catch (error) {
    console.error('Error sending test email:', error)
    return NextResponse.json(
      { 
        error: 'Internal server error',
        result: {
          success: false,
          error: 'Internal server error'
        }
      },
      { status: 500 }
    )
  }
}