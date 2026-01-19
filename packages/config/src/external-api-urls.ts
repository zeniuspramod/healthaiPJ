/**
 * Centralized External API URLs Configuration
 * 
 * This file contains all external third-party API URLs used across the platform.
 * Centralizing these URLs makes them:
 * - Easy to update if APIs change
 * - Easy to mock for testing
 * - Easy to override for different environments
 * - Self-documenting
 * 
 * @example
 * import { ExternalAPIURLs } from '@healthai/config'
 * 
 * const zoomApiUrl = ExternalAPIURLs.zoom.api
 * // Instead of: const zoomApiUrl = 'https://api.zoom.us/v2'
 */
export class ExternalAPIURLs {
    // ═══════════════════════════════════════════════════════════
    // VIDEO CONFERENCING APIs
    // ═══════════════════════════════════════════════════════════

    /**
     * Zoom API URLs
     */
    static get zoom() {
        return {
            api: 'https://api.zoom.us/v2',
            oauth: 'https://zoom.us/oauth/token'
        }
    }

    /**
     * Google Meet / Calendar API URLs
     */
    static get google() {
        return {
            calendar: 'https://www.googleapis.com/calendar/v3',
            oauth: 'https://oauth2.googleapis.com/token',
            scopes: {
                calendar: 'https://www.googleapis.com/auth/calendar'
            }
        }
    }

    /**
     * Daily.co Video API URLs
     */
    static get daily() {
        return {
            api: 'https://api.daily.co/v1'
        }
    }

    // ═══════════════════════════════════════════════════════════
    // VOICE / AI APIs
    // ═══════════════════════════════════════════════════════════

    /**
     * Deepgram Voice AI API URLs
     */
    static get deepgram() {
        return {
            api: 'https://api.deepgram.com/v1',
            agent: 'wss://agent.deepgram.com/v1/agent/converse'
        }
    }

    // ═══════════════════════════════════════════════════════════
    // HELPER METHODS
    // ═══════════════════════════════════════════════════════════

    /**
     * Get all configured external APIs
     * Useful for documentation and debugging
     */
    static getAllAPIs() {
        return {
            zoom: this.zoom,
            google: this.google,
            daily: this.daily,
            deepgram: this.deepgram
        }
    }

    /**
     * Validate that all URLs are accessible (for health checks)
     * This is a placeholder - implement actual health checks as needed
     */
    static async validateAll(): Promise<{ api: string; accessible: boolean }[]> {
        const apis = this.getAllAPIs()
        const results: { api: string; accessible: boolean }[] = []

        // This is a basic check - you can enhance it with actual HTTP requests
        for (const [name, urls] of Object.entries(apis)) {
            for (const [key, url] of Object.entries(urls)) {
                if (typeof url === 'string' && url.startsWith('http')) {
                    results.push({
                        api: `${name}.${key}`,
                        accessible: true // Placeholder - implement actual check
                    })
                }
            }
        }

        return results
    }
}
