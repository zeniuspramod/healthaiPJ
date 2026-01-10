
import { NextRequest, NextResponse } from 'next/server';
import { createTwilioProvider } from '@healthai/integrations/src/adapters/messaging/twilio';
import { getDiagnosticTenantContext } from '@healthai/database';

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();
        const calledTo = formData.get('To')?.toString();
        const caller = formData.get('From')?.toString();

        // We need to determine the Tenant based on the called phone number.
        // For this PoC, we will assume a fixed Tenant ID or fetch it from a mapping.
        // In a real scenario, we would lookup the TenantConfig by 'phoneNumber' if we stored it there.
        // Let's assume we are passing tenantId via a query param to the webhook or using a default for dev.
        // Or we assume the 'Host' header tells us the tenant context if using subdomains.

        // For testing, let's look for a dummy header or just 'default'
        // REALITY CHECK: Twilio webhook comes from Twilio, so no subdomain context.
        // MUST look up tenant by Phone Number.
        const tenantId = "cmk3nicog00025yk8l6rwpvxr"; // HARDCODED FOR DEV/POC - Replace with lookup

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

        console.log('[Webhook] Generated Stream URL:', streamUrl);
        console.log('[Webhook] Generated TwiML:', twiml);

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
