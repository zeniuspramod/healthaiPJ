import type { TestConnectionResult, HealthCheckResult } from "../../types"
import { ExternalAPIURLs } from "@healthai/config"

/**
 * Zoom Configuration
 */
export interface ZoomConfig {
    accountId: string
    clientId: string
    clientSecret: string
    defaultMeetingSettings?: Record<string, any>
}

/**
 * Zoom Provider Integration
 * Popular video conferencing platform
 */
export class ZoomProvider {
    private config: ZoomConfig
    private baseUrl = ExternalAPIURLs.zoom.api
    private accessToken: string | null = null
    private tokenExpiry: number = 0

    constructor(config: ZoomConfig) {
        this.config = config
    }

    /**
     * Get OAuth access token
     */
    private async getAccessToken(): Promise<string> {
        // Return cached token if still valid
        if (this.accessToken && Date.now() < this.tokenExpiry) {
            return this.accessToken
        }

        try {
            const auth = Buffer.from(`${this.config.clientId}:${this.config.clientSecret}`).toString("base64")

            const response = await fetch(`${ExternalAPIURLs.zoom.oauth}?grant_type=account_credentials&account_id=${this.config.accountId}`, {
                method: "POST",
                headers: {
                    "Authorization": `Basic ${auth}`,
                    "Content-Type": "application/x-www-form-urlencoded",
                },
            })

            if (!response.ok) {
                throw new Error("Failed to get access token")
            }

            const data = await response.json()
            this.accessToken = data.access_token
            this.tokenExpiry = Date.now() + (data.expires_in - 60) * 1000 // Refresh 1 min before expiry

            if (!this.accessToken) {
                throw new Error("Failed to retrieve access token")
            }

            return this.accessToken
        } catch (error: any) {
            throw new Error(`OAuth authentication failed: ${error.message}`)
        }
    }

    /**
     * Test connection to Zoom API
     */
    async testConnection(): Promise<TestConnectionResult> {
        const startTime = Date.now()

        try {
            const token = await this.getAccessToken()

            // Test with getting user info
            const response = await fetch(`${this.baseUrl}/users/me`, {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`,
                },
            })

            const latency = Date.now() - startTime

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    message: error.message || "Failed to connect to Zoom",
                    latency,
                }
            }

            const data = await response.json()

            return {
                success: true,
                message: "Successfully connected to Zoom",
                latency,
                details: {
                    accountId: this.config.accountId,
                    userEmail: data.email,
                    userName: data.first_name + " " + data.last_name,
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
     * Health check for Zoom API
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
     * Create a Zoom meeting
     */
    async createMeeting(
        topic: string,
        startTime: Date,
        duration: number,
        settings?: Record<string, any>
    ): Promise<{ success: boolean; meetingId?: string; joinUrl?: string; error?: string; meetingData?: any }> {
        try {
            const token = await this.getAccessToken()

            const meetingData = {
                topic,
                type: 2, // Scheduled meeting
                start_time: startTime.toISOString(),
                duration, // in minutes
                timezone: "UTC",
                settings: {
                    host_video: true,
                    participant_video: true,
                    join_before_host: false,
                    mute_upon_entry: true,
                    waiting_room: true,
                    audio: "both",
                    auto_recording: "none",
                    ...this.config.defaultMeetingSettings,
                    ...settings,
                },
            }

            const response = await fetch(`${this.baseUrl}/users/me/meetings`, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(meetingData),
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.message || "Failed to create meeting",
                }
            }

            const data = await response.json()

            return {
                success: true,
                meetingId: data.id.toString(),
                joinUrl: data.join_url,
                meetingData: data,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Meeting creation failed",
            }
        }
    }

    /**
     * Get meeting details
     */
    async getMeeting(meetingId: string): Promise<{ success: boolean; meeting?: any; error?: string }> {
        try {
            const token = await this.getAccessToken()

            const response = await fetch(`${this.baseUrl}/meetings/${meetingId}`, {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`,
                },
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.message || "Failed to get meeting",
                }
            }

            const data = await response.json()

            return {
                success: true,
                meeting: data,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Meeting retrieval failed",
            }
        }
    }

    /**
     * Delete a meeting
     */
    async deleteMeeting(meetingId: string): Promise<{ success: boolean; error?: string }> {
        try {
            const token = await this.getAccessToken()

            const response = await fetch(`${this.baseUrl}/meetings/${meetingId}`, {
                method: "DELETE",
                headers: {
                    "Authorization": `Bearer ${token}`,
                },
            })

            if (!response.ok && response.status !== 204) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.message || "Failed to delete meeting",
                }
            }

            return {
                success: true,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Meeting deletion failed",
            }
        }
    }

    /**
     * Update meeting
     */
    async updateMeeting(
        meetingId: string,
        updates: {
            topic?: string
            startTime?: Date
            duration?: number
            settings?: Record<string, any>
        }
    ): Promise<{ success: boolean; error?: string }> {
        try {
            const token = await this.getAccessToken()

            const updateData: any = {}

            if (updates.topic) updateData.topic = updates.topic
            if (updates.startTime) updateData.start_time = updates.startTime.toISOString()
            if (updates.duration) updateData.duration = updates.duration
            if (updates.settings) updateData.settings = updates.settings

            const response = await fetch(`${this.baseUrl}/meetings/${meetingId}`, {
                method: "PATCH",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(updateData),
            })

            if (!response.ok && response.status !== 204) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.message || "Failed to update meeting",
                }
            }

            return {
                success: true,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Meeting update failed",
            }
        }
    }
}

/**
 * Create Zoom provider instance
 */
export function createZoomProvider(config: ZoomConfig): ZoomProvider {
    return new ZoomProvider(config)
}
