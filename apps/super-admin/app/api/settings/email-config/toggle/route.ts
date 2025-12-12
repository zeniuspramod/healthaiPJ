import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { EmailConfigurationService } from '@/lib/services/email-configuration-service'
import { z } from 'zod'

/**
 * Email Sending Toggle API
 * 
 * POST /api/settings/email-config/toggle - Toggle email sending on/off
 * 
 * Requirements: 3.3, 3.4, 5.3, 5.4
 */

// Validation schema for email sending toggle
const toggleEmailSendingSchema = z.object({
  provider: z.string().min(1, 'Provider is required').default('resend'),
  enabled: z.boolean()
})

/**
 * POST /api/settings/email-config/toggle
 * Toggle email sending on or off for a provider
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
    const validationResult = toggleEmailSendingSchema.safeParse(body)
    
    if (!validationResult.success) {
      return NextResponse.json(
        { 
          error: 'Validation failed',
          details: validationResult.error.issues
        },
        { status: 400 }
      )
    }

    const { provider, enabled } = validationResult.data

    // Toggle email sending
    const service = new EmailConfigurationService()
    const updatedConfig = await service.toggleEmailSending(provider, enabled)

    if (!updatedConfig) {
      return NextResponse.json(
        { error: 'Email configuration not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      config: updatedConfig,
      message: `Email sending ${enabled ? 'enabled' : 'disabled'} successfully`
    })

  } catch (error) {
    console.error('Error toggling email sending:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}