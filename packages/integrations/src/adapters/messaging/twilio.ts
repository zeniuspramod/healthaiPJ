import type { TwilioConfig, TestConnectionResult, HealthCheckResult } from "../../types"

/**
 * Twilio Provider Integration
 */
export class TwilioProvider {
    private config: TwilioConfig

    constructor(config: TwilioConfig) {
        this.config = config
    }

    /**
     * Test connection to Twilio API
     */
    async testConnection(): Promise<TestConnectionResult> {
        const startTime = Date.now()

        try {
            const auth = Buffer.from(`${this.config.accountSid}:${this.config.authToken}`).toString("base64")

            const response = await fetch(
                `https://api.twilio.com/2010-04-01/Accounts/${this.config.accountSid}.json`,
                {
                    method: "GET",
                    headers: {
                        "Authorization": `Basic ${auth}`,
                    },
                }
            )

            const latency = Date.now() - startTime

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    message: error.message || "Failed to connect to Twilio",
                    latency,
                }
            }

            const data = await response.json()

            return {
                success: true,
                message: "Successfully connected to Twilio",
                latency,
                details: {
                    accountStatus: data.status,
                    accountType: data.type,
                },
            }
        } catch (error: any) {
            return {
                success: false,
                message: error.message || "Connection failed",
                latency: Date.now() - startTime,
            }
        }
    }

    /**
     * Health check for Twilio API
     */
    async healthCheck(): Promise<HealthCheckResult> {
        const testResult = await this.testConnection()

        return {
            status: testResult.success ? "healthy" : "down",
            message: testResult.message,
            timestamp: new Date(),
            details: {
                latency: testResult.latency,
                ...testResult.details,
            },
        }
    }

    /**
     * Send SMS using Twilio
     */
    async sendSMS(to: string, message: string): Promise<{ success: boolean; messageId?: string; error?: string }> {
        try {
            const auth = Buffer.from(`${this.config.accountSid}:${this.config.authToken}`).toString("base64")

            const body = new URLSearchParams({
                To: to,
                From: this.config.phoneNumber,
                Body: message,
            })

            const response = await fetch(
                `https://api.twilio.com/2010-04-01/Accounts/${this.config.accountSid}/Messages.json`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Basic ${auth}`,
                        "Content-Type": "application/x-www-form-urlencoded",
                    },
                    body: body.toString(),
                }
            )

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.message || "Failed to send SMS",
                }
            }

            const data = await response.json()

            return {
                success: true,
                messageId: data.sid,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "SMS send failed",
            }
        }
    }

    /**
     * Make a voice call using Twilio
     */
    async makeCall(to: string, twimlUrl: string): Promise<{ success: boolean; callId?: string; error?: string }> {
        try {
            const auth = Buffer.from(`${this.config.accountSid}:${this.config.authToken}`).toString("base64")

            const body = new URLSearchParams({
                To: to,
                From: this.config.phoneNumber,
                Url: twimlUrl,
            })

            const response = await fetch(
                `https://api.twilio.com/2010-04-01/Accounts/${this.config.accountSid}/Calls.json`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Basic ${auth}`,
                        "Content-Type": "application/x-www-form-urlencoded",
                    },
                    body: body.toString(),
                }
            )

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.message || "Failed to make call",
                }
            }

            const data = await response.json()

            return {
                success: true,
                callId: data.sid,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Call failed",
            }
        }
    }
    /**
     * Create TwiML for Voice Stream
     * Used to connect a call to a WebSocket stream (e.g. for Voice AI)
     */
    createVoiceStreamResponse(streamUrl: string): string {
        return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Connect>
        <Stream url="${streamUrl}">
            <Parameter name="a" value="b" />
        </Stream>
    </Connect>
</Response>`;
    }
}

/**
 * Create Twilio provider instance
 */
export function createTwilioProvider(config: TwilioConfig): TwilioProvider {
    return new TwilioProvider(config)
}
