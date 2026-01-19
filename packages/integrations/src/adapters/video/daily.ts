import type { DailyConfig, TestConnectionResult, HealthCheckResult } from "../../types"
import { ExternalAPIURLs } from "@healthai/config"

/**
 * Daily.co Video Conferencing Provider Integration
 */
export class DailyProvider {
    private config: DailyConfig
    private baseUrl: string = ExternalAPIURLs.daily.api

    constructor(config: DailyConfig) {
        this.config = config
    }

    /**
     * Test connection to Daily.co API
     */
    async testConnection(): Promise<TestConnectionResult> {
        const startTime = Date.now()

        try {
            // Test by listing rooms (with limit 1)
            const response = await fetch(`${this.baseUrl}/rooms?limit=1`, {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${this.config.apiKey}`,
                },
            })

            const latency = Date.now() - startTime

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    message: error.error || "Failed to connect to Daily.co",
                    latency,
                }
            }

            const data = await response.json()

            return {
                success: true,
                message: "Successfully connected to Daily.co",
                latency,
                details: {
                    totalRooms: data.total_count || 0,
                    domain: this.config.domain,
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
     * Health check for Daily.co API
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
     * Create a new video room
     */
    async createRoom(options?: {
        name?: string
        privacy?: "public" | "private"
        properties?: {
            maxParticipants?: number
            enableChat?: boolean
            enableScreenshare?: boolean
            enableRecording?: boolean
            autoStartRecording?: boolean
            exp?: number // Unix timestamp for expiration
        }
    }): Promise<{ success: boolean; room?: any; error?: string }> {
        try {
            const response = await fetch(`${this.baseUrl}/rooms`, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${this.config.apiKey}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    ...(options?.name && { name: options.name }),
                    privacy: options?.privacy || "private",
                    properties: {
                        ...this.config.defaultRoomProperties,
                        ...(options?.properties?.maxParticipants && { max_participants: options.properties.maxParticipants }),
                        ...(options?.properties?.enableChat !== undefined && { enable_chat: options.properties.enableChat }),
                        ...(options?.properties?.enableScreenshare !== undefined && { enable_screenshare: options.properties.enableScreenshare }),
                        ...(options?.properties?.enableRecording !== undefined && { enable_recording: options.properties.enableRecording ? 'cloud' : false }),
                        //...(options?.properties?.autoStartRecording !== undefined && { autostart_recording: options.properties.autoStartRecording }),
                        ...(options?.properties?.exp && { exp: options.properties.exp }),
                    },
                }),
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.error || "Failed to create room",
                }
            }

            const data = await response.json()

            return {
                success: true,
                room: {
                    id: data.id,
                    name: data.name,
                    url: data.url,
                    createdAt: data.created_at,
                    config: data.config,
                },
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Room creation failed",
            }
        }
    }

    /**
     * Get room information
     */
    async getRoom(roomName: string): Promise<{ success: boolean; room?: any; error?: string }> {
        try {
            const response = await fetch(`${this.baseUrl}/rooms/${roomName}`, {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${this.config.apiKey}`,
                },
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.error || "Failed to get room",
                }
            }

            const data = await response.json()

            return {
                success: true,
                room: data,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Failed to get room info",
            }
        }
    }

    /**
     * Delete a room
     */
    async deleteRoom(roomName: string): Promise<{ success: boolean; error?: string }> {
        try {
            const response = await fetch(`${this.baseUrl}/rooms/${roomName}`, {
                method: "DELETE",
                headers: {
                    "Authorization": `Bearer ${this.config.apiKey}`,
                },
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.error || "Failed to delete room",
                }
            }

            return {
                success: true,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Room deletion failed",
            }
        }
    }

    /**
     * Create a meeting token for a participant
     */
    async createMeetingToken(
        roomName: string,
        options?: {
            userName?: string
            isOwner?: boolean
            enableScreenshare?: boolean
            enableRecording?: boolean
            exp?: number // Unix timestamp for expiration
        }
    ): Promise<{ success: boolean; token?: string; error?: string }> {
        try {
            const response = await fetch(`${this.baseUrl}/meeting-tokens`, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${this.config.apiKey}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    properties: {
                        room_name: roomName,
                        ...(options?.userName && { user_name: options.userName }),
                        ...(options?.isOwner !== undefined && { is_owner: options.isOwner }),
                        ...(options?.enableScreenshare !== undefined && {
                            enable_screenshare: options.enableScreenshare
                        }),
                        ...(options?.enableRecording !== undefined && {
                            enable_recording: options.enableRecording ? 'cloud' : false
                        }),
                        ...(options?.exp && { exp: options.exp }),
                    },
                }),
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.error || "Failed to create meeting token",
                }
            }

            const data = await response.json()

            return {
                success: true,
                token: data.token,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Token creation failed",
            }
        }
    }

    /**
     * List all rooms
     */
    async listRooms(options?: {
        limit?: number
        endingBefore?: string
        startingAfter?: string
    }): Promise<{ success: boolean; rooms?: any[]; error?: string }> {
        try {
            const params = new URLSearchParams()
            if (options?.limit) params.append("limit", options.limit.toString())
            if (options?.endingBefore) params.append("ending_before", options.endingBefore)
            if (options?.startingAfter) params.append("starting_after", options.startingAfter)

            const response = await fetch(`${this.baseUrl}/rooms?${params.toString()}`, {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${this.config.apiKey}`,
                },
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.error || "Failed to list rooms",
                }
            }

            const data = await response.json()

            return {
                success: true,
                rooms: data.data || [],
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Failed to list rooms",
            }
        }
    }
}

/**
 * Create Daily.co provider instance
 */
export function createDailyProvider(config: DailyConfig): DailyProvider {
    return new DailyProvider(config)
}
