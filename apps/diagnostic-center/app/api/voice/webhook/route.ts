
import { NextRequest, NextResponse } from 'next/server';
import { createTwilioProvider } from '@healthai/integrations/src/adapters/messaging/twilio';
import { getDiagnosticTenantContext } from '@healthai/database';

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();
        const calledTo = formData.get('To')?.toString();
        const caller = formData.get('From')?.toString();

        // Check for tenantId in headers (from middleware) or query params
        const headersList = req.headers;
        const tenantIdFromHeader = headersList.get('x-tenant-id');
        const searchParams = req.nextUrl.searchParams;
        const tenantIdFromQuery = searchParams.get('tenantId');

        const tenantId = tenantIdFromHeader || tenantIdFromQuery;

        if (!tenantId) {
            console.error('[Webhook] Missing tenantId in request');
            return new NextResponse(`<Response><Say>System configuration error. Tenant ID missing.</Say></Response>`, {
                headers: { 'Content-Type': 'text/xml' }
            });
        }

        const { db } = await getDiagnosticTenantContext(tenantId);

        // Verify Master Agent is Active
        const { AgentService } = await import('@healthai/services');

        let masterAgent;
        try {
            masterAgent = await AgentService.getMasterAgent(tenantId);
        } catch (error) {
            console.error('[Webhook] No master agent found for tenant:', tenantId);
            return new NextResponse(`<Response><Say>The voice agent is currently unavailable.</Say></Response>`, {
                headers: { 'Content-Type': 'text/xml' }
            });
        }

        if (!masterAgent.isActive) {
            console.error('[Webhook] Master agent is inactive for tenant:', tenantId);
            return new NextResponse(`<Response><Say>The voice agent is currently unavailable.</Say></Response>`, {
                headers: { 'Content-Type': 'text/xml' }
            });
        }

        // Create TwiML to Connect to Stream
        // For local dev, this host needs to be the ngrok URL for the Voice Server
        // We can pass it in ENV or derive it
        const NGROK_URL = process.env.VOICE_SERVER_PUBLIC_URL?.replace(/^http/, 'ws');

        if (!NGROK_URL) {
            return new NextResponse(`<Response><Say>System configuration error. Voice server URL missing.</Say></Response>`, {
                headers: { 'Content-Type': 'text/xml' }
            });
        }

        const streamUrl = `${NGROK_URL}/api/voice/stream?tenantId=${tenantId}`;

        const twilio = createTwilioProvider({
            accountSid: process.env.TWILIO_ACCOUNT_SID!,
            authToken: process.env.TWILIO_AUTH_TOKEN!,
            phoneNumber: process.env.TWILIO_PHONE_NUMBER!
        });

        const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Connect>
        <Stream url="${streamUrl}">
            <Parameter name="tenantId" value="${tenantId}" />
        </Stream>
    </Connect>
</Response>`;

        return new NextResponse(twiml, {
            headers: { 'Content-Type': 'text/xml' }
        });

    } catch (error) {
        console.error("Voice Webhook Error:", error);
        return new NextResponse(`<Response><Say>An error occurred.</Say></Response>`, {
            headers: { 'Content-Type': 'text/xml' }
        });
    }
}
