import { NextRequest, NextResponse } from 'next/server'
import { PlatformIntegrationService } from '@healthai/services'

export async function GET(req: NextRequest) {
    const searchParams = req.nextUrl.searchParams
    const email = searchParams.get('email')

    if (!email) {
        return NextResponse.json({ error: 'Email required' }, { status: 400 })
    }

    try {
        console.log('[Debug] Testing Platform Email Integration...')

        // 1. Check if provider exists
        const provider = await PlatformIntegrationService.getEmailProvider()
        if (!provider) {
            return NextResponse.json({
                success: false,
                error: 'No email provider found via PlatformIntegrationService.getEmailProvider()'
            })
        }

        console.log('[Debug] Provider found:', provider.constructor.name)

        // 2. Try sending
        const result = await PlatformIntegrationService.sendEmail({
            to: email,
            subject: 'Debug Test Email',
            html: '<p>This is a test email to verify Platform Integration from Auth Gateway.</p>',
            text: 'This is a test email to verify Platform Integration from Auth Gateway.'
        })

        return NextResponse.json({
            success: true,
            provider: provider.constructor.name,
            result
        })

    } catch (error: any) {
        console.error('[Debug] Email Test Failed:', error)
        return NextResponse.json({
            success: false,
            error: error.message,
            stack: error.stack
        }, { status: 500 })
    }
}
