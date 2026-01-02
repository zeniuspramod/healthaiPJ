import { NextRequest, NextResponse } from 'next/server'
import { WhatsAppBotService } from '@healthai/services'
import { getDiagnosticTenantContext } from '@/lib/middleware/tenant-context'

/**
 * WhatsApp Webhook Handler
 * Receives incoming messages from WhatsApp Business API
 */
export async function POST(req: NextRequest) {
    try {
        const body = await req.json()

        console.log('[WhatsApp Webhook] Received:', JSON.stringify(body, null, 2))

        // Extract message from WhatsApp webhook payload
        const entry = body.entry?.[0]
        const change = entry?.changes?.[0]
        const value = change?.value
        const messages = value?.messages

        if (!messages || messages.length === 0) {
            return NextResponse.json({ status: 'no_message' })
        }

        const message = messages[0]

        // Get tenant context from session
        const context = await getDiagnosticTenantContext()

        if (!context) {
            console.error('[WhatsApp Webhook] No tenant context found')
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            )
        }

        // Process the incoming message
        await WhatsAppBotService.handleIncomingMessage(context.tenantId, {
            from: message.from,
            messageId: message.id,
            type: message.type,
            text: message.text?.body,
            timestamp: message.timestamp
        })

        return NextResponse.json({ status: 'ok' })
    } catch (error) {
        console.error('[WhatsApp Webhook] Error:', error)
        return NextResponse.json(
            { error: 'Internal error' },
            { status: 500 }
        )
    }
}

/**
 * WhatsApp Webhook Verification
 * Required by WhatsApp to verify the webhook endpoint
 */
export async function GET(req: NextRequest) {
    try {
        const mode = req.nextUrl.searchParams.get('hub.mode')
        const token = req.nextUrl.searchParams.get('hub.verify_token')
        const challenge = req.nextUrl.searchParams.get('hub.challenge')

        if (mode !== 'subscribe' || !token) {
            return NextResponse.json(
                { error: 'Invalid verification request' },
                { status: 400 }
            )
        }

        // Get tenant context from session
        const context = await getDiagnosticTenantContext()

        if (!context) {
            console.error('[WhatsApp Webhook] No tenant context for verification')
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            )
        }

        // Get WhatsApp integration configuration from database
        const { IntegrationConfigurationService } = await import('@healthai/services')
        const whatsappIntegration = await IntegrationConfigurationService.getIntegration(
            context.tenantId,
            'whatsapp'
        )

        if (!whatsappIntegration) {
            console.error('[WhatsApp Webhook] No WhatsApp integration configured')
            return NextResponse.json(
                { error: 'WhatsApp integration not configured' },
                { status: 403 }
            )
        }

        // Get verify token from encrypted configuration
        const config = whatsappIntegration.config as any
        const verifyToken = config.verifyToken || config.verify_token

        if (!verifyToken) {
            console.error('[WhatsApp Webhook] No verify token in configuration')
            return NextResponse.json(
                { error: 'Verify token not configured' },
                { status: 403 }
            )
        }

        if (token === verifyToken) {
            console.log('[WhatsApp Webhook] Verified successfully')
            return new NextResponse(challenge)
        }

        console.error('[WhatsApp Webhook] Verification failed - token mismatch')
        return NextResponse.json(
            { error: 'Forbidden' },
            { status: 403 }
        )
    } catch (error) {
        console.error('[WhatsApp Webhook] Verification error:', error)
        return NextResponse.json(
            { error: 'Internal error' },
            { status: 500 }
        )
    }
}
