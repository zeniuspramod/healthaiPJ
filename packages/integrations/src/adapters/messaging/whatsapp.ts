import type { WhatsAppConfig, TestConnectionResult, HealthCheckResult } from "../../types"

/**
 * WhatsApp Business API Provider Integration
 */
export class WhatsAppProvider {
    private config: WhatsAppConfig

    constructor(config: WhatsAppConfig) {
        this.config = config
    }

    /**
     * Test connection to WhatsApp Business API
     */
    async testConnection(): Promise<TestConnectionResult> {
        const startTime = Date.now()

        try {
            // Test by getting phone number info
            const response = await fetch(
                `https://graph.facebook.com/v18.0/${this.config.phoneNumberId}`,
                {
                    method: "GET",
                    headers: {
                        "Authorization": `Bearer ${this.config.accessToken}`,
                    },
                }
            )

            const latency = Date.now() - startTime

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    message: error.error?.message || "Failed to connect to WhatsApp",
                    latency,
                }
            }

            const data = await response.json()

            return {
                success: true,
                message: "Successfully connected to WhatsApp Business API",
                latency,
                details: {
                    phoneNumber: data.display_phone_number,
                    verifiedName: data.verified_name,
                    qualityRating: data.quality_rating,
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
     * Health check for WhatsApp API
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
     * Send text message via WhatsApp
     */
    async sendMessage(to: string, message: string): Promise<{ success: boolean; messageId?: string; error?: string }> {
        try {
            const response = await fetch(
                `https://graph.facebook.com/v18.0/${this.config.phoneNumberId}/messages`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${this.config.accessToken}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        messaging_product: "whatsapp",
                        to: to,
                        type: "text",
                        text: { body: message },
                    }),
                }
            )

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.error?.message || "Failed to send message",
                }
            }

            const data = await response.json()

            return {
                success: true,
                messageId: data.messages?.[0]?.id,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Message send failed",
            }
        }
    }

    /**
     * Send template message via WhatsApp
     */
    async sendTemplateMessage(
        to: string,
        templateName: string,
        languageCode: string = "en",
        components?: any[]
    ): Promise<{ success: boolean; messageId?: string; error?: string }> {
        try {
            const response = await fetch(
                `https://graph.facebook.com/v18.0/${this.config.phoneNumberId}/messages`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${this.config.accessToken}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        messaging_product: "whatsapp",
                        to: to,
                        type: "template",
                        template: {
                            name: templateName,
                            language: { code: languageCode },
                            ...(components && { components }),
                        },
                    }),
                }
            )

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.error?.message || "Failed to send template",
                }
            }

            const data = await response.json()

            return {
                success: true,
                messageId: data.messages?.[0]?.id,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Template send failed",
            }
        }
    }

    /**
     * Send media message (image, document, video, audio)
     */
    async sendMediaMessage(
        to: string,
        mediaType: "image" | "document" | "video" | "audio",
        mediaUrl: string,
        caption?: string
    ): Promise<{ success: boolean; messageId?: string; error?: string }> {
        try {
            const mediaObject: any = { link: mediaUrl }
            if (caption && (mediaType === "image" || mediaType === "video")) {
                mediaObject.caption = caption
            }

            const response = await fetch(
                `https://graph.facebook.com/v18.0/${this.config.phoneNumberId}/messages`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${this.config.accessToken}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        messaging_product: "whatsapp",
                        to: to,
                        type: mediaType,
                        [mediaType]: mediaObject,
                    }),
                }
            )

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.error?.message || "Failed to send media",
                }
            }

            const data = await response.json()

            return {
                success: true,
                messageId: data.messages?.[0]?.id,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Media send failed",
            }
        }
    }
}

/**
 * Create WhatsApp provider instance
 */
export function createWhatsAppProvider(config: WhatsAppConfig): WhatsAppProvider {
    return new WhatsAppProvider(config)
}
