/**
 * Super Admin Portal Adapter
 * Handles session management for Super Admin portal
 */

import crypto from 'crypto'
import { managementDb } from '@healthai/database'
import type {
    PortalAdapter,
    CreateSessionParams,
    SessionConfig,
    SessionData,
    SessionActivityParams
} from '../session-types'

export class SuperAdminAdapter implements PortalAdapter {
    async createSession(
        params: CreateSessionParams,
        config: SessionConfig
    ): Promise<SessionData> {
        const sessionToken = this.generateToken()
        const refreshToken = this.generateToken()

        // Check concurrent session limit
        const activeSessions = await managementDb.superAdminSession.count({
            where: {
                userId: params.userId,
                isActive: true,
                expiresAt: { gt: new Date() }
            }
        })

        if (activeSessions >= config.maxConcurrentSessions) {
            // Revoke oldest session
            const oldestSession = await managementDb.superAdminSession.findFirst({
                where: {
                    userId: params.userId,
                    isActive: true
                },
                orderBy: { lastActivityAt: 'asc' }
            })

            if (oldestSession) {
                await this.revokeSession(oldestSession.id, 'max_sessions_exceeded')
            }
        }

        const session = await managementDb.superAdminSession.create({
            data: {
                userId: params.userId,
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
                        role: true,
                        isActive: true
                    }
                }
            }
        })

        return this.toSessionData(session)
    }

    async validateSession(sessionToken: string): Promise<SessionData> {
        const session = await managementDb.superAdminSession.findUnique({
            where: { sessionToken },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        role: true,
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
            await this.revokeSession(session.id, 'user_deactivated')
            throw new Error('User account is inactive')
        }

        return this.toSessionData(session)
    }

    async revokeSession(sessionId: string, reason: string): Promise<void> {
        await managementDb.superAdminSession.update({
            where: { id: sessionId },
            data: {
                isActive: false,
                isRevoked: true,
                revokedAt: new Date(),
                revokedReason: reason
            }
        })
    }

    async revokeAllUserSessions(userId: string, reason: string): Promise<number> {
        const sessions = await managementDb.superAdminSession.findMany({
            where: {
                userId,
                isActive: true
            }
        })

        for (const session of sessions) {
            await this.revokeSession(session.id, reason)
        }

        return sessions.length
    }

    async refreshSession(refreshToken: string): Promise<SessionData> {
        const session = await managementDb.superAdminSession.findUnique({
            where: { refreshToken },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        role: true,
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

        const updated = await managementDb.superAdminSession.update({
            where: { id: session.id },
            data: {
                sessionToken: newSessionToken,
                refreshToken: newRefreshToken,
                expiresAt: new Date(Date.now() + 900 * 1000), // 15 minutes
                lastActivityAt: new Date()
            },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        role: true,
                        isActive: true
                    }
                }
            }
        })

        return this.toSessionData(updated)
    }

    async updateActivity(sessionId: string): Promise<void> {
        await managementDb.superAdminSession.update({
            where: { id: sessionId },
            data: { lastActivityAt: new Date() }
        })
    }

    async logActivity(params: SessionActivityParams): Promise<void> {
        await managementDb.superAdminSessionActivity.create({
            data: {
                sessionId: params.sessionId,
                action: params.action,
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

    private toSessionData(session: any): SessionData {
        return {
            id: session.id,
            userId: session.userId,
            portal: 'super_admin',
            sessionToken: session.sessionToken,
            refreshToken: session.refreshToken,
            expiresAt: session.expiresAt,
            user: {
                id: session.user.id,
                email: session.user.email,
                firstName: session.user.firstName,
                lastName: session.user.lastName,
                name: `${session.user.firstName} ${session.user.lastName}`,
                role: session.user.role,
                isActive: session.user.isActive
            }
        }
    }
}
