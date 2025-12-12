import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { EmailConfigurationService } from '@/lib/services/email-configuration-service'
import { z } from 'zod'

/**
 * Email Configuration Testing API
 * 
 * POST /api/settings/email-config/test - Test email connection
 * 
 * Requirements: 3.6, 6.2, 6.5
 */

// Validation schema for email configuration testing
const testConfigSchema = z.object({
  provider: z.string().min(1, 'Provider is required').default('resend'),
  apiKey: z.string().min(1, 'API key is required'),
  fromEmail: z.string().email('Invalid from email format'),
  fromName: z.string().min(1, 'From name is required'),
  replyToEmail: z.string().email('Invalid reply-to email format').optional(),
  emailSendingEnabled: z.boolean().default(true)
}).optional()

/**
 * POST /api/settings/email-config/test
 * Test email provider connection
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

    // Parse request body (optional - if not provided, uses stored config)
    let testConfig = null
    try {
      const body = await request.json()
      if (body && Object.keys(body).length > 0) {
        const validationResult = testConfigSchema.safeParse(body)
        
        if (!validationResult.success) {
          return NextResponse.json(
            { 
              error: 'Validation failed',
              details: validationResult.error.issues
            },
            { status: 400 }
          )
        }
        
        testConfig = validationResult.data
      }
    } catch (parseError) {
      // If no body or invalid JSON, use stored config
      testConfig = null
    }

    // Test email connection
    const service = new EmailConfigurationService()
    const result = await service.testEmailConnection(testConfig || undefined)

    return NextResponse.json({
      success: result.success,
      result,
      message: result.success 
        ? 'Email connection test successful' 
        : 'Email connection test failed'
    })

  } catch (error) {
    console.error('Error testing email connection:', error)
    return NextResponse.json(
      { 
        error: 'Internal server error',
        result: {
          success: false,
          responseTime: 0,
          error: 'Internal server error'
        }
      },
      { status: 500 }
    )
  }
}