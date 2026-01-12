/**
 * Centralized Session Service
 * Manages sessions across all portals with Redis caching
 */

import crypto from 'crypto'
import { getRedisClient } from '../infrastructure/redis-client'
import { getSessionConfig } from './session-config'
import type {
    PortalType,
    SessionData,
    CreateSessionParams,
    PortalAdapter
} from './session-types'

export class SessionService {
    private adapters: Map<PortalType, PortalAdapter>

    constructor() {
        this.adapters = new Map()
    }

    /**
     * Register a portal adapter
     */
    registerAdapter(portal: PortalType, adapter: PortalAdapter): void {
        this.adapters.set(portal, adapter)
    }

    /**
     * Create session for any portal
     */
    async createSession(params: CreateSessionParams): Promise<SessionData> {
        const adapter = this.getAdapter(params.portal)
        const config = getSessionConfig(params.portal)

        // Portal-specific session creation
        const session = await adapter.createSession(params, config)

        // Cache in Redis
        await this.cacheSession(session)

        // Log activity
        await adapter.logActivity({
            sessionId: session.id,
            action: 'login',
            ipAddress: params.ipAddress,
            userAgent: params.userAgent
        })

        return session
    }

    /**
     * Validate session (works for all portals)
     */
    async validateSession(
        sessionToken: string,
        portal: PortalType,
        tenantId?: string
    ): Promise<SessionData> {
        // Try cache first
        const cached = await this.getCachedSession(sessionToken)
        if (cached) {
            await this.updateActivity(cached.id, portal, tenantId)
            return cached
        }

        // Fallback to database
        const adapter = this.getAdapter(portal)
        const session = await adapter.validateSession(sessionToken, tenantId)

        // Cache for next time
        await this.cacheSession(session)

        // Update activity
        await this.updateActivity(session.id, portal, tenantId)

        return session
    }

    /**
     * Revoke session (works for all portals)
     */
    async revokeSession(
        sessionId: string,
        portal: PortalType,
        reason: string,
        tenantId?: string,
        sessionToken?: string
    ): Promise<void> {
        const adapter = this.getAdapter(portal)
        await adapter.revokeSession(sessionId, reason, tenantId)

        // Remove from cache
        if (sessionToken) {
            await this.invalidateSessionCache(sessionToken)
        }
    }

    /**
     * Revoke all user sessions
     */
    async revokeAllUserSessions(
        userId: string,
        portal: PortalType,
        reason: string,
        tenantId?: string
    ): Promise<number> {
        const adapter = this.getAdapter(portal)
        // Note: This won't clear Redis caches for all sessions immediately as we don't track all tokens
        // logic should be added to adapter to return revoked tokens if strict immediate invalidation is needed
        return await adapter.revokeAllUserSessions(userId, reason, tenantId)
    }

    /**
     * Refresh token
     */
    async refreshSession(
        refreshToken: string,
        portal: PortalType,
        tenantId?: string
    ): Promise<SessionData> {
        const adapter = this.getAdapter(portal)
        const session = await adapter.refreshSession(refreshToken, tenantId)

        // Update cache
        await this.cacheSession(session)

        return session
    }

    /**
     * Generate secure token
     */
    generateToken(): string {
        return crypto.randomBytes(32).toString('hex')
    }

    /**
     * Private helper methods
     */
    private getAdapter(portal: PortalType): PortalAdapter {
        const adapter = this.adapters.get(portal)
        if (!adapter) {
            throw new Error(`No adapter registered for portal: ${portal}`)
        }
        return adapter
    }

    private async cacheSession(session: SessionData): Promise<void> {
        try {
            const redis = getRedisClient()
            if (redis.status !== 'ready') return

            const ttl = Math.floor((session.expiresAt.getTime() - Date.now()) / 1000)

            if (ttl > 0) {
                await redis.setex(
                    `session:${session.sessionToken}`,
                    ttl,
                    JSON.stringify(session)
                )
            }
        } catch (error) {
            console.error('Failed to cache session:', error)
            // Don't throw - caching is optional
        }
    }

    private async getCachedSession(sessionToken: string): Promise<SessionData | null> {
        try {
            const redis = getRedisClient()
            if (redis.status !== 'ready') return null

            const cached = await redis.get(`session:${sessionToken}`)

            if (cached) {
                return JSON.parse(cached)
            }
        } catch (error) {
            console.error('Failed to get cached session:', error)
        }

        return null
    }

    private async invalidateSessionCache(sessionToken: string): Promise<void> {
        try {
            const redis = getRedisClient()
            if (redis.status !== 'ready') return

            await redis.del(`session:${sessionToken}`)
            console.log(`Debug: Invalidated Redis cache for token: ${sessionToken.substring(0, 10)}...`)
        } catch (error) {
            console.error('Failed to invalidate session cache:', error)
        }
    }

    private async updateActivity(
        sessionId: string,
        portal: PortalType,
        tenantId?: string
    ): Promise<void> {
        try {
            const adapter = this.getAdapter(portal)
            await adapter.updateActivity(sessionId, tenantId)
        } catch (error) {
            console.error('Failed to update activity:', error)
            // Don't throw - activity update is non-critical
        }
    }
}

// Singleton instance
let sessionServiceInstance: SessionService | null = null

export function getSessionService(): SessionService {
    if (!sessionServiceInstance) {
        sessionServiceInstance = new SessionService()
    }
    return sessionServiceInstance
}
