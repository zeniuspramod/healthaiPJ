/**
 * Hospital Portal Adapter
 * Handles session management for Hospital portal (supports shared/isolated databases)
 */

import crypto from 'crypto'
import { getHospitalTenantContext, managementDb } from '@healthai/database'
import type {
    PortalAdapter,
    CreateSessionParams,
    SessionConfig,
    SessionData,
    SessionActivityParams
} from '../session-types'

export class HospitalAdapter implements PortalAdapter {
    async createSession(
        params: CreateSessionParams,
        config: SessionConfig
    ): Promise<SessionData> {
        if (!params.tenantId) {
            throw new Error('tenantId is required for hospital portal')
        }

        const { db } = await getHospitalTenantContext(params.tenantId)

        const sessionToken = this.generateToken()
        const refreshToken = this.generateToken()

        // Check concurrent session limit
        const activeSessions = await db.session.count({
            where: {
                userId: params.userId,
                portal: 'hospital',
                isActive: true,
                expiresAt: { gt: new Date() }
            }
        })

        if (activeSessions >= config.maxConcurrentSessions) {
            // Revoke oldest session
            const oldestSession = await db.session.findFirst({
                where: {
                    userId: params.userId,
                    portal: 'hospital',
                    isActive: true
                },
                orderBy: { lastActivityAt: 'asc' }
            })

            if (oldestSession) {
                await this.revokeSession(oldestSession.id, 'max_sessions_exceeded', params.tenantId)
            }
        }

        const session = await db.session.create({
            data: {
                tenantId: params.tenantId,
                userId: params.userId,
                portal: 'hospital',
                sessionToken,
                refreshToken,
                ipAddress: params.ipAddress,
                userAgent: params.userAgent,
                deviceFingerprint: params.deviceFingerprint,
                expiresAt: new Date(Date.now() + config.accessTokenExpiry * 1000)
            },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        isActive: true
                    }
                }
            }
        })

        // Get role from auth identity since hospital schema doesn't have role on user
        const identity = await managementDb.authIdentity.findFirst({
            where: { userId: params.userId, portal: 'hospital' },
            select: { role: true }
        })

        return this.toSessionData(session, params.tenantId, identity?.role)
    }

    async validateSession(sessionToken: string, tenantId?: string): Promise<SessionData> {
        if (!tenantId) {
            throw new Error('tenantId is required for hospital portal')
        }

        const { db } = await getHospitalTenantContext(tenantId)

        const session = await db.session.findUnique({
            where: { sessionToken },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        isActive: true
                    }
                }
            }
        })

        if (!session) {
            throw new Error('Session not found')
        }

        if (!session.isActive || session.isRevoked) {
            throw new Error('Session is inactive or revoked')
        }

        if (session.expiresAt < new Date()) {
            throw new Error('Session expired')
        }

        if (!session.user.isActive) {
            await this.revokeSession(session.id, 'user_deactivated', tenantId)
            throw new Error('User account is inactive')
        }

        // Get role from auth identity since hospital schema doesn't have role on user
        const identity = await managementDb.authIdentity.findFirst({
            where: { userId: session.userId, portal: 'hospital' },
            select: { role: true }
        })

        return this.toSessionData(session, tenantId, identity?.role)
    }

    async revokeSession(sessionId: string, reason: string, tenantId?: string): Promise<void> {
        if (!tenantId) {
            throw new Error('tenantId is required for hospital portal')
        }

        const { db } = await getHospitalTenantContext(tenantId)

        await db.session.update({
            where: { id: sessionId },
            data: {
                isActive: false,
                isRevoked: true,
                revokedAt: new Date(),
                revokedReason: reason
            }
        })
    }

    async revokeAllUserSessions(userId: string, reason: string, tenantId?: string): Promise<number> {
        if (!tenantId) {
            throw new Error('tenantId is required for hospital portal')
        }

        const { db } = await getHospitalTenantContext(tenantId)

        const sessions = await db.session.findMany({
            where: {
                userId,
                portal: 'hospital',
                isActive: true
            }
        })

        for (const session of sessions) {
            await this.revokeSession(session.id, reason, tenantId)
        }

        return sessions.length
    }

    async refreshSession(refreshToken: string, tenantId?: string): Promise<SessionData> {
        if (!tenantId) {
            throw new Error('tenantId is required for hospital portal')
        }

        const { db } = await getHospitalTenantContext(tenantId)

        const session = await db.session.findUnique({
            where: { refreshToken },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        isActive: true
                    }
                }
            }
        })

        if (!session || !session.isActive || session.isRevoked) {
            throw new Error('Invalid refresh token')
        }

        // Generate new tokens
        const newSessionToken = this.generateToken()
        const newRefreshToken = this.generateToken()

        const updated = await db.session.update({
            where: { id: session.id },
            data: {
                sessionToken: newSessionToken,
                refreshToken: newRefreshToken,
                expiresAt: new Date(Date.now() + 1800 * 1000), // 30 minutes
                lastActivityAt: new Date()
            },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        isActive: true
                    }
                }
            }
        })

        // Get role from auth identity
        const identity = await managementDb.authIdentity.findFirst({
            where: { userId: session.userId, portal: 'hospital' },
            select: { role: true }
        })

        return this.toSessionData(updated, tenantId, identity?.role)
    }

    async updateActivity(sessionId: string, tenantId?: string): Promise<void> {
        if (!tenantId) {
            throw new Error('tenantId is required for hospital portal')
        }

        const { db } = await getHospitalTenantContext(tenantId)

        await db.session.update({
            where: { id: sessionId },
            data: { lastActivityAt: new Date() }
        })
    }

    async logActivity(params: SessionActivityParams): Promise<void> {
        // Hospital portal uses AuditLog for activity tracking
        const tenantId = params.metadata?.tenantId
        if (!tenantId) {
            console.warn('[HospitalAdapter] tenantId not provided in activity metadata, skipping log')
            return
        }

        const { db } = await getHospitalTenantContext(tenantId)

        await db.auditLog.create({
            data: {
                tenantId,
                userId: params.metadata?.userId,
                action: params.action,
                resource: 'session',
                resourceId: params.sessionId,
                endpoint: params.endpoint,
                method: params.method,
                ipAddress: params.ipAddress,
                userAgent: params.userAgent,
                statusCode: params.statusCode
            }
        })
    }

    private generateToken(): string {
        return crypto.randomBytes(32).toString('hex')
    }

    private toSessionData(session: any, tenantId: string, role?: string | null): SessionData {
        return {
            id: session.id,
            userId: session.userId,
            tenantId,
            portal: 'hospital',
            sessionToken: session.sessionToken,
            refreshToken: session.refreshToken,
            expiresAt: session.expiresAt,
            user: {
                id: session.user.id,
                email: session.user.email,
                firstName: session.user.firstName,
                lastName: session.user.lastName,
                name: `${session.user.firstName} ${session.user.lastName}`,
                role: role || 'user',
                isActive: session.user.isActive
            }
        }
    }
}
