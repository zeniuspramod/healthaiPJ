import type { TelegramConfig, TestConnectionResult, HealthCheckResult } from "../../types"

/**
 * Telegram Bot API Provider Integration
 */
export class TelegramProvider {
    private config: TelegramConfig
    private baseUrl: string

    constructor(config: TelegramConfig) {
        this.config = config
        this.baseUrl = `https://api.telegram.org/bot${config.botToken}`
    }

    /**
     * Test connection to Telegram Bot API
     */
    async testConnection(): Promise<TestConnectionResult> {
        const startTime = Date.now()

        try {
            const response = await fetch(`${this.baseUrl}/getMe`, {
                method: "GET",
            })

            const latency = Date.now() - startTime

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    message: error.description || "Failed to connect to Telegram",
                    latency,
                }
            }

            const data = await response.json()

            if (!data.ok) {
                return {
                    success: false,
                    message: data.description || "Bot authentication failed",
                    latency,
                }
            }

            return {
                success: true,
                message: "Successfully connected to Telegram Bot API",
                latency,
                details: {
                    botId: data.result.id,
                    botUsername: data.result.username,
                    botName: data.result.first_name,
                    canJoinGroups: data.result.can_join_groups,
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
     * Health check for Telegram API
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
     * Send text message via Telegram
     */
    async sendMessage(
        chatId: string | number,
        text: string,
        options?: {
            parseMode?: "Markdown" | "HTML"
            disableWebPagePreview?: boolean
            replyToMessageId?: number
        }
    ): Promise<{ success: boolean; messageId?: number; error?: string }> {
        try {
            const response = await fetch(`${this.baseUrl}/sendMessage`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    chat_id: chatId,
                    text: text,
                    ...(options?.parseMode && { parse_mode: options.parseMode }),
                    ...(options?.disableWebPagePreview && { disable_web_page_preview: true }),
                    ...(options?.replyToMessageId && { reply_to_message_id: options.replyToMessageId }),
                }),
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.description || "Failed to send message",
                }
            }

            const data = await response.json()

            if (!data.ok) {
                return {
                    success: false,
                    error: data.description || "Message send failed",
                }
            }

            return {
                success: true,
                messageId: data.result.message_id,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Message send failed",
            }
        }
    }

    /**
     * Send photo via Telegram
     */
    async sendPhoto(
        chatId: string | number,
        photoUrl: string,
        caption?: string
    ): Promise<{ success: boolean; messageId?: number; error?: string }> {
        try {
            const response = await fetch(`${this.baseUrl}/sendPhoto`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    chat_id: chatId,
                    photo: photoUrl,
                    ...(caption && { caption }),
                }),
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.description || "Failed to send photo",
                }
            }

            const data = await response.json()

            return {
                success: true,
                messageId: data.result.message_id,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Photo send failed",
            }
        }
    }

    /**
     * Send document via Telegram
     */
    async sendDocument(
        chatId: string | number,
        documentUrl: string,
        caption?: string
    ): Promise<{ success: boolean; messageId?: number; error?: string }> {
        try {
            const response = await fetch(`${this.baseUrl}/sendDocument`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    chat_id: chatId,
                    document: documentUrl,
                    ...(caption && { caption }),
                }),
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.description || "Failed to send document",
                }
            }

            const data = await response.json()

            return {
                success: true,
                messageId: data.result.message_id,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Document send failed",
            }
        }
    }

    /**
     * Set webhook URL for receiving updates
     */
    async setWebhook(url: string): Promise<{ success: boolean; error?: string }> {
        try {
            const response = await fetch(`${this.baseUrl}/setWebhook`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    url: url,
                }),
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.description || "Failed to set webhook",
                }
            }

            const data = await response.json()

            return {
                success: data.ok,
                error: data.ok ? undefined : data.description,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Webhook setup failed",
            }
        }
    }

    /**
     * Get webhook info
     */
    async getWebhookInfo(): Promise<{ success: boolean; info?: any; error?: string }> {
        try {
            const response = await fetch(`${this.baseUrl}/getWebhookInfo`, {
                method: "GET",
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.description || "Failed to get webhook info",
                }
            }

            const data = await response.json()

            return {
                success: data.ok,
                info: data.result,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Failed to get webhook info",
            }
        }
    }
}

/**
 * Create Telegram provider instance
 */
export function createTelegramProvider(config: TelegramConfig): TelegramProvider {
    return new TelegramProvider(config)
}
