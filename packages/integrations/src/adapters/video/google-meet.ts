import type { TestConnectionResult, HealthCheckResult } from "../../types"
import { ExternalAPIURLs } from "@healthai/config"

/**
 * Google Meet Configuration
 */
export interface GoogleMeetConfig {
    serviceAccountEmail: string
    privateKey: string
    calendarId: string
}

/**
 * Google Meet Provider Integration
 * Video conferencing via Google Calendar
 */
export class GoogleMeetProvider {
    private config: GoogleMeetConfig
    private accessToken: string | null = null
    private tokenExpiry: number = 0

    constructor(config: GoogleMeetConfig) {
        this.config = config
    }

    /**
     * Get OAuth access token using service account
     */
    private async getAccessToken(): Promise<string> {
        // Return cached token if still valid
        if (this.accessToken && Date.now() < this.tokenExpiry) {
            return this.accessToken
        }

        try {
            const crypto = require("crypto")

            // Create JWT
            const now = Math.floor(Date.now() / 1000)
            const header = {
                alg: "RS256",
                typ: "JWT",
            }

            const payload = {
                iss: this.config.serviceAccountEmail,
                scope: ExternalAPIURLs.google.scopes.calendar,
                aud: ExternalAPIURLs.google.oauth,
                exp: now + 3600,
                iat: now,
            }

            const base64Url = (str: string) => {
                return Buffer.from(str).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "")
            }

            const headerEncoded = base64Url(JSON.stringify(header))
            const payloadEncoded = base64Url(JSON.stringify(payload))
            const signatureInput = `${headerEncoded}.${payloadEncoded}`

            const sign = crypto.createSign("RSA-SHA256")
            sign.update(signatureInput)
            const signature = sign.sign(this.config.privateKey, "base64")
            const signatureEncoded = signature.replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "")

            const jwt = `${signatureInput}.${signatureEncoded}`

            // Exchange JWT for access token
            const response = await fetch(ExternalAPIURLs.google.oauth, {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded",
                },
                body: new URLSearchParams({
                    grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
                    assertion: jwt,
                }).toString(),
            })

            if (!response.ok) {
                throw new Error("Failed to get access token")
            }

            const data = await response.json()
            this.accessToken = data.access_token
            this.tokenExpiry = Date.now() + (data.expires_in - 60) * 1000


            if (!this.accessToken) {
                throw new Error("Failed to retrieve access token")
            }

            return this.accessToken
        } catch (error: any) {
            throw new Error(`OAuth authentication failed: ${error.message}`)
        }
    }

    /**
     * Test connection to Google Calendar API
     */
    async testConnection(): Promise<TestConnectionResult> {
        const startTime = Date.now()

        try {
            const token = await this.getAccessToken()

            // Test with getting calendar details
            const response = await fetch(
                `${ExternalAPIURLs.google.calendar}/calendars/${encodeURIComponent(this.config.calendarId)}`,
                {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            )

            const latency = Date.now() - startTime

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    message: error.error?.message || "Failed to connect to Google Calendar",
                    latency,
                }
            }

            const data = await response.json()

            return {
                success: true,
                message: "Successfully connected to Google Meet",
                latency,
                details: {
                    calendarId: this.config.calendarId,
                    calendarSummary: data.summary,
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
     * Health check for Google Meet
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
     * Create a meeting
     */
    async createMeeting(
        summary: string,
        startTime: Date,
        duration: number,
        attendees?: string[]
    ): Promise<{ success: boolean; meetingId?: string; meetLink?: string; error?: string; eventData?: any }> {
        try {
            const token = await this.getAccessToken()

            const endTime = new Date(startTime.getTime() + duration * 60000)

            const eventData: any = {
                summary,
                start: {
                    dateTime: startTime.toISOString(),
                    timeZone: "UTC",
                },
                end: {
                    dateTime: endTime.toISOString(),
                    timeZone: "UTC",
                },
                conferenceData: {
                    createRequest: {
                        requestId: `meet-${Date.now()}`,
                        conferenceSolutionKey: {
                            type: "hangoutsMeet",
                        },
                    },
                },
            }

            if (attendees && attendees.length > 0) {
                eventData.attendees = attendees.map((email) => ({ email }))
            }

            const response = await fetch(
                `${ExternalAPIURLs.google.calendar}/calendars/${encodeURIComponent(this.config.calendarId)}/events?conferenceDataVersion=1`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(eventData),
                }
            )

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.error?.message || "Failed to create meeting",
                }
            }

            const data = await response.json()

            return {
                success: true,
                meetingId: data.id,
                meetLink: data.conferenceData?.entryPoints?.[0]?.uri || data.hangoutLink,
                eventData: data,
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
    async getMeeting(eventId: string): Promise<{ success: boolean; event?: any; error?: string }> {
        try {
            const token = await this.getAccessToken()

            const response = await fetch(
                `${ExternalAPIURLs.google.calendar}/calendars/${encodeURIComponent(this.config.calendarId)}/events/${eventId}`,
                {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            )

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.error?.message || "Failed to get meeting",
                }
            }

            const data = await response.json()

            return {
                success: true,
                event: data,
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
    async deleteMeeting(eventId: string): Promise<{ success: boolean; error?: string }> {
        try {
            const token = await this.getAccessToken()

            const response = await fetch(
                `${ExternalAPIURLs.google.calendar}/calendars/${encodeURIComponent(this.config.calendarId)}/events/${eventId}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            )

            if (!response.ok && response.status !== 204) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.error?.message || "Failed to delete meeting",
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
}

/**
 * Create Google Meet provider instance
 */
export function createGoogleMeetProvider(config: GoogleMeetConfig): GoogleMeetProvider {
    return new GoogleMeetProvider(config)
}
